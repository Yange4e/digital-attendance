const API_BASE_KEY = 'da_api_base';
const CONFIGURED_BASE = (import.meta.env.VITE_API_URL ?? '').trim();
const normalizeBase = (value: string) => {
  const base = value.trim().replace(/\/+$/, '');
  if (!base) return (CONFIGURED_BASE || '/api').replace(/\/+$/, '');
  return base.endsWith('/api') ? base : `${base}/api`;
};
const storedBase = () => { try { return localStorage.getItem(API_BASE_KEY) ?? ''; } catch { return ''; } };
let BASE = normalizeBase(storedBase() || CONFIGURED_BASE);
const KEY = 'da_token';

let token: string | null = (() => { try { return localStorage.getItem(KEY); } catch { return null; } })();
let onUnauthorized: (() => void) | null = null;

export const getToken = () => token;
export const getApiBase = () => BASE;
export function setApiBase(value: string) {
  const next = normalizeBase(value);
  BASE = next;
  try {
    if (value.trim()) localStorage.setItem(API_BASE_KEY, next);
    else localStorage.removeItem(API_BASE_KEY);
  } catch { /* ignore private browsing storage errors */ }
}
export function setToken(t: string | null) {
  token = t;
  try { if (t) localStorage.setItem(KEY, t); else localStorage.removeItem(KEY); } catch { /* ignore */ }
}
export const setUnauthorizedHandler = (fn: (() => void) | null) => { onUnauthorized = fn; };

export class ApiError extends Error {
  constructor(public status: number, public code: string, public details?: Record<string, unknown>) { super(code); }
}

export async function api<T>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 15000);
  try {
    res = await fetch(`${BASE}${path}`, {
      method: opts.method ?? 'GET',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw new ApiError(0, 'NETWORK_TIMEOUT');
    throw new ApiError(0, 'NETWORK');
  } finally {
    window.clearTimeout(timeout);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const code = (data?.error as string) || 'GENERIC';
    if (res.status === 401 && code === 'UNAUTHORIZED') onUnauthorized?.();
    throw new ApiError(res.status, code, data?.details);
  }
  return data as T;
}

export const qs = (o: Record<string, string | undefined>) => {
  const p = new URLSearchParams();
  Object.entries(o).forEach(([k, v]) => { if (v) p.set(k, v); });
  const s = p.toString();
  return s ? `?${s}` : '';
};
