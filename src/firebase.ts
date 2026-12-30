import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics';
import { initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyCqiu_Wt-4YZrLUmFiBbXbjXiqE8EPFlXk',
  authDomain: 'data-pembaca-novel.firebaseapp.com',
  projectId: 'data-pembaca-novel',
  storageBucket: 'data-pembaca-novel.firebasestorage.app',
  messagingSenderId: '447684527729',
  appId: '1:447684527729:web:0f884e246e32000fc8fdd0',
  measurementId: 'G-WQG8WVFTGR',
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
auth.languageCode = 'id';
export const db = getFirestore(app);
export let analytics: Analytics | null = null;

if (typeof window !== 'undefined') {
  void isSupported()
    .then((supported) => {
      if (supported) {
        analytics = getAnalytics(app);
      }
    })
    .catch(() => {
      // Analytics is optional and may be blocked by browser privacy settings
    });
}

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  return errInfo;
}

export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firebase client is offline. Please verify your Firebase configuration.');
      return false;
    }
    return true;
  }
}

export function translateFirebaseError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  const message = error instanceof Error ? error.message : String(error);

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Jendela login Google ditutup sebelum selesai.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Pop-up login Google diblokir oleh peramban. Izinkan pop-up untuk situs ini lalu coba lagi.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'Domain situs ini belum terdaftar di Firebase Console (Authentication → Settings → Authorized domains).';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Login Google belum diaktifkan di Firebase Console (Authentication → Sign-in method → Google).';
  }
  if (code === 'auth/network-request-failed') {
    return 'Koneksi internet bermasalah. Periksa jaringan Anda lalu coba lagi.';
  }
  if (code === 'permission-denied' || message.toLowerCase().includes('insufficient permissions')) {
    return 'Akses Firestore ditolak. Pastikan aturan keamanan di file firestore.rules sudah diterapkan di Firebase Console.';
  }
  if (code === 'unavailable' || message.toLowerCase().includes('offline')) {
    return 'Tidak dapat terhubung ke Firestore saat ini. Pastikan database Firestore sudah dibuat di Firebase Console.';
  }
  if (code === 'failed-precondition') {
    return 'Firestore memerlukan konfigurasi database atau indeks terlebih dahulu di Firebase Console.';
  }
  return 'Terjadi kendala saat menghubungi Firebase. Silakan coba beberapa saat lagi.';
}
