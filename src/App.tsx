import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
  type ConfirmationResult,
} from 'firebase/auth';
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
  appleProvider,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
  translateFirebaseError,
} from './firebase';
import type {
  AccessRequest,
  AccessStatus,
  AuthProviderKind,
  AuthSession,
  ThemeMode,
} from './types';
import {
  deriveDisplayName,
  detectProviderKind,
  isAuthorEmail,
  loadTheme,
  MAX_MESSAGE_LENGTH,
  MAX_NAME_LENGTH,
  MAX_NOTE_LENGTH,
  normalizeEmail,
  normalizePhoneNumber,
  saveTheme,
} from './utils/accessStore';

type ActiveView = 'novel' | 'admin';

const COLLECTION_NAME = 'accessRequests';

function parseProvider(value: unknown): AuthProviderKind | undefined {
  if (value === 'google' || value === 'apple' || value === 'phone') return value;
  return undefined;
}

function parseAccessRequest(id: string, data: Record<string, unknown>): AccessRequest {
  const rawStatus = data.status;
  const status: AccessStatus =
    rawStatus === 'approved' || rawStatus === 'rejected' ? rawStatus : 'pending';
  const email = typeof data.email === 'string' ? data.email : '';
  const phoneNumber = typeof data.phoneNumber === 'string' ? data.phoneNumber : undefined;
  return {
    id,
    email,
    phoneNumber,
    provider: parseProvider(data.provider),
    uid: typeof data.uid === 'string' ? data.uid : null,
    name:
      typeof data.name === 'string'
        ? data.name
        : deriveDisplayName(email, null, phoneNumber),
    message: typeof data.message === 'string' ? data.message : '',
    status,
    authorNote: typeof data.authorNote === 'string' ? data.authorNote : undefined,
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
  const [activeLoginMethod, setActiveLoginMethod] = useState<AuthProviderKind | null>(null);
  const [phoneStep, setPhoneStep] = useState<'idle' | 'code_sent'>('idle');
  const [pendingPhoneNumber, setPendingPhoneNumber] = useState('');
  const [retryNonce, setRetryNonce] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);
  const confirmationRef = useRef<ConfirmationResult | null>(null);

  const clearRecaptcha = useCallback(() => {
    if (recaptchaRef.current) {
      try {
        recaptchaRef.current.clear();
      } catch {
        // Ignore cleanup errors if element already detached
      }
      recaptchaRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearRecaptcha();
    };
  }, [clearRecaptcha]);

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
      if (user && (user.email || user.phoneNumber)) {
        const email = user.email ? normalizeEmail(user.email) : '';
        const phoneNumber = user.phoneNumber ? normalizePhoneNumber(user.phoneNumber) : undefined;
        const accessKey = email || phoneNumber || user.uid;
        const provider = detectProviderKind(user.providerData, !email && Boolean(phoneNumber));
        const role: 'author' | 'reader' =
          email && isAuthorEmail(email) && user.emailVerified ? 'author' : 'reader';

        setSession({
          uid: user.uid,
          accessKey,
          email,
          phoneNumber,
          provider,
          name: deriveDisplayName(email, user.displayName, phoneNumber),
          photoURL: user.photoURL ?? undefined,
          role,
          loggedInAt: new Date().toISOString(),
        });
        setActiveView(role === 'author' ? 'admin' : 'novel');
        setPhoneStep('idle');
        setPendingPhoneNumber('');
        confirmationRef.current = null;
        clearRecaptcha();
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
  }, [clearRecaptcha]);

  const sessionAccessKey = session?.accessKey ?? '';
  const sessionRole = session?.role ?? null;

  useEffect(() => {
    if (!authReady || !sessionAccessKey || !sessionRole) return;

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

    const docPath = `${COLLECTION_NAME}/${sessionAccessKey}`;
    const docRef = doc(db, COLLECTION_NAME, sessionAccessKey);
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
  }, [authReady, sessionAccessKey, sessionRole, retryNonce]);

  const pendingCount = useMemo(
    () => requests.filter((req) => req.status === 'pending').length,
    [requests]
  );

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleGoogleLogin = async () => {
    setActionLoading(true);
    setActiveLoginMethod('google');
    setErrorMessage(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setErrorMessage(translateFirebaseError(error));
    } finally {
      setActionLoading(false);
      setActiveLoginMethod(null);
    }
  };

  const handleAppleLogin = async () => {
    setActionLoading(true);
    setActiveLoginMethod('apple');
    setErrorMessage(null);
    try {
      await signInWithPopup(auth, appleProvider);
    } catch (error) {
      setErrorMessage(translateFirebaseError(error));
    } finally {
      setActionLoading(false);
      setActiveLoginMethod(null);
    }
  };

  const handleSendPhoneOtp = async (phoneNumber: string) => {
    setActionLoading(true);
    setActiveLoginMethod('phone');
    setErrorMessage(null);
    try {
      clearRecaptcha();
      const verifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        size: 'invisible',
      });
      recaptchaRef.current = verifier;
      const confirmation = await signInWithPhoneNumber(auth, phoneNumber, verifier);
      confirmationRef.current = confirmation;
      setPendingPhoneNumber(phoneNumber);
      setPhoneStep('code_sent');
      setNotice('Kode OTP telah dikirim melalui SMS.');
    } catch (error) {
      clearRecaptcha();
      setErrorMessage(translateFirebaseError(error));
    } finally {
      setActionLoading(false);
      setActiveLoginMethod(null);
    }
  };

  const handleVerifyPhoneOtp = async (code: string) => {
    const confirmation = confirmationRef.current;
    if (!confirmation) {
      setPhoneStep('idle');
      setErrorMessage('Sesi verifikasi sudah berakhir. Silakan kirim ulang kode OTP.');
      return;
    }
    setActionLoading(true);
    setActiveLoginMethod('phone');
    setErrorMessage(null);
    try {
      await confirmation.confirm(code);
    } catch (error) {
      setErrorMessage(translateFirebaseError(error));
    } finally {
      setActionLoading(false);
      setActiveLoginMethod(null);
    }
  };

  const handleResetPhoneStep = () => {
    clearRecaptcha();
    confirmationRef.current = null;
    setPhoneStep('idle');
    setPendingPhoneNumber('');
    setErrorMessage(null);
  };

  const handleSubmitRequest = async (rawMessage: string, customName?: string) => {
    if (!session || session.role !== 'reader') return;
    setActionLoading(true);
    setErrorMessage(null);
    const docPath = `${COLLECTION_NAME}/${session.accessKey}`;
    const now = new Date().toISOString();
    const finalName = deriveDisplayName(
      session.email,
      customName || session.name,
      session.phoneNumber
    );
    try {
      const payload: Record<string, unknown> = {
        email: session.email,
        provider: session.provider,
        uid: session.uid,
        name: finalName.slice(0, MAX_NAME_LENGTH),
        message: rawMessage.trim().slice(0, MAX_MESSAGE_LENGTH),
        status: 'pending',
        requestedAt: now,
        updatedAt: now,
      };
      if (session.phoneNumber) {
        payload.phoneNumber = session.phoneNumber;
      }
      await setDoc(doc(db, COLLECTION_NAME, session.accessKey), payload);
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
      const payload: Record<string, unknown> = {
        email: session.email,
        provider: session.provider,
        uid: session.uid,
        name: (currentRequest?.name || session.name).slice(0, MAX_NAME_LENGTH),
        message: (rawMessage.trim() || currentRequest?.message || '').slice(0, MAX_MESSAGE_LENGTH),
        status: 'pending',
        authorNote: deleteField(),
        requestedAt: now,
        updatedAt: now,
      };
      if (session.phoneNumber) {
        payload.phoneNumber = session.phoneNumber;
      }
      await updateDoc(doc(db, COLLECTION_NAME, requestId), payload);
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
    const docPath = `${COLLECTION_NAME}/${session.accessKey}`;
    setErrorMessage(null);
    try {
      const snap = await getDoc(doc(db, COLLECTION_NAME, session.accessKey));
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
    handleResetPhoneStep();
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
        updatedAt: new Date().toISOString(),
      });
      setNotice('Izin membaca berhasil dicabut.');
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

  const handleAddPreApproved = async (rawIdentifier: string, rawName: string) => {
    const isEmail = rawIdentifier.includes('@');
    const email = isEmail ? normalizeEmail(rawIdentifier) : '';
    const phoneNumber = !isEmail ? normalizePhoneNumber(rawIdentifier) : undefined;
    const accessKey = email || phoneNumber || '';
    if (!accessKey) return;

    const displayName = deriveDisplayName(email, rawName, phoneNumber);
    const docPath = `${COLLECTION_NAME}/${accessKey}`;
    const now = new Date().toISOString();
    const existing = requests.find((req) => req.id === accessKey);
    setErrorMessage(null);
    try {
      if (existing) {
        await updateDoc(doc(db, COLLECTION_NAME, accessKey), {
          name: (rawName.trim() || existing.name).slice(0, MAX_NAME_LENGTH),
          status: 'approved',
          authorNote: deleteField(),
          updatedAt: now,
        });
        setNotice(`Izin untuk ${accessKey} langsung disetujui.`);
      } else {
        const payload: Record<string, unknown> = {
          email,
          provider: isEmail ? 'google' : 'phone',
          uid: null,
          name: displayName,
          message: 'Diizinkan langsung oleh penulis',
          status: 'approved',
          requestedAt: now,
          updatedAt: now,
        };
        if (phoneNumber) {
          payload.phoneNumber = phoneNumber;
        }
        await setDoc(doc(db, COLLECTION_NAME, accessKey), payload);
        setNotice(`${displayName} ditambahkan ke daftar pembaca diizinkan.`);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, docPath);
      setErrorMessage(translateFirebaseError(error));
    }
  };

  const hasNovelAccess =
    session !== null && (session.role === 'author' || currentRequest?.status === 'approved');

  return (
    <>
      {!hasNovelAccess ? (
        <AccessGate
          session={session}
          currentRequest={currentRequest}
          requestLoaded={requestLoaded}
          authLoading={!authReady}
          actionLoading={actionLoading}
          activeLoginMethod={activeLoginMethod}
          phoneStep={phoneStep}
          pendingPhoneNumber={pendingPhoneNumber}
          errorMessage={errorMessage}
          theme={theme}
          onToggleTheme={toggleTheme}
          onGoogleLogin={() => void handleGoogleLogin()}
          onAppleLogin={() => void handleAppleLogin()}
          onSendPhoneOtp={(phone) => void handleSendPhoneOtp(phone)}
          onVerifyPhoneOtp={(code) => void handleVerifyPhoneOtp(code)}
          onResetPhoneStep={handleResetPhoneStep}
          onSubmitRequest={(msg, customName) => void handleSubmitRequest(msg, customName)}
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
              onDelete={(id) => void handleDelete(id)}
              onAddPreApproved={(identifier, name) => void handleAddPreApproved(identifier, name)}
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
