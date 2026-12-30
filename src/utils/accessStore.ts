import { AUTHOR_EMAIL, AUTHOR_NAME } from '../data/novelData';
import type { AccessRequest, AccessStatus, AuthSession, ThemeMode } from '../types';

const REQUESTS_KEY = 'tadps_access_requests_v1';
const SESSION_KEY = 'tadps_auth_session_v1';
const THEME_KEY = 'tadps_theme_mode_v1';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

export function isAuthorEmail(raw: string): boolean {
  return normalizeEmail(raw) === AUTHOR_EMAIL;
}

export function loadRequests(): AccessRequest[] {
  const storage = getStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(REQUESTS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is AccessRequest =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as AccessRequest).id === 'string' &&
        typeof (item as AccessRequest).email === 'string' &&
        typeof (item as AccessRequest).status === 'string'
    );
  } catch {
    return [];
  }
}

export function saveRequests(requests: AccessRequest[]): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(REQUESTS_KEY, JSON.stringify(requests));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSession(): AuthSession | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (
      typeof parsed.email !== 'string' ||
      typeof parsed.name !== 'string' ||
      (parsed.role !== 'author' && parsed.role !== 'reader')
    ) {
      return null;
    }
    return {
      email: normalizeEmail(parsed.email),
      name: parsed.name,
      role: isAuthorEmail(parsed.email) ? 'author' : 'reader',
      loggedInAt: typeof parsed.loggedInAt === 'string' ? parsed.loggedInAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveSession(session: AuthSession | null): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    if (session) {
      storage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      storage.removeItem(SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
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

export function createAccessId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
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

export function deriveDisplayName(email: string, providedName: string): string {
  const trimmed = providedName.trim();
  if (trimmed) return trimmed;
  if (isAuthorEmail(email)) return AUTHOR_NAME;
  const local = normalizeEmail(email).split('@')[0] ?? 'Pembaca';
  return local
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function updateRequestStatus(
  list: AccessRequest[],
  id: string,
  status: AccessStatus,
  authorNote?: string
): AccessRequest[] {
  const now = new Date().toISOString();
  return list.map((req) =>
    req.id === id
      ? {
          ...req,
          status,
          authorNote: authorNote !== undefined ? authorNote.trim() || undefined : req.authorNote,
          updatedAt: now,
        }
      : req
  );
}
