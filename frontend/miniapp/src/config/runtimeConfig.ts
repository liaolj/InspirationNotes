import { reactive } from 'vue';

type RuntimeConfig = {
  apiBaseUrl: string;
  authToken: string | null;
};

const STORAGE_KEY = 'inspiration_runtime_config';

const defaultConfig: RuntimeConfig = {
  apiBaseUrl: 'http://localhost:8000/api/v1',
  authToken: null
};

const runtimeConfig = reactive<RuntimeConfig>({ ...defaultConfig });

export function loadRuntimeConfig() {
  try {
    const stored = uni.getStorageSync(STORAGE_KEY) as Partial<RuntimeConfig> | null;
    if (stored && typeof stored === 'object') {
      Object.assign(runtimeConfig, defaultConfig, stored);
    }
  } catch (error) {
    console.warn('加载运行时配置失败', error);
    Object.assign(runtimeConfig, defaultConfig);
  }
}

export function updateRuntimeConfig(partial: Partial<RuntimeConfig>) {
  Object.assign(runtimeConfig, partial);
  uni.setStorageSync(STORAGE_KEY, runtimeConfig);
}

export function getRuntimeConfig() {
  return runtimeConfig;
}

export function getAuthHeader() {
  return runtimeConfig.authToken ? `Bearer ${runtimeConfig.authToken}` : undefined;
}
