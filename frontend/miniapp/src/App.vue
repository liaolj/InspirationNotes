<template>
  <slot />
</template>

<script setup lang="ts">
import { onHide, onLaunch, onShow } from '@dcloudio/uni-app';
import { useNoteStore } from '@/stores/noteStore';
import { useSyncScheduler } from '@/composables/useSyncScheduler';
import { loadRuntimeConfig } from '@/config/runtimeConfig';

const noteStore = useNoteStore();
const scheduler = useSyncScheduler(noteStore);

onLaunch(async () => {
  loadRuntimeConfig();
  await noteStore.initialize();
  scheduler.start();
});

onShow(() => {
  scheduler.resume();
});

onHide(() => {
  scheduler.pause();
});
</script>

<style lang="scss">
/* 全局样式在 uni.scss 中维护 */
</style>
