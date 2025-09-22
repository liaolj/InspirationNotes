<template>
  <view class="page">
    <view class="form-group">
      <text class="label">标题</text>
      <input
        class="input"
        type="text"
        placeholder="可选，帮助快速识别"
        v-model="title"
      />
    </view>

    <view class="form-group">
      <text class="label">内容</text>
      <textarea
        class="textarea"
        placeholder="在这里记录你的灵感..."
        v-model="content"
        auto-height
      />
    </view>

    <view class="form-group">
      <text class="label">标签（使用逗号分隔）</text>
      <input
        class="input"
        type="text"
        placeholder="例如：写作, 灵感, 生活"
        v-model="tagsInput"
      />
    </view>

    <view class="actions">
      <button class="button" type="default" @tap="handleCancel">取消</button>
      <button class="button primary" type="primary" @tap="handleSave">保存</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { useNoteStore } from '@/stores/noteStore';

const noteStore = useNoteStore();
const noteId = ref<string | null>(null);
const title = ref('');
const content = ref('');
const tagsInput = ref('');

const tags = computed(() =>
  tagsInput.value
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)
);

onLoad((query) => {
  if (query?.id && typeof query.id === 'string') {
    noteId.value = query.id;
    const note = noteStore.notes.find((item) => item.id === query.id);
    if (note) {
      title.value = note.title;
      content.value = note.content;
      tagsInput.value = note.tags.join(', ');
    }
  }
});

function handleCancel() {
  uni.navigateBack();
}

function handleSave() {
  if (!content.value.trim()) {
    uni.showToast({
      title: '内容不能为空',
      icon: 'none'
    });
    return;
  }

  const payload = {
    title: title.value,
    content: content.value,
    tags: tags.value
  };

  try {
    if (noteId.value) {
      noteStore.updateLocalNote(noteId.value, payload);
    } else {
      const createdId = noteStore.addLocalNote(payload);
      noteId.value = createdId;
    }
    uni.showToast({
      title: '已保存',
      icon: 'success'
    });
    setTimeout(() => {
      uni.navigateBack();
    }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : '保存失败';
    uni.showToast({
      title: message,
      icon: 'none'
    });
  }
}
</script>

<style scoped lang="scss">
.page {
  padding: 32rpx 24rpx 80rpx;
}

.form-group {
  margin-bottom: 32rpx;
}

.label {
  display: block;
  margin-bottom: 12rpx;
  color: #374151;
  font-size: 28rpx;
  font-weight: 500;
}

.input,
.textarea {
  width: 100%;
  border: 2rpx solid #e5e7eb;
  border-radius: 12rpx;
  padding: 20rpx;
  font-size: 28rpx;
  background-color: #ffffff;
}

.textarea {
  min-height: 280rpx;
  line-height: 1.6;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 16rpx;
  margin-top: 48rpx;
}

.button {
  flex: 1;
  padding: 20rpx;
  border-radius: 12rpx;
  font-size: 30rpx;
}

.button.primary {
  background-color: #2563eb;
  color: #ffffff;
}
</style>
