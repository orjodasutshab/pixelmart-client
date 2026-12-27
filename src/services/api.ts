import type { UserRole } from '../types';

// Centralized backend API base URL for separate frontend/backend deployments.
// Empty string falls back to same-origin (useful with Vite dev proxy or reverse proxy).
const RAW_API_URL = (process.env.NEXT_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');

export function getApiOrigin(): string {
  if (RAW_API_URL) {
    try {
      return new URL(RAW_API_URL).origin;
    } catch {
      // fall through
    }
  }
  return typeof window !== 'undefined' ? window.location.origin : '';
}

export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return RAW_API_URL ? `${RAW_API_URL}${normalized}` : normalized;
}

export function resolveAssetUrl(src: string | undefined): string {
  if (!src) return '';
  if (src.startsWith('/public-uploads/')) {
    return apiUrl(src);
  }
  return src;
}

export function getWsUrl(token?: string | null): string {
  const qs = token ? `?token=${encodeURIComponent(token)}` : '';
  if (RAW_API_URL) {
    try {
      const parsed = new URL(RAW_API_URL);
      const protocol = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
      return `${protocol}//${parsed.host}/ws${qs}`;
    } catch {
      // fall through to same-origin
    }
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws${qs}`;
}

// Keep JWT strictly in JS module memory (never localStorage or sessionStorage).
// Full page reloads restore the session via the server-set HttpOnly cookie on GET /api/auth/me.
let memoryToken: string | null = null;

export function setMemoryToken(token: string | null): void {
  memoryToken = token && token.trim() ? token.trim() : null;
}

export function getMemoryToken(): string | null {
  return memoryToken;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
    body?: unknown;
    signal?: AbortSignal;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
  };
  if (memoryToken) {
    headers.Authorization = `Bearer ${memoryToken}`;
  }
  let bodyPayload: BodyInit | undefined;
  if (options.body !== undefined) {
    if (options.body instanceof FormData) {
      bodyPayload = options.body;
    } else {
      headers['Content-Type'] = 'application/json';
      bodyPayload = JSON.stringify(options.body);
    }
  }

  const res = await fetch(apiUrl(path), {
    method: options.method || 'GET',
    headers,
    body: bodyPayload,
    credentials: 'include',
    signal: options.signal,
  });

  const text = await res.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = {};
    }
  }

  if (!res.ok) {
    const msg = typeof data.error === 'string' ? data.error : `Request failed (${res.status}).`;
    const code = typeof data.code === 'string' ? data.code : undefined;
    if (
      typeof window !== 'undefined' &&
      !path.startsWith('/api/auth/login') &&
      !path.startsWith('/api/auth/me') &&
      (code === 'ACCOUNT_BLOCKED' || code === 'SESSION_REVOKED')
    ) {
      window.dispatchEvent(
        new CustomEvent('pixelmart:auth-invalidated', { detail: { code, message: msg } })
      );
    }
    throw new ApiError(msg, res.status, code);
  }

  return data as T;
}

export async function apiDownload(path: string, fallbackFilename: string): Promise<void> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
  };
  if (memoryToken) {
    headers.Authorization = `Bearer ${memoryToken}`;
  }
  const res = await fetch(apiUrl(path), {
    method: 'GET',
    headers,
    credentials: 'include',
  });
  if (!res.ok) {
    let msg = 'Unable to download file.';
    try {
      const json = (await res.json()) as { error?: string };
      if (json.error) msg = json.error;
    } catch {
      // ignore
    }
    throw new ApiError(msg, res.status);
  }
  const blob = await res.blob();
  const disposition = res.headers.get('content-disposition') || '';
  const match = disposition.match(/filename="([^"]+)"/i);
  const filename = match?.[1] || fallbackFilename;
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatDate(iso: string | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d);
}

export function safeExternalHref(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString();
    return null;
  } catch {
    return null;
  }
}

export function getDashboardPath(role: UserRole): string {
  if (role === 'admin') return '/dashboard/admin';
  if (role === 'seller') return '/dashboard/seller';
  return '/dashboard/buyer';
}

export function getEffectivePrice(price: number, discountPrice: number | null): number {
  return discountPrice !== null && discountPrice < price ? discountPrice : price;
}

export function getSafeRedirectPath(intended: string, fallback: string): string {
  return intended && intended.startsWith('/') && !intended.startsWith('//') ? intended : fallback;
}

export interface PasswordValidationResult {
  length: boolean;
  upper: boolean;
  lower: boolean;
  valid: boolean;
}

export function validatePasswordRules(password: string): PasswordValidationResult {
  const length = password.length >= 6;
  const upper = /[A-Z]/.test(password);
  const lower = /[a-z]/.test(password);
  return { length, upper, lower, valid: length && upper && lower };
}

export async function downloadOrderItem(
  orderId: string,
  productId: string,
  name: string
): Promise<void> {
  await apiDownload(
    `/api/orders/${encodeURIComponent(orderId)}/download/${encodeURIComponent(productId)}`,
    `${name}.txt`
  );
}

function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
