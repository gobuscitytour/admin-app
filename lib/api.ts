// Server-side client for the GoBus backend (ARCHITECTURE.md section 2).
// Every call runs on the admin server with the JWT from the httpOnly session cookie.
// Never import this file from a 'use client' component.

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import type {
  AdminUser,
  ApiErrorBody,
  AuthResponse,
  Envelope,
  Message,
  Quote,
  ResourceKey,
  Settings,
  Stats,
} from './types';

export const API_URL = (process.env.API_URL || 'http://localhost:4000/api/v1').replace(/\/+$/, '');
export const SESSION_COOKIE = process.env.SESSION_COOKIE_NAME || 'gb_admin_token';

/** Thrown for every non-2xx response, and with status 0 when the backend can't be reached. */
export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;
  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
  get unreachable() {
    return this.status === 0;
  }
  /** Backend is down or its database is not connected. */
  get down() {
    return this.status === 0 || this.code === 'db_unavailable';
  }
}

/** Human message for the backend's error codes (see ARCHITECTURE.md section 2 + backend extras). */
export function friendlyMessage(e: ApiError): string {
  switch (e.code) {
    case 'API_UNREACHABLE':
      return 'API unreachable. Is the backend running?';
    case 'db_unavailable':
      return 'The API is up but the database is not connected. Check MONGODB_URI in backend/.env.';
    case 'duplicate_key': {
      const d = e.details as Record<string, unknown> | undefined;
      const field = d && typeof d === 'object' ? Object.keys((d.keyValue as object) ?? d)[0] : undefined;
      return `An item with this ${field || 'value'} already exists.`;
    }
    case 'rate_limited':
      return 'Too many requests. Wait a moment and try again.';
    case 'auth_not_configured':
      return 'Backend auth is not configured (JWT_SECRET is empty).';
    case 'google_not_configured':
      return 'Google sign-in is not configured on the backend (GOOGLE_CLIENT_ID).';
    case 'moovs_not_configured':
      return 'Moovs is not configured yet (MOOVS_API_TOKEN is empty in backend/.env).';
    case 'moovs_phone_required':
      return 'Moovs needs a phone number on this quote before it can be sent.';
    case 'moovs_error':
      return `Moovs rejected the request: ${e.message}`;
    default:
      return e.message;
  }
}


type Query = Record<string, string | number | boolean | undefined | null>;

interface FetchOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Query;
  /** Send the session JWT (default true). */
  auth?: boolean;
  /** Bearer token to use instead of the cookie (used right after login). */
  token?: string;
}

function buildUrl(path: string, query?: Query) {
  const url = new URL(API_URL + (path.startsWith('/') ? path : `/${path}`));
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

export async function getSessionToken(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value || undefined;
}

export async function apiFetch<T>(path: string, opts: FetchOptions = {}): Promise<Envelope<T>> {
  const { method = 'GET', body, query, auth = true } = opts;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const token = opts.token ?? (await getSessionToken());
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new ApiError(0, 'API_UNREACHABLE', `API unreachable at ${API_URL}`);
  }

  if (res.status === 204) return { data: undefined as T };

  let json: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }

  if (!res.ok) {
    // An expired or revoked token: drop the session (the proxy clears the cookie on this URL).
    if (res.status === 401 && auth) redirect('/login?expired=1');
    const err = (json as ApiErrorBody | null)?.error;
    throw new ApiError(
      res.status,
      err?.code || `HTTP_${res.status}`,
      err?.message || res.statusText || 'Request failed',
      err?.details,
    );
  }

  if (json && typeof json === 'object' && 'data' in json) return json as Envelope<T>;
  return { data: json as T };
}

/** For pages: resolves to {data} or {error} so a down backend renders a banner instead of crashing. */
export async function load<T>(
  p: Promise<Envelope<T>>,
): Promise<{ data: T; meta?: Envelope<T>['meta']; error?: undefined } | { data?: undefined; meta?: undefined; error: ApiError }> {
  try {
    const r = await p;
    return { data: r.data, meta: r.meta };
  } catch (e) {
    if (e instanceof ApiError) return { error: e };
    throw e; // includes Next.js redirect() signals
  }
}

// ---------- Auth ----------
export const auth = {
  google: (credential: string) =>
    apiFetch<AuthResponse>('/auth/google', { method: 'POST', body: { credential }, auth: false }),
  devLogin: (email: string) =>
    apiFetch<AuthResponse>('/auth/dev-login', { method: 'POST', body: { email }, auth: false }),
  me: () => apiFetch<AdminUser>('/auth/me'),
};

// ---------- Dashboard ----------
export const getStats = () => apiFetch<Stats>('/admin/stats');

