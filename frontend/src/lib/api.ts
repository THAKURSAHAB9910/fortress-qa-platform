import { executeMockRequest } from './mock-engine';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export interface ApiOptions extends RequestInit {
  params?: Record<string, string>;
  tenantOverride?: string;
}

export async function apiFetch<T = any>(endpoint: string, options: ApiOptions = {}): Promise<T> {
  const isBrowser = typeof window !== 'undefined';
  const isRemoteDeployment = isBrowser && (
    !window.location.hostname.includes('localhost') &&
    !window.location.hostname.includes('127.0.0.1') &&
    !process.env.NEXT_PUBLIC_API_URL
  );

  // If deployed on Vercel / remote host without a custom public API URL, use the integrated interactive demo engine
  if (isRemoteDeployment) {
    return executeMockRequest<T>(endpoint, options);
  }

  const token = isBrowser ? localStorage.getItem('fortress_token') : null;
  const headers = new Headers(options.headers || {});

  headers.set('Content-Type', 'application/json');
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (options.tenantOverride) {
    headers.set('X-Tenant-Override', options.tenantOverride);
  }

  let url = `${API_BASE}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  if (options.params) {
    const query = new URLSearchParams(options.params).toString();
    url += `?${query}`;
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (response.status === 401 && isBrowser) {
      if (!window.location.pathname.includes('/login')) {
        localStorage.removeItem('fortress_token');
        localStorage.removeItem('fortress_user');
        window.location.href = '/login?expired=1';
      }
    }

    const contentType = response.headers.get('content-type');
    let data: any;
    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      data = await response.text();
    }

    if (!response.ok) {
      const errorMessage = data?.message || data?.error || `Request failed with status ${response.status}`;
      const err = new Error(errorMessage) as any;
      err.status = response.status;
      err.data = data;
      throw err;
    }

    return data as T;
  } catch (error: any) {
    // If backend is unreachable (Failed to fetch / network error), seamlessly fall back to interactive demo engine
    if (isBrowser && (error.name === 'TypeError' || error.message?.includes('fetch') || error.message?.includes('NetworkError'))) {
      console.info('[FORTRESS QA] Backend unreachable at ' + API_BASE + ' - engaging interactive demo engine.');
      return executeMockRequest<T>(endpoint, options);
    }
    throw error;
  }
}
