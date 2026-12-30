import { AUTHOR_EMAIL, AUTHOR_NAME } from '../data/novelData';
import type { AuthProviderKind, ThemeMode } from '../types';

const THEME_KEY = 'tadps_theme_mode_v1';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const E164_PHONE_PATTERN = /^\+[1-9]\d{7,14}$/;

export const MAX_NAME_LENGTH = 100;
export const MAX_MESSAGE_LENGTH = 240;
export const MAX_NOTE_LENGTH = 240;

function getStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(raw: string): boolean {
  return EMAIL_PATTERN.test(normalizeEmail(raw));
}

export function normalizePhoneNumber(raw: string): string {
  const cleaned = raw.trim().replace(/[\s\-().]+/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('+')) return cleaned;
  if (cleaned.startsWith('00')) return `+${cleaned.slice(2)}`;
  if (cleaned.startsWith('0')) return `+62${cleaned.slice(1)}`;
  if (cleaned.startsWith('62')) return `+${cleaned}`;
  return `+${cleaned}`;
}

export function isValidPhoneNumber(raw: string): boolean {
  const normalized = normalizePhoneNumber(raw);
  return E164_PHONE_PATTERN.test(normalized);
}

export function isAuthorEmail(raw: string | null | undefined): boolean {
  if (!raw) return false;
  return normalizeEmail(raw) === AUTHOR_EMAIL;
}

export function detectProviderKind(
  providerData: { providerId: string }[],
  hasPhoneOnly: boolean
): AuthProviderKind {
  if (providerData.some((p) => p.providerId === 'apple.com')) return 'apple';
  if (providerData.some((p) => p.providerId === 'phone') || hasPhoneOnly) return 'phone';
  return 'google';
}

export function getProviderLabel(provider?: AuthProviderKind): string {
  if (provider === 'apple') return 'Apple';
  if (provider === 'phone') return 'Telepon';
  return 'Google';
}

export function loadTheme(): ThemeMode {
  const storage = getStorage();
  if (storage) {
    const saved = storage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}

export function formatIndonesianDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return '—';
  }
}

export function deriveDisplayName(
  email: string,
  providedName?: string | null,
  phoneNumber?: string | null
): string {
  const trimmed = (providedName ?? '').trim();
  if (trimmed) return trimmed.slice(0, MAX_NAME_LENGTH);
  if (email && isAuthorEmail(email)) return AUTHOR_NAME;
  if (email) {
    const local = normalizeEmail(email).split('@')[0] ?? 'Pembaca';
    return local
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (ch) => ch.toUpperCase())
      .slice(0, MAX_NAME_LENGTH);
  }
  if (phoneNumber) {
    const tail = phoneNumber.slice(-4);
    return `Pembaca (${tail})`;
  }
  return 'Pembaca';
}
