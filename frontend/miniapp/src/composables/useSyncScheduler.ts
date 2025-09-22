import { ref } from 'vue';
import { isNetworkAvailable, useNetworkStatus } from '@/services/network';
import { pullUpdates, pushOutbox } from '@/services/apiClient';
import type { SyncPullResult, SyncPushResult } from '@/types/note';
import type { NoteStore } from '@/stores/noteStore';

const SYNC_INTERVAL = 8000;

export function useSyncScheduler(noteStore: NoteStore) {
  const timer = ref<number | null>(null);
  const isRunning = ref(false);
  useNetworkStatus();

  const flush = async () => {
    if (!isNetworkAvailable()) {
      noteStore.setSyncStatus('offline');
      return;
    }

    noteStore.setSyncStatus('syncing');

    try {
      const outboxSnapshot = noteStore.getOutboxSnapshot();
      const pushResult: SyncPushResult = await pushOutbox(outboxSnapshot);
      noteStore.handlePushResult(pushResult);

      const cursor = noteStore.getSyncCursor();
      const pullResult: SyncPullResult = await pullUpdates(cursor);
      noteStore.handlePullResult(pullResult);
      noteStore.setSyncStatus('idle', pullResult.syncedAt);
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误';
      noteStore.setSyncError(message);
    }
  };

  const stopTimer = () => {
    if (timer.value !== null) {
      clearInterval(timer.value);
      timer.value = null;
    }
  };

  const scheduleNext = () => {
    stopTimer();
    timer.value = setInterval(() => {
      flush();
    }, SYNC_INTERVAL) as unknown as number;
  };

  const start = () => {
    if (isRunning.value) {
      return;
    }
    isRunning.value = true;
    flush();
    scheduleNext();
  };

  const resume = () => {
    if (!isRunning.value) {
      start();
      return;
    }
    flush();
  };

  const pause = () => {
    stopTimer();
    isRunning.value = false;
  };

  return {
    start,
    pause,
    resume,
    flush
  };
}
