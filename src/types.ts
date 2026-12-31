export type AccessStatus = 'pending' | 'approved' | 'rejected';

export type ThemeMode = 'light' | 'dark';

export interface AccessRequest {
  id: string;
  email: string;
  uid?: string | null;
  name: string;
  message: string;
  status: AccessStatus;
  authorNote?: string;
  fullAccess?: boolean;
  requestedAt: string;
  updatedAt: string;
}

export interface AuthSession {
  uid: string;
  email: string;
  name: string;
  photoURL?: string;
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
  startPage: number;
  chapterId?: string;
  locked?: boolean;
  comingSoon?: boolean;
}

export interface TextRun {
  text: string;
  italic?: boolean;
  bold?: boolean;
}

export type PreviewPageBlock =
  | {
      type: 'subheading';
      text: string;
    }
  | {
      type: 'paragraph';
      continued?: boolean;
      runs: TextRun[];
    };

export interface PreviewPage {
  page: number;
  chapterId: string;
  chapterLabel: string;
  chapterTitle: string;
  isChapterStart: boolean;
  blocks: PreviewPageBlock[];
}

