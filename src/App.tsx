import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { Moon, ShieldCheck, Sun } from 'lucide-react';
import { AccessGate } from './components/AccessGate';
import { AdminPanel } from './components/AdminPanel';
import { NovelView } from './components/NovelView';
import { NOVEL_SHORT_TITLE } from './data/novelData';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
  translateFirebaseError,
} from './firebase';
import type { AccessRequest, AccessStatus, AuthSession, ThemeMode } from './types';
import {
  deriveDisplayName,
  isAuthorEmail,
  loadTheme,
  MAX_MESSAGE_LENGTH,
  MAX_NAME_LENGTH,
  MAX_NOTE_LENGTH,
  normalizeEmail,
  saveTheme,
} from './utils/accessStore';

type ActiveView = 'novel' | 'admin';

const COLLECTION_NAME = 'accessRequests';

function parseAccessRequest(id: string, data: Record<string, unknown>): AccessRequest {
  const rawStatus = data.status;
  const status: AccessStatus =
    rawStatus === 'approved' || rawStatus === 'rejected' ? rawStatus : 'pending';
  return {
    id,
    email: typeof data.email === 'string' ? data.email : id,
    uid: typeof data.uid === 'string' ? data.uid : null,
    name: typeof data.name === 'string' ? data.name : deriveDisplayName(id),
    message: typeof data.message === 'string' ? data.message : '',
    status,
    authorNote: typeof data.authorNote === 'string' ? data.authorNote : undefined,
    fullAccess: data.fullAccess === true,
    requestedAt:
      typeof data.requestedAt === 'string' ? data.requestedAt : new Date().toISOString(),
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString(),
  };
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [authReady, setAuthReady] = useState(false);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [currentRequest, setCurrentRequest] = useState<AccessRequest | null>(null);
  const [requestLoaded, setRequestLoaded] = useState(false);
  const [activeView, setActiveView] = useState<ActiveView>('novel');
  const [actionLoading, setActionLoading] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    void testFirestoreConnection();
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user && user.email) {
        const email = normalizeEmail(user.email);
        const role: 'author' | 'reader' =
          isAuthorEmail(email) && user.emailVerified ? 'author' : 'reader';
        setSession({
          uid: user.uid,
          email,
          name: deriveDisplayName(email, user.displayName),
          photoURL: user.photoURL ?? undefined,
          role,
          loggedInAt: new Date().toISOString(),
        });
        setActiveView(role === 'author' ? 'admin' : 'novel');
        setErrorMessage(null);
        setRequestLoaded(false);
      } else {
        setSession(null);
        setRequests([]);
        setCurrentRequest(null);
        setRequestLoaded(false);
        setActiveView('novel');
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const sessionEmail = session?.email ?? '';
  const sessionRole = session?.role ?? null;

  useEffect(() => {
    if (!authReady || !sessionEmail || !sessionRole) return;

    if (sessionRole === 'author') {
      const q = query(
        collection(db, COLLECTION_NAME),
        orderBy('updatedAt', 'desc'),
        limit(200)
      );
      const unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const items = snapshot.docs.map((d) =>
            parseAccessRequest(d.id, d.data() as Record<string, unknown>)
          );
          setRequests(items);
          setRequestLoaded(true);
          setErrorMessage(null);
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
          setErrorMessage(translateFirebaseError(error));
          setRequestLoaded(true);
        }
      );
      return unsubscribe;
    }

    const docPath = `${COLLECTION_NAME}/${sessionEmail}`;
    const docRef = doc(db, COLLECTION_NAME, sessionEmail);
    const unsubscribe = onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setCurrentRequest(
            parseAccessRequest(snapshot.id, snapshot.data() as Record<string, unknown>)
          );
        } else {
          setCurrentRequest(null);
        }
        setRequestLoaded(true);
        setErrorMessage(null);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, docPath);
        setErrorMessage(translateFirebaseError(error));
        setRequestLoaded(true);
      }
    );
    return unsubscribe;
  }, [authReady, sessionEmail, sessionRole, retryNonce]);

  const pendingCount = useMemo(
    () => requests.filter((req) => req.status === 'pending').length,
    [requests]
  );

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleGoogleLogin = async () => {
    setActionLoading(true);
    setErrorMessage(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setErrorMessage(translateFirebaseError(error));
    } finally {
      setActionLoading(false);
    }
  };

  const handleSubmitRequest = async (rawMessage: string) => {
    if (!session || session.role !== 'reader') return;
    setActionLoading(true);
    setErrorMessage(null);
    const docPath = `${COLLECTION_NAME}/${session.email}`;
    const now = new Date().toISOString();
    try {
      await setDoc(doc(db, COLLECTION_NAME, session.email), {
        email: session.email,
        uid: session.uid,
        name: session.name.slice(0, MAX_NAME_LENGTH),
        message: rawMessage.trim().slice(0, MAX_MESSAGE_LENGTH),
        status: 'pending',
        requestedAt: now,
        updatedAt: now,
      });
      setNotice('Permohonan izin membaca telah dikirim ke penulis.');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
      setErrorMessage(translateFirebaseError(error));
    } finally {
      setActionLoading(false);
    }
  };

  const handleReRequest = async (requestId: string, rawMessage: string) => {
    if (!session || session.role !== 'reader') return;
    setActionLoading(true);
    setErrorMessage(null);
    const docPath = `${COLLECTION_NAME}/${requestId}`;
    const now = new Date().toISOString();
    try {
      await updateDoc(doc(db, COLLECTION_NAME, requestId), {
        email: session.email,
        uid: session.uid,
        name: session.name.slice(0, MAX_NAME_LENGTH),
        message: (rawMessage.trim() || currentRequest?.message || '').slice(0, MAX_MESSAGE_LENGTH),
        status: 'pending',
        authorNote: deleteField(),
        fullAccess: deleteField(),
        requestedAt: now,
        updatedAt: now,
      });
      setNotice('Pengajuan ulang izin telah dikirim.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
      setErrorMessage(translateFirebaseError(error));
    } finally {
      setActionLoading(false);
    }
  };

  const handleWithdraw = async (requestId: string) => {
    setActionLoading(true);
    setErrorMessage(null);
    const docPath = `${COLLECTION_NAME}/${requestId}`;
    try {
      await deleteDoc(doc(db, COLLECTION_NAME, requestId));
      setNotice('Permohonan akses telah dibatalkan.');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, docPath);
      setErrorMessage(translateFirebaseError(error));
    } finally {
      setActionLoading(false);
    }
  };

  const handleRefreshStatus = useCallback(async () => {
    if (!session || session.role !== 'reader') return;
    const docPath = `${COLLECTION_NAME}/${session.email}`;
    setErrorMessage(null);
    try {
      const snap = await getDoc(doc(db, COLLECTION_NAME, session.email));
      if (!snap.exists()) {
        setCurrentRequest(null);
        setRequestLoaded(true);
        setNotice('Belum ada permohonan yang tercatat untuk akun ini.');
        return;
      }
      const parsed = parseAccessRequest(snap.id, snap.data() as Record<string, unknown>);
      setCurrentRequest(parsed);
      setRequestLoaded(true);
      if (parsed.status === 'approved') {
        setNotice('Izin telah disetujui. Selamat membaca.');
      } else if (parsed.status === 'rejected') {
        setNotice('Status diperbarui: permohonan belum disetujui.');
      } else {
        setNotice('Masih menunggu persetujuan dari penulis.');
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, docPath);
      setErrorMessage(translateFirebaseError(error));
      setRequestLoaded(true);
    }
  }, [session]);

  const handleLogout = async () => {
    setErrorMessage(null);
    try {
      await signOut(auth);
      setActiveView('novel');
    } catch (error) {
      setErrorMessage(translateFirebaseError(error));
    }
  };

  const handleApprove = async (id: string) => {
    const docPath = `${COLLECTION_NAME}/${id}`;
    setErrorMessage(null);
    try {
      await updateDoc(doc(db, COLLECTION_NAME, id), {
        status: 'approved',
        authorNote: deleteField(),
        updatedAt: new Date().toISOString(),
      });
      setNotice('Izin membaca telah diberikan.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
      setErrorMessage(translateFirebaseError(error));
    }
  };

  const handleReject = async (id: string, note: string) => {
    const docPath = `${COLLECTION_NAME}/${id}`;
    const trimmed = note.trim().slice(0, MAX_NOTE_LENGTH);
    setErrorMessage(null);
    try {
      await updateDoc(doc(db, COLLECTION_NAME, id), {
        status: 'rejected',
        authorNote: trimmed ? trimmed : deleteField(),
        fullAccess: deleteField(),
        updatedAt: new Date().toISOString(),
      });
      setNotice('Permohonan telah ditolak.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
      setErrorMessage(translateFirebaseError(error));
    }
  };

  const handleRevoke = async (id: string) => {
    const docPath = `${COLLECTION_NAME}/${id}`;
    setErrorMessage(null);
    try {
      await updateDoc(doc(db, COLLECTION_NAME, id), {
        status: 'rejected',
        authorNote: 'Izin membaca dicabut penulis.',
        fullAccess: deleteField(),
        updatedAt: new Date().toISOString(),
      });
      setNotice('Izin membaca berhasil dicabut.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
      setErrorMessage(translateFirebaseError(error));
    }
  };

  const handleToggleFullAccess = async (id: string, nextFullAccess: boolean) => {
    const docPath = `${COLLECTION_NAME}/${id}`;
    setErrorMessage(null);
    try {
      await updateDoc(doc(db, COLLECTION_NAME, id), {
        status: 'approved',
        fullAccess: nextFullAccess,
        authorNote: deleteField(),
        updatedAt: new Date().toISOString(),
      });
      setNotice(
        nextFullAccess
          ? 'Akses penuh (hlm. 3–231) berhasil dibuka untuk pembaca ini.'
          : 'Akses pembaca dikembalikan ke pratinjau (hlm. 3–91).'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
      setErrorMessage(translateFirebaseError(error));
    }
  };

  const handleDelete = async (id: string) => {
    const docPath = `${COLLECTION_NAME}/${id}`;
    setErrorMessage(null);
    try {
      await deleteDoc(doc(db, COLLECTION_NAME, id));
      setNotice('Catatan permohonan dihapus.');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, docPath);
      setErrorMessage(translateFirebaseError(error));
    }
  };

  const handleAddPreApproved = async (
    rawEmail: string,
    rawName: string,
    grantFullAccess: boolean
  ) => {
    const email = normalizeEmail(rawEmail);
    const displayName = deriveDisplayName(email, rawName);
    const docPath = `${COLLECTION_NAME}/${email}`;
    const now = new Date().toISOString();
    const existing = requests.find((req) => req.email === email);
    setErrorMessage(null);
    try {
      if (existing) {
        await updateDoc(doc(db, COLLECTION_NAME, email), {
          name: (rawName.trim() || existing.name).slice(0, MAX_NAME_LENGTH),
          status: 'approved',
          ...(grantFullAccess ? { fullAccess: true } : { fullAccess: deleteField() }),
          authorNote: deleteField(),
          updatedAt: now,
        });
        setNotice(
          grantFullAccess
            ? `Izin akses penuh untuk ${email} langsung disetujui.`
            : `Izin pratinjau untuk ${email} langsung disetujui.`
        );
      } else {
        await setDoc(doc(db, COLLECTION_NAME, email), {
          email,
          uid: null,
          name: displayName,
          message: 'Diizinkan langsung oleh penulis',
          status: 'approved',
          ...(grantFullAccess ? { fullAccess: true } : {}),
          requestedAt: now,
          updatedAt: now,
        });
        setNotice(
          grantFullAccess
            ? `${displayName} ditambahkan dengan akses penuh (hlm. 3–231).`
            : `${displayName} ditambahkan ke daftar pembaca pratinjau.`
        );
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, docPath);
      setErrorMessage(translateFirebaseError(error));
    }
  };

  const hasNovelAccess =
    session !== null && (session.role === 'author' || currentRequest?.status === 'approved');
  const hasFullAccess =
    session !== null &&
    (session.role === 'author' ||
      (currentRequest?.status === 'approved' && currentRequest?.fullAccess === true));

  return (
    <>
      {!hasNovelAccess ? (
        <AccessGate
          session={session}
          currentRequest={currentRequest}
          requestLoaded={requestLoaded}
          authLoading={!authReady}
          actionLoading={actionLoading}
          errorMessage={errorMessage}
          theme={theme}
          onToggleTheme={toggleTheme}
          onGoogleLogin={() => void handleGoogleLogin()}
          onSubmitRequest={(msg) => void handleSubmitRequest(msg)}
          onReRequest={(id, msg) => void handleReRequest(id, msg)}
          onWithdraw={(id) => void handleWithdraw(id)}
          onRefreshStatus={() => void handleRefreshStatus()}
          onLogout={() => void handleLogout()}
        />
      ) : session.role === 'author' && activeView === 'admin' ? (
        <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex flex-col">
          <nav
            aria-label="Navigasi panel penulis"
            className="sticky top-0 z-30 h-[var(--nav-h)] bg-[#1c1747] text-[#fff3d6]"
          >
            <div className="mx-auto flex h-full max-w-5xl items-center justify-between gap-4 px-5 sm:px-8">
              <button
                type="button"
                onClick={() => setActiveView('novel')}
                className="font-serif-editorial cursor-pointer text-lg font-semibold italic whitespace-nowrap text-[#fff3d6]"
              >
                {NOVEL_SHORT_TITLE}
              </button>
              <div className="font-sans-ui flex items-center gap-3">
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#fff3d6]/35 px-3 py-1.5 text-xs text-[#fff3d6] transition-colors duration-200 hover:bg-[#fff3d6] hover:text-[#2a1f33]"
                >
                  {theme === 'dark' ? (
                    <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">
                    {theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView('novel')}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#fff3d6] px-3.5 py-1.5 text-xs font-medium whitespace-nowrap text-[#1c1747] transition-colors duration-200 hover:bg-[#f6c67a]"
                >
                  Lihat Novel
                </button>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="cursor-pointer text-xs text-[#fff3d6]/85 underline-offset-4 hover:text-white hover:underline"
                >
                  Keluar
                </button>
              </div>
            </div>
          </nav>

          <div className="flex-1">
            <AdminPanel
              requests={requests}
              errorMessage={errorMessage}
              onApprove={(id) => void handleApprove(id)}
              onReject={(id, note) => void handleReject(id, note)}
              onRevoke={(id) => void handleRevoke(id)}
              onToggleFullAccess={(id, fullAccess) => void handleToggleFullAccess(id, fullAccess)}
              onDelete={(id) => void handleDelete(id)}
              onAddPreApproved={(email, name, fullAccess) =>
                void handleAddPreApproved(email, name, fullAccess)
              }
              onRetry={() => {
                setErrorMessage(null);
                setRetryNonce((n) => n + 1);
              }}
              onBackToNovel={() => setActiveView('novel')}
            />
          </div>
        </div>
      ) : (
        <NovelView
          session={session}
          hasFullAccess={hasFullAccess}
          theme={theme}
          pendingCount={pendingCount}
          onToggleTheme={toggleTheme}
          onOpenAdmin={() => setActiveView('admin')}
          onLogout={() => void handleLogout()}
        />
      )}

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="font-sans-ui fixed right-4 bottom-4 z-50 flex max-w-sm items-center gap-2 rounded-xl border border-[#fff3d6]/25 bg-[#1c1747] px-4 py-3 text-xs font-medium text-[#fff3d6] shadow-[0_14px_36px_rgba(0,0,0,0.32)]"
        >
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#f6c67a]" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}
    </>
  );
}
