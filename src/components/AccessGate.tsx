import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Clock3,
  LogOut,
  Moon,
  RefreshCw,
  Send,
  Sun,
  XCircle,
} from 'lucide-react';
import {
  AUTHOR_EMAIL,
  AUTHOR_NAME,
  NOVEL_SHORT_TITLE,
  NOVEL_TAGLINE,
  NOVEL_TITLE,
} from '../data/novelData';
import type { AccessRequest, AuthSession, ThemeMode } from '../types';
import { formatIndonesianDate, isValidEmail, normalizeEmail } from '../utils/accessStore';
import { BookCover3D } from './BookCover3D';

interface AccessGateProps {
  session: AuthSession | null;
  currentRequest: AccessRequest | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSubmitLogin: (email: string, name: string, message: string) => void;
  onReRequest: (requestId: string, message: string) => void;
  onWithdraw: (requestId: string) => void;
  onRefreshStatus: () => void;
  onLogout: () => void;
}

function GoogleMark() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29a7.18 7.18 0 0 1 0-4.58V6.62H1.29a12 12 0 0 0 0 10.76l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function AccessGate({
  session,
  currentRequest,
  theme,
  onToggleTheme,
  onSubmitLogin,
  onReRequest,
  onWithdraw,
  onRefreshStatus,
  onLogout,
}: AccessGateProps) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [retryMessage, setRetryMessage] = useState('');
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);

  const handleLoginSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedEmail = normalizeEmail(email);
    if (!cleanedEmail || !isValidEmail(cleanedEmail)) {
      setError('Masukkan alamat email Google yang valid.');
      return;
    }
    setError('');
    onSubmitLogin(cleanedEmail, name, message);
  };

  const handleFillAuthor = () => {
    setEmail(AUTHOR_EMAIL);
    setName(AUTHOR_NAME);
    setMessage('');
    setError('');
  };

  const handleRetrySubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!currentRequest) return;
    onReRequest(currentRequest.id, retryMessage);
    setRetryMessage('');
  };

  const isPending = session && currentRequest?.status === 'pending';
  const isRejected = session && currentRequest?.status === 'rejected';

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex flex-col">
      <header className="w-full bg-[#1c1747] text-[#fff3d6]">
        <div className="mx-auto flex h-15 max-w-6xl items-center justify-between px-5 sm:px-8">
          <span className="font-serif-editorial text-lg font-semibold italic whitespace-nowrap">
            {NOVEL_SHORT_TITLE}
          </span>
          <button
            type="button"
            onClick={onToggleTheme}
            className="font-sans-ui inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#fff3d6]/40 px-3 py-1.5 text-xs text-[#fff3d6] transition-colors duration-200 hover:bg-[#fff3d6] hover:text-[#2a1f33]"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                Mode Terang
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                Mode Gelap
              </>
            )}
          </button>
        </div>
      </header>

      <main className="hero-dusk flex-1">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-5 py-12 sm:px-8 md:grid-cols-[1.15fr_0.85fr] md:py-16 lg:gap-16">
          <div className="flex flex-col gap-6">
            <div>
              <p className="font-sans-ui mb-3 text-xs tracking-[0.16em] text-[#fff3d6]/80 uppercase">
                Akses Pembaca Terpilih
              </p>
              <h1 className="font-serif-editorial text-[clamp(2.4rem,6vw,4.35rem)] leading-[1.03] font-semibold italic [text-wrap:balance]">
                {NOVEL_TITLE}
              </h1>
              <p className="font-serif-editorial mt-4 max-w-[36ch] text-xl italic text-[#fff3d6]/90 sm:text-2xl">
                {NOVEL_TAGLINE}
              </p>
              <p className="font-sans-ui mt-4 text-sm font-light text-[#fff3d6]/85">
                Sebuah novel oleh <strong className="font-medium text-[#fff3d6]">{AUTHOR_NAME}</strong>
              </p>
            </div>

            <div className="max-w-lg rounded-2xl border border-[var(--line)]/60 bg-[var(--surface-elevated)] p-6 text-[var(--ink)] shadow-[0_24px_56px_rgba(12,9,32,0.34)] sm:p-7">
              {!session && (
                <form onSubmit={handleLoginSubmit} noValidate className="flex flex-col gap-4">
                  <div>
                    <h2 className="font-serif-editorial text-2xl font-semibold italic text-[var(--ink)]">
                      Masuk dengan akun Google
                    </h2>
                    <p className="font-sans-ui mt-1 text-xs leading-relaxed text-[var(--muted)]">
                      Setiap pembaca memerlukan izin langsung dari penulis sebelum isi novel dibuka.
                    </p>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="gate-email"
                      className="font-sans-ui text-xs font-medium text-[var(--ink)]"
                    >
                      Alamat email Google
                    </label>
                    <input
                      id="gate-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="nama@gmail.com"
                      className="font-sans-ui w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]/70 focus:border-[var(--gold)] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="gate-name"
                      className="font-sans-ui text-xs font-medium text-[var(--ink)]"
                    >
                      Nama panggilan atau lengkap{' '}
                      <span className="font-normal text-[var(--muted)]">(opsional)</span>
                    </label>
                    <input
                      id="gate-name"
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Contoh: Rina Sari"
                      className="font-sans-ui w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]/70 focus:border-[var(--gold)] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="gate-message"
                      className="font-sans-ui text-xs font-medium text-[var(--ink)]"
                    >
                      Pesan untuk penulis{' '}
                      <span className="font-normal text-[var(--muted)]">(opsional)</span>
                    </label>
                    <textarea
                      id="gate-message"
                      rows={2}
                      maxLength={240}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Tulis alasan singkat atau salam untuk penulis…"
                      className="font-sans-ui w-full resize-none rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]/70 focus:border-[var(--gold)] focus:outline-none"
                    />
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="font-sans-ui text-xs font-medium text-[var(--status-rejected)]"
                    >
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="font-sans-ui mt-1 inline-flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#1c1747] px-5 py-3 text-sm font-medium text-[#fff3d6] transition-colors duration-200 hover:bg-[#2c2564] dark:bg-[#f6c67a] dark:text-[#1b1634] dark:hover:bg-[#ffd58f]"
                  >
                    <GoogleMark />
                    Lanjutkan dengan Google
                  </button>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-3.5">
                    <button
                      type="button"
                      onClick={handleFillAuthor}
                      className="font-sans-ui cursor-pointer text-xs font-medium text-[var(--accent)] underline-offset-4 hover:underline"
                    >
                      Masuk sebagai penulis?
                    </button>
                    <span className="font-sans-ui text-[11px] text-[var(--muted)]">
                      Tersimpan lokal di peramban ini
                    </span>
                  </div>
                </form>
              )}

              {isPending && currentRequest && (
                <div className="flex flex-col gap-5">
                  <div className="flex items-start gap-3">
                    <Clock3
                      className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-pending)]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-sans-ui text-xs font-medium text-[var(--status-pending)]">
                        Menunggu izin penulis
                      </p>
                      <h2 className="font-serif-editorial mt-0.5 text-2xl font-semibold italic text-[var(--ink)]">
                        Permohonanmu sedang ditinjau
                      </h2>
                    </div>
                  </div>

                  <p className="font-sans-ui text-sm leading-relaxed text-[var(--muted)]">
                    Halo <strong className="font-medium text-[var(--ink)]">{currentRequest.name}</strong>.
                    Akunmu (<span className="text-[var(--ink)]">{currentRequest.email}</span>) sudah
                    masuk ke daftar tunggu. Novel akan terbuka otomatis begitu{' '}
                    <span className="text-[var(--ink)]">{AUTHOR_NAME}</span> menyetujui permintaanmu.
                  </p>

                  <dl className="grid grid-cols-1 gap-2 border-y border-[var(--line)] py-3.5 font-sans-ui text-xs sm:grid-cols-2">
                    <div>
                      <dt className="text-[var(--muted)]">Diajukan pada</dt>
                      <dd className="mt-0.5 font-medium text-[var(--ink)] tabular-nums">
                        {formatIndonesianDate(currentRequest.requestedAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--muted)]">Penyetuju akses</dt>
                      <dd className="mt-0.5 font-medium text-[var(--ink)] break-all">
                        {AUTHOR_EMAIL}
                      </dd>
                    </div>
                    {currentRequest.message && (
                      <div className="sm:col-span-2 pt-1">
                        <dt className="text-[var(--muted)]">Pesanmu</dt>
                        <dd className="mt-0.5 italic text-[var(--ink)]">
                          “{currentRequest.message}”
                        </dd>
                      </div>
                    )}
                  </dl>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={onRefreshStatus}
                      className="font-sans-ui inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1c1747] px-4 py-2 text-xs font-medium text-[#fff3d6] transition-colors duration-200 hover:bg-[#2c2564] dark:bg-[#f6c67a] dark:text-[#1b1634] dark:hover:bg-[#ffd58f]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      Periksa status
                    </button>
                    <button
                      type="button"
                      onClick={onLogout}
                      className="font-sans-ui inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--line)] px-4 py-2 text-xs font-medium text-[var(--ink)] transition-colors duration-200 hover:bg-[var(--surface)]"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      Ganti akun
                    </button>
                  </div>

                  {!confirmWithdraw ? (
                    <button
                      type="button"
                      onClick={() => setConfirmWithdraw(true)}
                      className="font-sans-ui self-start cursor-pointer text-xs text-[var(--muted)] underline-offset-4 hover:text-[var(--status-rejected)] hover:underline"
                    >
                      Batalkan permohonan akses
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-3 border-t border-[var(--line)] pt-3 font-sans-ui text-xs">
                      <span className="text-[var(--ink)]">Yakin membatalkan permohonan ini?</span>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmWithdraw(false);
                          onWithdraw(currentRequest.id);
                        }}
                        className="cursor-pointer font-medium text-[var(--status-rejected)] hover:underline"
                      >
                        Ya, batalkan
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmWithdraw(false)}
                        className="cursor-pointer text-[var(--muted)] hover:underline"
                      >
                        Batal
                      </button>
                    </div>
                  )}
                </div>
              )}

              {isRejected && currentRequest && (
                <div className="flex flex-col gap-5">
                  <div className="flex items-start gap-3">
                    <XCircle
                      className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-rejected)]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-sans-ui text-xs font-medium text-[var(--status-rejected)]">
                        Izin belum diberikan
                      </p>
                      <h2 className="font-serif-editorial mt-0.5 text-2xl font-semibold italic text-[var(--ink)]">
                        Permohonan belum disetujui
                      </h2>
                    </div>
                  </div>

                  <p className="font-sans-ui text-sm leading-relaxed text-[var(--muted)]">
                    Maaf <strong className="font-medium text-[var(--ink)]">{currentRequest.name}</strong>,
                    saat ini akses membaca untuk{' '}
                    <span className="text-[var(--ink)]">{currentRequest.email}</span> belum dapat
                    diberikan oleh penulis.
                  </p>

                  {currentRequest.authorNote && (
                    <div className="border-y border-[var(--line)] py-3 font-sans-ui text-xs">
                      <p className="text-[var(--muted)]">Catatan penulis</p>
                      <p className="mt-1 italic text-[var(--ink)]">“{currentRequest.authorNote}”</p>
                    </div>
                  )}

                  <form onSubmit={handleRetrySubmit} className="flex flex-col gap-3">
                    <label
                      htmlFor="retry-message"
                      className="font-sans-ui text-xs font-medium text-[var(--ink)]"
                    >
                      Pesan tambahan untuk pengajuan ulang{' '}
                      <span className="font-normal text-[var(--muted)]">(opsional)</span>
                    </label>
                    <textarea
                      id="retry-message"
                      rows={2}
                      maxLength={240}
                      value={retryMessage}
                      onChange={(e) => setRetryMessage(e.target.value)}
                      placeholder="Sampaikan pesan singkat ke penulis…"
                      className="font-sans-ui w-full resize-none rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]/70 focus:border-[var(--gold)] focus:outline-none"
                    />
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="submit"
                        className="font-sans-ui inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1c1747] px-4 py-2 text-xs font-medium text-[#fff3d6] transition-colors duration-200 hover:bg-[#2c2564] dark:bg-[#f6c67a] dark:text-[#1b1634] dark:hover:bg-[#ffd58f]"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        Ajukan ulang izin
                      </button>
                      <button
                        type="button"
                        onClick={onLogout}
                        className="font-sans-ui inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--line)] px-4 py-2 text-xs font-medium text-[var(--ink)] transition-colors duration-200 hover:bg-[var(--surface)]"
                      >
                        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                        Ganti akun
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {session && !currentRequest && (
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-2 text-[var(--status-approved)]">
                    <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                    <span className="font-sans-ui text-sm font-medium">Menyiapkan akses…</span>
                  </div>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="font-sans-ui self-start cursor-pointer text-xs text-[var(--muted)] hover:underline"
                  >
                    Kembali ke halaman masuk
                  </button>
                </div>
              )}
            </div>

            <p className="font-sans-ui max-w-lg text-[11px] leading-relaxed text-[#fff3d6]/75">
              Catatan: Karena penyimpanan cloud (Firebase) tidak diaktifkan, akun dan daftar izin
              disimpan secara lokal di peramban ini dan bukan verifikasi Google OAuth lintas perangkat.
            </p>
          </div>

          <div className="flex justify-center md:justify-end">
            <BookCover3D />
          </div>
        </div>
      </main>

      <footer className="bg-[var(--bg)] px-5 py-6 text-center font-serif-editorial text-sm text-[var(--muted)]">
        © 2026 {AUTHOR_NAME}. Seluruh hak cipta dilindungi.
      </footer>
    </div>
  );
}
