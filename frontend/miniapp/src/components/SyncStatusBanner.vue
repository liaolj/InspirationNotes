<template>
  <view v-if="status !== 'idle'" class="sync-banner" :class="status">
    <text v-if="status === 'syncing'">正在同步...</text>
    <text v-else-if="status === 'offline'">离线模式：等待网络恢复后自动同步</text>
    <text v-else-if="status === 'error'">同步失败：{{ errorMessage || '请稍后重试' }}</text>
  </view>
  <view v-else-if="lastSyncedAt" class="sync-banner idle">
    <text>上次同步：{{ formattedSyncedAt }}</text>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { SyncStatus } from '@/types/note';

const props = defineProps<{
  status: SyncStatus;
  lastSyncedAt: string | null;
  errorMessage?: string | null;
}>();

const formattedSyncedAt = computed(() => {
  if (!props.lastSyncedAt) {
    return '';
  }
  const date = new Date(props.lastSyncedAt);
  if (Number.isNaN(date.getTime())) {
    return props.lastSyncedAt;
  }
  return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
});
</script>

<style scoped lang="scss">
.sync-banner {
  margin: 24rpx;
  padding: 16rpx 24rpx;
  border-radius: 12rpx;
  font-size: 24rpx;
}

.sync-banner.syncing {
  background-color: rgba(37, 99, 235, 0.1);
  color: #1d4ed8;
}

.sync-banner.offline {
  background-color: rgba(249, 115, 22, 0.15);
  color: #c2410c;
}

.sync-banner.error {
  background-color: rgba(239, 68, 68, 0.15);
  color: #b91c1c;
}

.sync-banner.idle {
  background-color: rgba(34, 197, 94, 0.12);
  color: #15803d;
}
</style>