// ---------- Generic content resources ----------
export type Item = Record<string, unknown> & { _id?: string; id?: string };

export const content = {
  list: (resource: ResourceKey, query?: Query) =>
    apiFetch<Item[]>(`/admin/${resource}`, { query }),
  get: (resource: ResourceKey, id: string) =>
    apiFetch<Item>(`/admin/${resource}/${encodeURIComponent(id)}`),
  create: (resource: ResourceKey, body: unknown) =>
    apiFetch<Item>(`/admin/${resource}`, { method: 'POST', body }),
  update: (resource: ResourceKey, id: string, body: unknown) =>
    apiFetch<Item>(`/admin/${resource}/${encodeURIComponent(id)}`, { method: 'PATCH', body }),
  remove: (resource: ResourceKey, id: string) =>
    apiFetch<unknown>(`/admin/${resource}/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  reorder: (resource: ResourceKey, ids: string[]) =>
    apiFetch<unknown>(`/admin/${resource}/reorder`, { method: 'PATCH', body: { ids } }),
};

// ---------- Settings ----------
export const settings = {
  get: () => apiFetch<Settings>('/admin/settings'),
  put: (body: Partial<Settings>) => apiFetch<Settings>('/admin/settings', { method: 'PUT', body }),
};

// ---------- Quotes ----------
export const quotes = {
  list: (query?: Query) => apiFetch<Quote[]>('/admin/quotes', { query }),
  get: (id: string) => apiFetch<Quote>(`/admin/quotes/${encodeURIComponent(id)}`),
  update: (id: string, body: { status?: string; adminNotes?: string }) =>
    apiFetch<Quote>(`/admin/quotes/${encodeURIComponent(id)}`, { method: 'PATCH', body }),
  remove: (id: string) =>
    apiFetch<unknown>(`/admin/quotes/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  pushToMoovs: (id: string) =>
    apiFetch<unknown>(`/admin/quotes/${encodeURIComponent(id)}/moovs`, { method: 'POST', body: {} }),
};

// ---------- Messages ----------
export const messages = {
  list: (query?: Query) => apiFetch<Message[]>('/admin/messages', { query }),
  get: (id: string) => apiFetch<Message>(`/admin/messages/${encodeURIComponent(id)}`),
  update: (id: string, body: { status?: string }) =>
    apiFetch<Message>(`/admin/messages/${encodeURIComponent(id)}`, { method: 'PATCH', body }),
  remove: (id: string) =>
    apiFetch<unknown>(`/admin/messages/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

// ---------- Admin users (owner only) ----------
export const users = {
  list: () => apiFetch<AdminUser[]>('/admin/users'),
  create: (body: { email: string; name?: string; role: string }) =>
    apiFetch<AdminUser>('/admin/users', { method: 'POST', body }),
  update: (id: string, body: Partial<Pick<AdminUser, 'role' | 'active' | 'name'>>) =>
    apiFetch<AdminUser>(`/admin/users/${encodeURIComponent(id)}`, { method: 'PATCH', body }),
  remove: (id: string) =>
    apiFetch<unknown>(`/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

/** Current admin, or null when the backend is unreachable (layout still renders). */
export const getCurrentUser = cache(async (): Promise<{ user: AdminUser | null; error?: ApiError }> => {
  const r = await load(auth.me());
  return r.error ? { user: null, error: r.error } : { user: r.data };
});

/** Turns error.details from the backend (zod issues or a field map) into {field: message}. */
export function fieldErrorsFrom(details: unknown): Record<string, string> | undefined {
  if (!details) return undefined;
  const out: Record<string, string> = {};
  const push = (path: unknown, msg: unknown) => {
    const key = Array.isArray(path) ? path.join('.') : String(path ?? '');
    if (key && typeof msg === 'string' && !out[key]) out[key] = msg;
  };
  if (Array.isArray(details)) {
    for (const d of details) {
      if (d && typeof d === 'object') {
        const o = d as Record<string, unknown>;
        push(o.path ?? o.field ?? o.param, o.message ?? o.msg);
      }
    }
  } else if (typeof details === 'object') {
    const o = details as Record<string, unknown>;
    // zod .flatten() shape
    if (o.fieldErrors && typeof o.fieldErrors === 'object') {
      for (const [k, v] of Object.entries(o.fieldErrors as Record<string, unknown>)) {
        push(k, Array.isArray(v) ? v[0] : v);
      }
    } else {
      for (const [k, v] of Object.entries(o)) {
        push(k, Array.isArray(v) ? v[0] : typeof v === 'object' && v ? (v as { message?: string }).message : v);
      }
    }
  }
  return Object.keys(out).length ? out : undefined;
}
