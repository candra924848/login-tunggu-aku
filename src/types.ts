export type AccessStatus = 'pending' | 'approved' | 'rejected';

export type ThemeMode = 'light' | 'dark';

export interface AccessRequest {
  id: string;
  email: string;
  name: string;
  message: string;
  status: AccessStatus;
  authorNote?: string;
  requestedAt: string;
  updatedAt: string;
}

export interface AuthSession {
  email: string;
  name: string;
  role: 'author' | 'reader';
  loggedInAt: string;
}

export interface CharacterItem {
  name: string;
  description: string;
}

export interface QuoteItem {
  text: string;
  source: string;
}

export interface ChapterItem {
  number: string;
  title: string;
  comingSoon?: boolean;
}
