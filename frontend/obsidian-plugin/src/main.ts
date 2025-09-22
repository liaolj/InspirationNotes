import {
  App,
  Notice,
  Plugin,
  PluginSettingTab,
  Setting,
  TFile,
  normalizePath,
  requestUrl,
  RequestUrlResponse,
} from "obsidian";

interface NotePayload {
  id: string;
  title: string | null;
  content: string | null;
  tags?: string[];
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface NotesResponse {
  items: NotePayload[];
  next_cursor: string | null;
}

type FileStrategy = "per-note" | "daily";

type SyncTrigger = "manual" | "auto";

interface InspirationNotesSettings {
  apiBaseUrl: string;
  apiKey: string;
  syncFolder: string;
  fileStrategy: FileStrategy;
  syncIntervalMinutes: number;
  pageSize: number;
  nextCursor: string | null;
  noteFileIndex: Record<string, string>;
  lastSyncAt: string | null;
}

const DEFAULT_SETTINGS: InspirationNotesSettings = {
  apiBaseUrl: "http://127.0.0.1:8000",
  apiKey: "",
  syncFolder: "Inspiration Notes",
  fileStrategy: "per-note",
  syncIntervalMinutes: 0,
  pageSize: 50,
  nextCursor: null,
  noteFileIndex: {},
  lastSyncAt: null,
};

export default class InspirationNotesSyncPlugin extends Plugin {
  settings: InspirationNotesSettings = DEFAULT_SETTINGS;
  private syncing = false;
  private autoSyncIntervalId: number | null = null;

  async onload(): Promise<void> {
    await this.loadSettings();

    this.addRibbonIcon("sync", "Sync Inspiration Notes", () => {
      void this.syncNotes("manual");
    });

    this.addCommand({
      id: "inspiration-notes-sync-now",
      name: "Sync Inspiration Notes now",
      callback: () => {
        void this.syncNotes("manual");
      },
    });

    this.addSettingTab(new InspirationNotesSettingTab(this.app, this));

    this.setupAutoSync();
  }

  onunload(): void {
    // nothing extra; registered intervals will be disposed automatically.
  }

  setupAutoSync(): void {
    if (this.autoSyncIntervalId !== null) {
      window.clearInterval(this.autoSyncIntervalId);
      this.autoSyncIntervalId = null;
    }

    if (this.settings.syncIntervalMinutes <= 0) {
      return;
    }

    const interval = window.setInterval(() => {
      void this.syncNotes("auto");
    }, this.settings.syncIntervalMinutes * 60 * 1000);

    this.autoSyncIntervalId = interval;
    this.registerInterval(interval);
  }

