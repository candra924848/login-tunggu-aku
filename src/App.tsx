import { useEffect, useMemo, useState } from 'react';
import { Moon, ShieldCheck, Sun } from 'lucide-react';
import { AccessGate } from './components/AccessGate';
import { AdminPanel } from './components/AdminPanel';
import { NovelView } from './components/NovelView';
import { NOVEL_SHORT_TITLE } from './data/novelData';
import type { AccessRequest, AuthSession, ThemeMode } from './types';
import {
  createAccessId,
  deriveDisplayName,
  isAuthorEmail,
  loadRequests,
  loadSession,
  loadTheme,
  normalizeEmail,
  saveRequests,
  saveSession,
  saveTheme,
  updateRequestStatus,
} from './utils/accessStore';

type ActiveView = 'novel' | 'admin';

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [requests, setRequests] = useState<AccessRequest[]>(() => loadRequests());
  const [session, setSession] = useState<AuthSession | null>(() => loadSession());
  const [activeView, setActiveView] = useState<ActiveView>('novel');
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveRequests(requests);
  }, [requests]);

  useEffect(() => {
    saveSession(session);
  }, [session]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const currentRequest = useMemo(() => {
    if (!session || session.role === 'author') return null;
    return requests.find((req) => req.email === session.email) ?? null;
  }, [requests, session]);

  const pendingCount = useMemo(
    () => requests.filter((req) => req.status === 'pending').length,
    [requests]
  );

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleSubmitLogin = (rawEmail: string, rawName: string, rawMessage: string) => {
    const email = normalizeEmail(rawEmail);
    const displayName = deriveDisplayName(email, rawName);
    const now = new Date().toISOString();

    if (isAuthorEmail(email)) {
      const nextSession: AuthSession = {
        email,
        name: displayName,
        role: 'author',
        loggedInAt: now,
      };
      setSession(nextSession);
      setActiveView('admin');
      setNotice('Selamat datang kembali di panel penulis.');
      return;
    }

    const existing = requests.find((req) => req.email === email);
    if (!existing) {
      const newRequest: AccessRequest = {
        id: createAccessId(),
        email,
        name: displayName,
        message: rawMessage.trim(),
        status: 'pending',
        requestedAt: now,
        updatedAt: now,
      };
      setRequests((prev) => [newRequest, ...prev]);
      setNotice('Permohonan izin membaca telah dikirim ke penulis.');
    } else if (existing.status === 'approved') {
      setNotice('Aksesmu sudah disetujui. Selamat membaca.');
    } else if (existing.status === 'pending') {
      setNotice('Permohonanmu masih menunggu persetujuan penulis.');
    } else {
      setNotice('Permohonan sebelumnya belum disetujui.');
    }

    setSession({
      email,
      name: existing?.name || displayName,
      role: 'reader',
      loggedInAt: now,
    });
    setActiveView('novel');
  };

  const handleReRequest = (requestId: string, message: string) => {
    const now = new Date().toISOString();
    setRequests((prev) =>
      prev.map((req) =>
        req.id === requestId
          ? {
              ...req,
              status: 'pending',
              message: message.trim() || req.message,
              authorNote: undefined,
              requestedAt: now,
              updatedAt: now,
            }
          : req
      )
    );
    setNotice('Pengajuan ulang izin telah dikirim.');
  };

  const handleWithdraw = (requestId: string) => {
    setRequests((prev) => prev.filter((req) => req.id !== requestId));
    setSession(null);
    setActiveView('novel');
    setNotice('Permohonan akses telah dibatalkan.');
  };

  const handleRefreshStatus = () => {
    const latest = loadRequests();
    setRequests(latest);
    if (!session) return;
    const found = latest.find((req) => req.email === session.email);
    if (found?.status === 'approved') {
      setNotice('Izin telah disetujui. Novel terbuka.');
    } else if (found?.status === 'rejected') {
      setNotice('Status diperbarui: permohonan belum disetujui.');
    } else {
      setNotice('Masih menunggu persetujuan dari penulis.');
    }
  };

  const handleLogout = () => {
    setSession(null);
    setActiveView('novel');
  };

  const handleApprove = (id: string) => {
    setRequests((prev) => updateRequestStatus(prev, id, 'approved'));
    setNotice('Izin membaca telah diberikan.');
  };

  const handleReject = (id: string, note: string) => {
    setRequests((prev) => updateRequestStatus(prev, id, 'rejected', note));
    setNotice('Permohonan telah ditolak.');
  };

  const handleRevoke = (id: string) => {
    setRequests((prev) => updateRequestStatus(prev, id, 'rejected', 'Izin membaca dicabut penulis.'));
    setNotice('Izin membaca berhasil dicabut.');
  };

  const handleDelete = (id: string) => {
    setRequests((prev) => prev.filter((req) => req.id !== id));
    setNotice('Catatan permohonan dihapus.');
  };

  const handleAddPreApproved = (rawEmail: string, rawName: string) => {
    const email = normalizeEmail(rawEmail);
    const displayName = deriveDisplayName(email, rawName);
    const now = new Date().toISOString();
    const existing = requests.find((req) => req.email === email);

    if (existing) {
      setRequests((prev) =>
        prev.map((req) =>
          req.id === existing.id
            ? {
                ...req,
                name: rawName.trim() || req.name,
                status: 'approved',
                authorNote: undefined,
                updatedAt: now,
              }
            : req
        )
      );
      setNotice(`Izin untuk ${email} langsung disetujui.`);
      return;
    }

    const approvedItem: AccessRequest = {
      id: createAccessId(),
      email,
      name: displayName,
      message: 'Diizinkan langsung oleh penulis',
      status: 'approved',
      requestedAt: now,
      updatedAt: now,
    };
    setRequests((prev) => [approvedItem, ...prev]);
    setNotice(`${displayName} ditambahkan ke daftar pembaca diizinkan.`);
  };

  const hasNovelAccess =
    session !== null && (session.role === 'author' || currentRequest?.status === 'approved');

  return (
    <>
      {!hasNovelAccess ? (
        <AccessGate
          session={session}
          currentRequest={currentRequest}
          theme={theme}
          onToggleTheme={toggleTheme}
          onSubmitLogin={handleSubmitLogin}
          onReRequest={handleReRequest}
          onWithdraw={handleWithdraw}
          onRefreshStatus={handleRefreshStatus}
          onLogout={handleLogout}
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
                  onClick={handleLogout}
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
              onApprove={handleApprove}
              onReject={handleReject}
              onRevoke={handleRevoke}
              onDelete={handleDelete}
              onAddPreApproved={handleAddPreApproved}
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
          onLogout={handleLogout}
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
