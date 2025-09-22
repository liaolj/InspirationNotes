<template>
  <view class="page">
    <sync-status-banner
      :status="noteStore.syncStatus"
      :last-synced-at="noteStore.syncMeta.lastSyncedAt"
      :error-message="noteStore.syncError"
    />

    <view class="page-header">
      <text class="page-title">灵感时间线</text>
      <text class="page-subtitle">快速记录与整理你的灵感</text>
    </view>

    <view v-if="!noteStore.sortedNotes.length" class="empty-state">
      <text class="empty-title">还没有任何笔记</text>
      <text class="empty-desc">点击下方按钮，立即记录第一条灵感</text>
    </view>

    <scroll-view v-else class="note-list" scroll-y>
      <note-card
        v-for="note in noteStore.sortedNotes"
        :key="note.id"
        :note="note"
        @tap="handleNoteTap"
      />
    </scroll-view>

    <view class="fab" @tap="handleCreateNote">
      <text class="fab-icon">＋</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app';
import { useNoteStore } from '@/stores/noteStore';
import NoteCard from '@/components/NoteCard.vue';
import SyncStatusBanner from '@/components/SyncStatusBanner.vue';

const noteStore = useNoteStore();

function handleCreateNote() {
  uni.navigateTo({
    url: '/pages/note-edit/note-edit'
  });
}

function handleNoteTap(noteId: string) {
  uni.navigateTo({
    url: `/pages/note-edit/note-edit?id=${noteId}`
  });
}

onShow(() => {
  if (!noteStore.isReady) {
    noteStore.initialize();
  }
});

onPullDownRefresh(async () => {
  try {
    await noteStore.initialize();
  } finally {
    uni.stopPullDownRefresh();
  }
});
</script>

<style scoped lang="scss">
.page {
  position: relative;
  min-height: 100vh;
  padding-bottom: 160rpx;
}

.page-header {
  padding: 32rpx 24rpx 8rpx;
}

.page-title {
  font-size: 40rpx;
  font-weight: 700;
  color: #111827;
}

.page-subtitle {
  margin-top: 8rpx;
  font-size: 26rpx;
  color: #6b7280;
}

.note-list {
  padding: 0 24rpx 120rpx;
}

.empty-state {
  margin: 160rpx 24rpx;
  text-align: center;
  color: #6b7280;
}

.empty-title {
  font-size: 32rpx;
  font-weight: 600;
  margin-bottom: 12rpx;
}

.empty-desc {
  font-size: 26rpx;
}

.fab {
  position: fixed;
  bottom: 64rpx;
  right: 48rpx;
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #2563eb, #4f46e5);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-size: 64rpx;
  box-shadow: 0 12rpx 32rpx rgba(79, 70, 229, 0.35);
}

.fab-icon {
  margin-bottom: 6rpx;
}
</style>