  private async loadSettings(): Promise<void> {
    const data = await this.loadData();
    this.settings = Object.assign({}, DEFAULT_SETTINGS, data ?? {});
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  async syncNotes(trigger: SyncTrigger): Promise<void> {
    if (this.syncing) {
      if (trigger === "manual") {
        new Notice("Inspiration Notes sync already in progress.");
      }
      return;
    }

    if (!this.settings.apiBaseUrl || !this.settings.apiKey) {
      new Notice("Please configure API base URL and API key in the plugin settings.");
      return;
    }

    this.syncing = true;
    const startTime = new Date();
    let cursor = this.settings.nextCursor;
    let syncedCount = 0;

    try {
      while (true) {
        const response = await this.fetchNotesPage(cursor);
        const items = response.items ?? [];
        if (items.length === 0 && !response.next_cursor) {
          this.settings.nextCursor = response.next_cursor ?? cursor ?? null;
          break;
        }

        for (const note of items) {
          await this.persistNote(note);
          syncedCount += 1;
        }

        cursor = response.next_cursor;
        this.settings.nextCursor = cursor;

        if (!cursor) {
          break;
        }
      }

      this.settings.lastSyncAt = startTime.toISOString();
      await this.saveSettings();

      if (trigger === "manual") {
        new Notice(`Inspiration Notes sync completed (${syncedCount} item${syncedCount === 1 ? "" : "s"}).`);
      }
    } catch (error) {
      console.error("Inspiration Notes sync failed", error);
      if (trigger === "manual") {
        const message = error instanceof Error ? error.message : String(error);
        new Notice(`Sync failed: ${message}`);
      }
    } finally {
      this.syncing = false;
    }
  }

  private async fetchNotesPage(cursor: string | null): Promise<NotesResponse> {
    const baseUrl = this.settings.apiBaseUrl.replace(/\/$/, "");
    let url: URL;
    try {
      url = new URL("/api/v1/external/notes", baseUrl);
    } catch (error) {
      throw new Error(`Invalid API base URL: ${baseUrl}`);
    }
    if (cursor) {
      url.searchParams.set("cursor", cursor);
    }
    url.searchParams.set("limit", String(this.settings.pageSize));

    const response: RequestUrlResponse = await requestUrl({
      url: url.toString(),
      method: "GET",
      headers: {
        Authorization: `Bearer ${this.settings.apiKey}`,
        "Content-Type": "application/json",
      },
      throw: false,
    });

    if (response.status >= 400) {
      let errorDetail = "Unexpected error";
      try {
        const body = response.json as { detail?: string };
        if (body?.detail) {
          errorDetail = body.detail;
        }
      } catch {
        errorDetail = response.text ?? errorDetail;
      }
      throw new Error(`Request failed (${response.status}): ${errorDetail}`);
    }

    let data: Partial<NotesResponse> = {};
    if (response.json) {
      data = response.json as Partial<NotesResponse>;
    } else if (response.text) {
      try {
        data = JSON.parse(response.text) as Partial<NotesResponse>;
      } catch (error) {
        console.warn("Failed to parse notes response", error);
      }
    }
    return {
      items: data.items ?? [],
      next_cursor: data.next_cursor ?? null,
    };
  }

  private async persistNote(note: NotePayload): Promise<void> {
    if (this.settings.fileStrategy === "daily") {
      await this.writeToDailyFile(note);
    } else {
      await this.writePerNoteFile(note);
    }
  }

  private async writePerNoteFile(note: NotePayload): Promise<void> {
    const folderPath = normalizePath(this.settings.syncFolder || DEFAULT_SETTINGS.syncFolder);
    await this.ensureFolder(folderPath);

    let filePath = this.settings.noteFileIndex[note.id];
    if (!filePath) {
      const slugBase = this.createSlug(note);
      filePath = await this.ensureUniqueFilePath(folderPath, `${slugBase}.md`);
      this.settings.noteFileIndex[note.id] = filePath;
    }

    const normalizedPath = normalizePath(filePath);
    const existingFile = this.app.vault.getAbstractFileByPath(normalizedPath);
    const body = this.renderBody(note);
    const content = this.composeFrontmatter(note) + "\n" + body;

    if (existingFile instanceof TFile) {
      await this.app.vault.modify(existingFile, content.trim() + "\n");
    } else {
      await this.app.vault.create(normalizedPath, content.trim() + "\n");
    }
  }

  private async writeToDailyFile(note: NotePayload): Promise<void> {
    const folderPath = normalizePath(this.settings.syncFolder || DEFAULT_SETTINGS.syncFolder);
    await this.ensureFolder(folderPath);

    const date = this.formatDateForDailyFile(note.created_at ?? note.updated_at ?? new Date().toISOString());
    const filePath = normalizePath(`${folderPath}/${date}.md`);
    const file = this.app.vault.getAbstractFileByPath(filePath);
    const section = this.composeDailySection(note);

    if (file instanceof TFile) {
      const existing = await this.app.vault.read(file);
      const updated = this.upsertDailySection(existing, note.id, section);
      await this.app.vault.modify(file, updated);
    } else {
      const header = `# Inspiration Notes — ${date}\n\n`;
      await this.app.vault.create(filePath, header + section + "\n");
    }
  }

  private composeFrontmatter(note: NotePayload): string {
    const tags = (note.tags ?? []).map((tag) => this.escapeYaml(tag, true)).join(", ");
    const lines = [
      "---",
      `id: ${this.escapeYaml(note.id)}`,
      `title: ${this.escapeYaml(note.title ?? "Untitled inspiration")}`,
      `tags: [${tags}]`,
      `created: ${this.escapeYaml(note.created_at)}`,
      `updated: ${this.escapeYaml(note.updated_at)}`,
      `deleted: ${note.deleted_at ? "true" : "false"}`,
      "---",
    ];
    return lines.join("\n");
  }

  private composeDailySection(note: NotePayload): string {
    const header = note.title?.trim() ? note.title.trim() : "Untitled inspiration";
    const fm = this.composeFrontmatter(note);
    const body = this.renderBody(note);
    const normalizedBody = body.length > 0 ? `${body}\n` : "";
    return `<!-- inspiration-note:${note.id} start -->\n## ${header}\n${fm}\n${normalizedBody}<!-- inspiration-note:${note.id} end -->\n`;
  }

  private renderBody(note: NotePayload): string {
    if (note.deleted_at) {
      return `> Deleted at ${note.deleted_at}`;
    }

    const content = note.content ?? "";
    return content.replace(/\s+$/u, "");
  }

  private upsertDailySection(existing: string, noteId: string, section: string): string {
    const startMarker = `<!-- inspiration-note:${noteId} start -->`;
    const endMarker = `<!-- inspiration-note:${noteId} end -->`;

    const startIndex = existing.indexOf(startMarker);
    const endIndex = existing.indexOf(endMarker);

    if (startIndex !== -1 && endIndex !== -1) {
      const before = existing.substring(0, startIndex);
      const after = existing.substring(endIndex + endMarker.length);
      return `${before}${section}\n${after.trimStart()}`.trimEnd() + "\n";
    }

    const trimmed = existing.trimEnd();
    if (!trimmed.endsWith("\n")) {
      return `${trimmed}\n\n${section}`;
    }
    return `${trimmed}\n${section}`;
  }

  private escapeYaml(value: string, inline = false): string {
    if (inline) {
      return `'${value.replace(/'/g, "''")}'`;
    }
    if (/[:\-?%{}@&*!#`|>\[\]\\"]/.test(value)) {
      return `'${value.replace(/'/g, "''")}'`;
    }
    return value;
  }

  private createSlug(note: NotePayload): string {
    const source = note.title?.trim() || note.content?.slice(0, 32) || note.id;
    return source
      .toLowerCase()
      .replace(/[^a-z0-9\-\s_]+/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      || note.id;
  }

  private async ensureUniqueFilePath(folder: string, fileName: string): Promise<string> {
    let attempt = 0;
    let candidate = `${folder}/${fileName}`;

    while (await this.app.vault.adapter.exists(candidate)) {
      attempt += 1;
      const base = fileName.replace(/\.md$/, "");
      candidate = `${folder}/${base}-${attempt}.md`;
    }

    return candidate;
  }

  private async ensureFolder(folderPath: string): Promise<void> {
    const { vault } = this.app;
    const normalized = normalizePath(folderPath);
    const segments = normalized.split("/").filter(Boolean);
    let current = "";

    for (const segment of segments) {
      current = current ? `${current}/${segment}` : segment;
      if (!(await vault.adapter.exists(current))) {
        await vault.createFolder(current);
      }
    }
  }

  private formatDateForDailyFile(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
      return this.formatDateForDailyFile(new Date().toISOString());
    }
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, "0");
    const day = `${date.getDate()}`.padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.fetchNotesPage(null);
      return true;
    } catch (error) {
      console.error("Connection test failed", error);
      return false;
    }
  }
}

class InspirationNotesSettingTab extends PluginSettingTab {
  constructor(app: App, private plugin: InspirationNotesSyncPlugin) {
    super(app, plugin);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl("h2", { text: "Inspiration Notes Sync" });

    new Setting(containerEl)
      .setName("API base URL")
      .setDesc("Base URL of the Inspiration Notes service (e.g. https://api.example.com)")
      .addText((text) =>
        text
          .setPlaceholder("https://api.example.com")
          .setValue(this.plugin.settings.apiBaseUrl)
          .onChange(async (value) => {
            this.plugin.settings.apiBaseUrl = value.trim();
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("API key")
      .setDesc("API key for accessing the external notes endpoint")
      .addText((text) =>
        text
          .setPlaceholder("sk_123456789")
          .setValue(this.plugin.settings.apiKey)
          .onChange(async (value) => {
            this.plugin.settings.apiKey = value.trim();
            await this.plugin.saveSettings();
          })
          .inputEl.setAttribute("type", "password"),
      );

    new Setting(containerEl)
      .setName("Sync folder")
      .setDesc("Vault folder where synced notes will be stored")
      .addText((text) =>
        text
          .setPlaceholder("Inspiration Notes")
          .setValue(this.plugin.settings.syncFolder)
          .onChange(async (value) => {
            this.plugin.settings.syncFolder = value.trim() || DEFAULT_SETTINGS.syncFolder;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("File strategy")
      .setDesc("Choose how notes are written into Markdown files")
      .addDropdown((dropdown) =>
        dropdown
          .addOption("per-note", "Single note per file")
          .addOption("daily", "Daily file (YYYY-MM-DD.md)")
          .setValue(this.plugin.settings.fileStrategy)
          .onChange(async (value) => {
            this.plugin.settings.fileStrategy = value as FileStrategy;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Sync interval")
      .setDesc("Automatically sync notes at a fixed interval")
      .addDropdown((dropdown) =>
        dropdown
          .addOption("0", "Manual only")
          .addOption("5", "Every 5 minutes")
          .addOption("15", "Every 15 minutes")
          .addOption("60", "Every hour")
          .addOption("1440", "Every day")
          .setValue(String(this.plugin.settings.syncIntervalMinutes))
          .onChange(async (value) => {
            this.plugin.settings.syncIntervalMinutes = Number(value);
            await this.plugin.saveSettings();
            this.plugin.setupAutoSync();
          }),
      );

    new Setting(containerEl)
      .setName("Test connection")
      .setDesc("Verify that the API base URL and key are valid")
      .addButton((button) =>
        button
          .setButtonText("Test")
          .onClick(async () => {
            button.setDisabled(true);
            button.setButtonText("Testing...");
            const ok = await this.plugin.testConnection();
            button.setDisabled(false);
            button.setButtonText("Test");
            new Notice(ok ? "Connection succeeded" : "Connection failed. Check console for details.");
          }),
      );

    const status = containerEl.createEl("div", { cls: "inspiration-notes-status" });
    status.createEl("h3", { text: "Status" });
    status.createEl("p", {
      text:
        this.plugin.settings.lastSyncAt != null
          ? `Last sync at: ${new Date(this.plugin.settings.lastSyncAt).toLocaleString()}`
          : "No sync has been completed yet.",
    });
    status.createEl("p", {
      text: this.plugin.settings.nextCursor
        ? "Ready for incremental sync from saved cursor."
        : "No cursor saved (full sync will be requested).",
    });
  }
}
