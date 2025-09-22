import type { NoteSnapshot, OutboxOperation } from '@/types/note';

const NOTES_KEY = 'inspiration_notes';
const OUTBOX_KEY = 'inspiration_outbox';
const META_KEY = 'inspiration_sync_meta';

export interface SyncMeta {
  cursor: string | null;
  lastSyncedAt: string | null;
}

const defaultMeta: SyncMeta = {
  cursor: null,
  lastSyncedAt: null
};

function read<T>(key: string, fallback: T): T {
  try {
    const value = uni.getStorageSync(key) as T | null;
    if (value && typeof value === 'object') {
      return value;
    }
  } catch (error) {
    console.warn('读取本地存储失败', key, error);
  }
  return fallback;
}

export function loadNotes(): NoteSnapshot[] {
  return read<NoteSnapshot[]>(NOTES_KEY, []);
}

export function persistNotes(notes: NoteSnapshot[]) {
  try {
    uni.setStorageSync(NOTES_KEY, notes);
  } catch (error) {
    console.error('写入本地笔记失败', error);
  }
}

export function loadOutbox(): OutboxOperation[] {
  return read<OutboxOperation[]>(OUTBOX_KEY, []);
}

export function persistOutbox(operations: OutboxOperation[]) {
  try {
    uni.setStorageSync(OUTBOX_KEY, operations);
  } catch (error) {
    console.error('写入出站队列失败', error);
  }
}

export function loadSyncMeta(): SyncMeta {
  return read<SyncMeta>(META_KEY, { ...defaultMeta });
}

export function persistSyncMeta(meta: SyncMeta) {
  try {
    uni.setStorageSync(META_KEY, meta);
  } catch (error) {
    console.error('写入同步元数据失败', error);
  }
}
