<template>
  <view class="note-card" @tap="handleTap">
    <view class="note-header">
      <text class="note-title">{{ note.title || '未命名笔记' }}</text>
      <view class="note-meta">
        <text class="note-timestamp">{{ formattedUpdatedAt }}</text>
        <text v-if="note.pendingSync" class="note-pending">待同步</text>
      </view>
    </view>
    <view class="note-content">{{ previewContent }}</view>
    <view v-if="note.tags.length" class="note-tags">
      <text v-for="tag in note.tags" :key="tag" class="note-tag">#{{ tag }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { NoteSnapshot } from '@/types/note';

const props = defineProps<{ note: NoteSnapshot }>();
const emit = defineEmits<{ (e: 'tap', noteId: string): void }>();

const previewContent = computed(() => {
  const content = props.note.content || '';
  return content.length > 120 ? `${content.slice(0, 120)}…` : content;
});

const formattedUpdatedAt = computed(() => {
  const date = new Date(props.note.updatedAt);
  if (Number.isNaN(date.getTime())) {
    return props.note.updatedAt;
  }
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
});

function handleTap() {
  emit('tap', props.note.id);
}
</script>

<style scoped lang="scss">
.note-card {
  display: flex;
  flex-direction: column;
  padding: 24rpx;
  margin-bottom: 24rpx;
  background-color: #ffffff;
  border-radius: 16rpx;
  box-shadow: 0 8rpx 24rpx rgba(31, 41, 55, 0.08);
}

.note-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12rpx;
}

.note-title {
  font-size: 32rpx;
  font-weight: 600;
  color: #111827;
}

.note-meta {
  display: flex;
  align-items: center;
  gap: 12rpx;
  color: #6b7280;
  font-size: 24rpx;
}

.note-pending {
  color: #ef4444;
}

.note-content {
  font-size: 28rpx;
  color: #374151;
  line-height: 1.6;
}

.note-tags {
  margin-top: 16rpx;
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.note-tag {
  background-color: #eef2ff;
  color: #4f46e5;
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  font-size: 24rpx;
}
</style>
