import type { IApiError } from '@ai-news/shared';

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl = '') {
    this.baseUrl = baseUrl;
  }

  async get<T>(path: string, params?: Record<string, string | number | boolean | undefined>): Promise<T> {
    const url = new URL(`${this.baseUrl}${path}`, window.location.origin);
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') {
          url.searchParams.set(k, String(v));
        }
      });
    }

    const res = await fetch(url.toString());
    if (!res.ok) {
      const body = (await res.json().catch(() => ({ code: 'NETWORK_ERROR', message: '网络请求失败' }))) as IApiError;
      throw body;
    }
    return res.json() as Promise<T>;
  }

  async put<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({ code: 'NETWORK_ERROR', message: '网络请求失败' }))) as IApiError;
      throw err;
    }
    return res.json() as Promise<T>;
  }

  async post<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({ code: 'NETWORK_ERROR', message: '网络请求失败' }))) as IApiError;
      throw err;
    }
    return res.json() as Promise<T>;
  }

  async del(path: string): Promise<void> {
    const res = await fetch(`${this.baseUrl}${path}`, { method: 'DELETE' });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({ code: 'NETWORK_ERROR', message: '网络请求失败' }))) as IApiError;
      throw err;
    }
  }
}

export const api = new ApiClient();
