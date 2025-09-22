export type NoteTag = string;

export interface NoteSnapshot {
  id: string;
  title: string;
  content: string;
  tags: NoteTag[];
  version: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  pendingSync: boolean;
  source: 'local' | 'server';
}

export type NoteDraft = Pick<NoteSnapshot, 'title' | 'content' | 'tags'>;

export type OutboxOperationType = 'create' | 'update' | 'delete';

export interface OutboxOperation {
  id: string;
  noteId: string;
  type: OutboxOperationType;
  payload: Partial<NoteSnapshot> & { clientTempId?: string };
  createdAt: string;
  retries: number;
  lastError: string | null;
}

export interface SyncPushResult {
  processed: string[];
  failed: Array<{
    id: string;
    error: string;
  }>;
  appliedNotes: NoteSnapshot[];
  nextCursor?: string | null;
  syncedAt: string;
}

export interface SyncPullResult {
  notes: NoteSnapshot[];
  cursor?: string | null;
  syncedAt: string;
}

export type SyncStatus = 'idle' | 'syncing' | 'offline' | 'error';
