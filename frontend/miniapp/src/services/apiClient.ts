import type { OutboxOperation, SyncPullResult, SyncPushResult } from '@/types/note';
import { getAuthHeader, getRuntimeConfig } from '@/config/runtimeConfig';

function buildUrl(path: string) {
  const base = getRuntimeConfig().apiBaseUrl.replace(/\/$/, '');
  return `${base}${path}`;
}

async function request<T>(options: UniApp.RequestOptions): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    uni.request({
      ...options,
      success(res) {
        if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data as T);
        } else {
          reject(new Error(`请求失败: ${res.statusCode}`));
        }
      },
      fail(error) {
        reject(error);
      }
    });
  });
}

export async function pushOutbox(operations: OutboxOperation[]): Promise<SyncPushResult> {
  if (!operations.length) {
    return {
      processed: [],
      failed: [],
      appliedNotes: [],
      syncedAt: new Date().toISOString()
    };
  }

  const authHeader = getAuthHeader();

  return request<SyncPushResult>({
    url: buildUrl('/sync'),
    method: 'POST',
    data: {
      operations
    },
    header: {
      'Content-Type': 'application/json',
      ...(authHeader ? { Authorization: authHeader } : {})
    }
  });
}

export async function pullUpdates(cursor: string | null): Promise<SyncPullResult> {
  const authHeader = getAuthHeader();
  const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : '';

  return request<SyncPullResult>({
    url: buildUrl(`/sync${query}`),
    method: 'GET',
    header: {
      ...(authHeader ? { Authorization: authHeader } : {})
    }
  });
}
