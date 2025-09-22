import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import type {
  NoteDraft,
  NoteSnapshot,
  OutboxOperation,
  OutboxOperationType,
  SyncPullResult,
  SyncPushResult,
  SyncStatus
} from '@/types/note';
import { generateLocalId } from '@/utils/ids';
import {
  loadNotes,
  persistNotes,
  loadOutbox,
  persistOutbox,
  loadSyncMeta,
  persistSyncMeta,
  type SyncMeta
} from '@/services/storage';

function normalizeDraft(draft: NoteDraft): NoteDraft {
  return {
    title: draft.title?.trim() ?? '',
    content: draft.content?.trim() ?? '',
    tags: draft.tags?.map((tag) => tag.trim()).filter(Boolean) ?? []
  };
}

function buildNoteFromDraft(draft: NoteDraft, overrides: Partial<NoteSnapshot> = {}): NoteSnapshot {
  const now = new Date().toISOString();
  return {
    id: generateLocalId('note'),
    title: draft.title,
    content: draft.content,
    tags: draft.tags,
    version: 0,
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
    deletedAt: overrides.deletedAt ?? null,
    pendingSync: true,
    source: overrides.source ?? 'local'
  };
}

export const useNoteStore = defineStore('note', () => {
  const notes = ref<NoteSnapshot[]>([]);
  const outbox = ref<OutboxOperation[]>([]);
  const syncMeta = ref<SyncMeta>(loadSyncMeta());
  const syncStatus = ref<SyncStatus>('idle');
  const syncError = ref<string | null>(null);
  const isReady = ref(false);

  const sortedNotes = computed(() =>
    [...notes.value]
      .filter((note) => note.deletedAt === null)
      .sort((a, b) => (a.updatedAt > b.updatedAt ? -1 : 1))
  );

  async function initialize() {
    notes.value = loadNotes();
    outbox.value = loadOutbox();
    syncMeta.value = loadSyncMeta();
    isReady.value = true;
  }

  function persist() {
    persistNotes(notes.value);
    persistOutbox(outbox.value);
    persistSyncMeta(syncMeta.value);
  }

  function setSyncStatus(status: SyncStatus, syncedAt?: string | null) {
    syncStatus.value = status;
    if (syncedAt) {
      syncMeta.value.lastSyncedAt = syncedAt;
      persistSyncMeta(syncMeta.value);
    }
    if (status !== 'error') {
      syncError.value = null;
    }
  }

  function setSyncError(message: string) {
    syncStatus.value = 'error';
    syncError.value = message;
  }

  function enqueueOperation(type: OutboxOperationType, note: NoteSnapshot) {
    const operation: OutboxOperation = {
      id: generateLocalId('op'),
      noteId: note.id,
      type,
      payload: {
        ...note,
        clientTempId: note.source === 'local' ? note.id : undefined
      },
      createdAt: new Date().toISOString(),
      retries: 0,
      lastError: null
    };

    outbox.value.push(operation);
    persistOutbox(outbox.value);
  }

  function upsertNote(note: NoteSnapshot) {
    const index = notes.value.findIndex((item) => item.id === note.id);
    if (index >= 0) {
      notes.value[index] = note;
    } else {
      notes.value.push(note);
    }
    persistNotes(notes.value);
  }

  function addLocalNote(draft: NoteDraft) {
    const normalized = normalizeDraft(draft);
    const note = buildNoteFromDraft(normalized);
    notes.value.unshift(note);
    enqueueOperation('create', note);
    persist();
    return note.id;
  }

  function updateLocalNote(id: string, draft: NoteDraft) {
    const normalized = normalizeDraft(draft);
    const index = notes.value.findIndex((item) => item.id === id);
    if (index < 0) {
      throw new Error('笔记不存在');
    }

    const target = notes.value[index];
    const updated: NoteSnapshot = {
      ...target,
      ...normalized,
      updatedAt: new Date().toISOString(),
      pendingSync: true
    };
    notes.value[index] = updated;
    enqueueOperation('update', updated);
    persist();
  }

  function removeLocalNote(id: string) {
    const index = notes.value.findIndex((item) => item.id === id);
    if (index < 0) {
      return;
    }
    const target = notes.value[index];
    const tombstone: NoteSnapshot = {
      ...target,
      deletedAt: new Date().toISOString(),
      pendingSync: true
    };
    notes.value[index] = tombstone;
    enqueueOperation('delete', tombstone);
    persist();
  }

  function getOutboxSnapshot() {
    return [...outbox.value];
  }

  function getSyncCursor() {
    return syncMeta.value.cursor;
  }

  function handlePushResult(result: SyncPushResult) {
    if (result.processed.length) {
      outbox.value = outbox.value.filter((operation) => !result.processed.includes(operation.id));
    }

    if (result.failed.length) {
      outbox.value = outbox.value.map((operation) => {
        const failure = result.failed.find((item) => item.id === operation.id);
        if (!failure) {
          return operation;
        }
        return {
          ...operation,
          retries: operation.retries + 1,
          lastError: failure.error
        };
      });
    }

    persistOutbox(outbox.value);

    if (result.appliedNotes.length) {
      result.appliedNotes.forEach((note) => {
        const merged: NoteSnapshot = {
          ...note,
          pendingSync: false,
          source: 'server'
        };
        upsertNote(merged);
      });
    }

    if (result.nextCursor !== undefined) {
      syncMeta.value.cursor = result.nextCursor ?? null;
      persistSyncMeta(syncMeta.value);
    }
  }

  function handlePullResult(result: SyncPullResult) {
    if (result.notes.length) {
      result.notes.forEach((note) => {
        const merged: NoteSnapshot = {
          ...note,
          pendingSync: false,
          source: 'server'
        };
        upsertNote(merged);
      });
    }
    if (result.cursor !== undefined) {
      syncMeta.value.cursor = result.cursor ?? null;
      persistSyncMeta(syncMeta.value);
    }
  }

  return {
    notes,
    sortedNotes,
    outbox,
    syncStatus,
    syncError,
    syncMeta,
    isReady,
    initialize,
    setSyncStatus,
    setSyncError,
    addLocalNote,
    updateLocalNote,
    removeLocalNote,
    getOutboxSnapshot,
    getSyncCursor,
    handlePushResult,
    handlePullResult
  };
});

export type NoteStore = ReturnType<typeof useNoteStore>;
