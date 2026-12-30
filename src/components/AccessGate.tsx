import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Clock3,
  Loader2,
  LogOut,
  Moon,
  RefreshCw,
  Send,
  Smartphone,
  Sun,
  XCircle,
} from 'lucide-react';
import {
  AUTHOR_NAME,
  NOVEL_SHORT_TITLE,
  NOVEL_TAGLINE,
  NOVEL_TITLE,
} from '../data/novelData';
import type { AccessRequest, AuthSession, ThemeMode } from '../types';
import {
  formatIndonesianDate,
  getProviderLabel,
  isValidPhoneNumber,
  MAX_MESSAGE_LENGTH,
  MAX_NAME_LENGTH,
  normalizePhoneNumber,
} from '../utils/accessStore';
import { BookCover3D } from './BookCover3D';

interface AccessGateProps {
  session: AuthSession | null;
  currentRequest: AccessRequest | null;
  requestLoaded: boolean;
  authLoading: boolean;
  actionLoading: boolean;
  activeLoginMethod: 'google' | 'apple' | 'phone' | null;
  phoneStep: 'idle' | 'code_sent';
  pendingPhoneNumber: string;
  errorMessage: string | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onGoogleLogin: () => void;
  onAppleLogin: () => void;
  onSendPhoneOtp: (phoneNumber: string) => void;
  onVerifyPhoneOtp: (code: string) => void;
  onResetPhoneStep: () => void;
  onSubmitRequest: (message: string, customName?: string) => void;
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

function AppleMark() {
  return (
    <svg className="h-4 w-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M16.365 1.43c0 1.14-.42 2.2-1.24 3.16-.96 1.12-2.15 1.77-3.43 1.67a3.22 3.22 0 0 1-.03-.42c0-1.09.47-2.26 1.3-3.17.42-.48.95-.88 1.59-1.2.64-.31 1.24-.48 1.78-.51.02.16.03.32.03.47zm4.525 16.03c-.33.76-.72 1.45-1.18 2.09-.62.88-1.13 1.49-1.52 1.83-.61.56-1.26.85-1.97.87-.5 0-1.11-.14-1.82-.43-.71-.29-1.37-.43-1.96-.43-.62 0-1.29.14-2.01.43-.72.29-1.3.44-1.74.46-.68.03-1.35-.27-2.01-.9-.43-.38-.96-1.01-1.6-1.9-.68-.95-1.24-2.06-1.68-3.32-.47-1.36-.71-2.68-.71-3.95 0-1.46.31-2.72.95-3.78.5-.85 1.16-1.52 1.98-2.01.82-.49 1.71-.74 2.66-.76.52 0 1.2.16 2.05.48.84.32 1.38.48 1.62.48.18 0 .78-.19 1.8-.57.97-.35 1.79-.5 2.46-.45 1.82.15 3.19.86 4.1 2.15-1.63.99-2.43 2.38-2.41 4.16.02 1.39.52 2.54 1.51 3.46.45.42.95.75 1.51.99-.12.35-.25.69-.39 1.01z" />
    </svg>
  );
}

export function AccessGate({
  session,
  currentRequest,
  requestLoaded,
  authLoading,
  actionLoading,
  activeLoginMethod,
  phoneStep,
  pendingPhoneNumber,
  errorMessage,
  theme,
  onToggleTheme,
  onGoogleLogin,
  onAppleLogin,
  onSendPhoneOtp,
  onVerifyPhoneOtp,
  onResetPhoneStep,
  onSubmitRequest,
  onReRequest,
  onWithdraw,
  onRefreshStatus,
  onLogout,
}: AccessGateProps) {
  const [showPhoneForm, setShowPhoneForm] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');

  const [readerName, setReaderName] = useState('');
  const [message, setMessage] = useState('');
  const [retryMessage, setRetryMessage] = useState('');
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);

  const handleSendOtpSubmit = (e: FormEvent) => {
    e.preventDefault();
    const normalized = normalizePhoneNumber(phoneInput);
    if (!normalized || !isValidPhoneNumber(normalized)) {
      setPhoneError('Masukkan nomor telepon valid, misalnya 081234567890 atau +6281234567890.');
      return;
    }
    setPhoneError('');
    setOtpInput('');
    onSendPhoneOtp(normalized);
  };

  const handleVerifyOtpSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedOtp = otpInput.replace(/\D/g, '');
    if (cleanedOtp.length < 6) {
      setOtpError('Masukkan 6 digit kode OTP dari SMS.');
      return;
    }
    setOtpError('');
    onVerifyPhoneOtp(cleanedOtp);
  };

  const handleBackToMethods = () => {
    setShowPhoneForm(false);
    setPhoneError('');
    setOtpError('');
    setOtpInput('');
    onResetPhoneStep();
  };

  const handleRequestSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmitRequest(message.slice(0, MAX_MESSAGE_LENGTH), readerName.trim() || undefined);
    setMessage('');
    setReaderName('');
  };

  const handleRetrySubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!currentRequest) return;
    onReRequest(currentRequest.id, retryMessage.slice(0, MAX_MESSAGE_LENGTH));
    setRetryMessage('');
  };

  const isChecking = authLoading || (session !== null && !requestLoaded);
  const needsRequest = session !== null && requestLoaded && currentRequest === null && !errorMessage;
  const isPending = session !== null && currentRequest?.status === 'pending';
  const isRejected = session !== null && currentRequest?.status === 'rejected';
  const isPhonePanelOpen = showPhoneForm || phoneStep === 'code_sent';

  const displayIdentity = (session?.email || session?.phoneNumber || '').trim();
  const requestIdentity = (currentRequest?.email || currentRequest?.phoneNumber || '').trim();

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
              {errorMessage && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2.5 rounded-lg border border-[var(--status-rejected)]/30 bg-[var(--status-rejected)]/10 p-3 font-sans-ui text-xs leading-relaxed text-[var(--status-rejected)]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {isChecking && (
                <div className="flex items-center gap-3 py-4 font-sans-ui text-sm text-[var(--muted)]">
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" aria-hidden="true" />
                  <span>Memeriksa akun dan status izin membaca…</span>
                </div>
              )}

              {!authLoading && !session && !isPhonePanelOpen && (
                <div className="flex flex-col gap-3">
                  <div className="mb-1">
                    <h2 className="font-serif-editorial text-2xl font-semibold italic text-[var(--ink)]">
                      Masuk untuk membaca
                    </h2>
                    <p className="font-sans-ui mt-1 text-xs leading-relaxed text-[var(--muted)]">
                      Pilih metode masuk untuk mengajukan permohonan membaca. Isi novel hanya
                      terbuka setelah mendapat izin langsung dari{' '}
                      <span className="text-[var(--ink)]">{AUTHOR_NAME}</span>.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={onGoogleLogin}
                    className="font-sans-ui inline-flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#1c1747] px-5 py-3 text-sm font-medium text-[#fff3d6] transition-colors duration-200 hover:bg-[#2c2564] disabled:cursor-not-allowed disabled:opacity-70 dark:bg-[#f6c67a] dark:text-[#1b1634] dark:hover:bg-[#ffd58f]"
                  >
                    {actionLoading && activeLoginMethod === 'google' ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <GoogleMark />
                    )}
                    {actionLoading && activeLoginMethod === 'google'
                      ? 'Menghubungkan ke Google…'
                      : 'Masuk dengan Google'}
                  </button>

                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={onAppleLogin}
                    className="font-sans-ui inline-flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#111111] px-5 py-3 text-sm font-medium text-white transition-colors duration-200 hover:bg-[#2a2a2a] disabled:cursor-not-allowed disabled:opacity-70 dark:border dark:border-[#fff3d6]/30 dark:bg-white dark:text-[#111111] dark:hover:bg-[#eaeaea]"
                  >
                    {actionLoading && activeLoginMethod === 'apple' ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <AppleMark />
                    )}
                    {actionLoading && activeLoginMethod === 'apple'
                      ? 'Menghubungkan ke Apple…'
                      : 'Masuk dengan Apple'}
                  </button>

                  <div className="my-1 flex items-center gap-3 font-sans-ui text-[11px] text-[var(--muted)]">
                    <span className="h-px flex-1 bg-[var(--line)]" />
                    <span>atau</span>
                    <span className="h-px flex-1 bg-[var(--line)]" />
                  </div>

                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => setShowPhoneForm(true)}
                    className="font-sans-ui inline-flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-[var(--line)] bg-transparent px-5 py-3 text-sm font-medium text-[var(--ink)] transition-colors duration-200 hover:bg-[var(--surface)] disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    <Smartphone className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                    Masuk dengan Nomor Telepon
                  </button>

                  <p className="font-sans-ui mt-1 border-t border-[var(--line)] pt-3.5 text-[11px] leading-relaxed text-[var(--muted)]">
                    Akses penulis akan otomatis diarahkan ke Panel Izin Pembaca setelah masuk dengan
                    akun yang terdaftar.
                  </p>
                </div>
              )}

              {!authLoading && !session && isPhonePanelOpen && phoneStep === 'idle' && (
                <form onSubmit={handleSendOtpSubmit} noValidate className="flex flex-col gap-4">
                  <div>
                    <button
                      type="button"
                      onClick={handleBackToMethods}
                      className="font-sans-ui mb-2.5 inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--accent)] underline-offset-4 hover:underline"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      Pilih metode lain
                    </button>
                    <h2 className="font-serif-editorial text-2xl font-semibold italic text-[var(--ink)]">
                      Masuk dengan nomor telepon
                    </h2>
                    <p className="font-sans-ui mt-1 text-xs leading-relaxed text-[var(--muted)]">
                      Kami akan mengirimkan 6 digit kode verifikasi (OTP) melalui SMS.
                    </p>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="gate-phone"
                      className="font-sans-ui text-xs font-medium text-[var(--ink)]"
                    >
                      Nomor telepon
                    </label>
                    <input
                      id="gate-phone"
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      value={phoneInput}
                      onChange={(e) => {
                        setPhoneInput(e.target.value);
                        if (phoneError) setPhoneError('');
                      }}
                      placeholder="0812 3456 7890"
                      className="font-sans-ui w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]/70 focus:border-[var(--gold)] focus:outline-none tabular-nums"
                    />
                    {phoneInput.trim() && isValidPhoneNumber(phoneInput) && (
                      <span className="font-sans-ui text-[11px] text-[var(--muted)] tabular-nums">
                        Format SMS: {normalizePhoneNumber(phoneInput)}
                      </span>
                    )}
                    {phoneError && (
                      <p role="alert" className="font-sans-ui text-xs text-[var(--status-rejected)]">
                        {phoneError}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="font-sans-ui inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1c1747] px-5 py-3 text-sm font-medium text-[#fff3d6] transition-colors duration-200 hover:bg-[#2c2564] disabled:cursor-not-allowed disabled:opacity-70 dark:bg-[#f6c67a] dark:text-[#1b1634] dark:hover:bg-[#ffd58f]"
                  >
                    {actionLoading && activeLoginMethod === 'phone' ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Smartphone className="h-4 w-4" aria-hidden="true" />
                    )}
                    {actionLoading && activeLoginMethod === 'phone'
                      ? 'Mengirim kode OTP…'
                      : 'Kirim kode OTP'}
                  </button>
                </form>
              )}

              {!authLoading && !session && phoneStep === 'code_sent' && (
                <form onSubmit={handleVerifyOtpSubmit} noValidate className="flex flex-col gap-4">
                  <div>
                    <h2 className="font-serif-editorial text-2xl font-semibold italic text-[var(--ink)]">
                      Masukkan kode OTP
                    </h2>
                    <p className="font-sans-ui mt-1 text-xs leading-relaxed text-[var(--muted)]">
                      Kode verifikasi telah dikirim ke{' '}
                      <strong className="font-medium text-[var(--ink)] tabular-nums">
                        {pendingPhoneNumber}
                      </strong>
                      .
                    </p>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="gate-otp"
                      className="font-sans-ui text-xs font-medium text-[var(--ink)]"
                    >
                      Kode OTP (6 digit)
                    </label>
                    <input
                      id="gate-otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={otpInput}
                      onChange={(e) => {
                        setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                        if (otpError) setOtpError('');
                      }}
                      placeholder="123456"
                      className="font-sans-ui w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-center text-lg font-medium tracking-[0.35em] text-[var(--ink)] placeholder:tracking-normal placeholder:text-[var(--muted)]/60 focus:border-[var(--gold)] focus:outline-none tabular-nums"
                    />
                    {otpError && (
                      <p role="alert" className="font-sans-ui text-xs text-[var(--status-rejected)]">
                        {otpError}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="font-sans-ui inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1c1747] px-5 py-3 text-sm font-medium text-[#fff3d6] transition-colors duration-200 hover:bg-[#2c2564] disabled:cursor-not-allowed disabled:opacity-70 dark:bg-[#f6c67a] dark:text-[#1b1634] dark:hover:bg-[#ffd58f]"
                  >
                    {actionLoading && activeLoginMethod === 'phone' ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : null}
                    {actionLoading && activeLoginMethod === 'phone'
                      ? 'Memverifikasi…'
                      : 'Verifikasi & Masuk'}
                  </button>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-3 font-sans-ui text-xs">
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => {
                        setOtpInput('');
                        setOtpError('');
                        onResetPhoneStep();
                      }}
                      className="cursor-pointer text-[var(--muted)] underline-offset-4 hover:text-[var(--ink)] hover:underline"
                    >
                      Ganti nomor
                    </button>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={handleBackToMethods}
                      className="cursor-pointer text-[var(--accent)] underline-offset-4 hover:underline"
                    >
                      Pilih metode lain
                    </button>
                  </div>
                </form>
              )}

              {!authLoading && session && !requestLoaded && errorMessage && (
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onRefreshStatus}
                    className="font-sans-ui inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1c1747] px-4 py-2 text-xs font-medium text-[#fff3d6] transition-colors duration-200 hover:bg-[#2c2564] dark:bg-[#f6c67a] dark:text-[#1b1634]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Coba lagi
                  </button>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="font-sans-ui inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--line)] px-4 py-2 text-xs font-medium text-[var(--ink)] transition-colors duration-200 hover:bg-[var(--surface)]"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    Keluar
                  </button>
                </div>
              )}

              {!isChecking && needsRequest && session && (
                <form onSubmit={handleRequestSubmit} className="flex flex-col gap-4">
                  <div>
                    <h2 className="font-serif-editorial text-2xl font-semibold italic text-[var(--ink)]">
                      Minta izin membaca
                    </h2>
                    <p className="font-sans-ui mt-1 text-xs leading-relaxed text-[var(--muted)]">
                      Terhubung lewat {getProviderLabel(session.provider)}:{' '}
                      <span className="break-all font-medium text-[var(--ink)]">
                        {displayIdentity}
                      </span>
                    </p>
                  </div>

                  {session.provider === 'phone' && (
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="gate-reader-name"
                        className="font-sans-ui text-xs font-medium text-[var(--ink)]"
                      >
                        Nama panggilan atau lengkap{' '}
                        <span className="font-normal text-[var(--muted)]">(opsional)</span>
                      </label>
                      <input
                        id="gate-reader-name"
                        type="text"
                        maxLength={MAX_NAME_LENGTH}
                        value={readerName}
                        onChange={(e) => setReaderName(e.target.value)}
                        placeholder="Agar penulis mudah mengenali Anda"
                        className="font-sans-ui w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]/70 focus:border-[var(--gold)] focus:outline-none"
                      />
                    </div>
                  )}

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
                      rows={3}
                      maxLength={MAX_MESSAGE_LENGTH}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Sampaikan salam atau alasan singkat mengapa Anda ingin membaca novel ini…"
                      className="font-sans-ui w-full resize-none rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]/70 focus:border-[var(--gold)] focus:outline-none"
                    />
                    <span className="font-sans-ui self-end text-[11px] text-[var(--muted)] tabular-nums">
                      {message.length}/{MAX_MESSAGE_LENGTH}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="submit"
                      disabled={actionLoading}
                      className="font-sans-ui inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1c1747] px-5 py-2.5 text-xs font-medium text-[#fff3d6] transition-colors duration-200 hover:bg-[#2c2564] disabled:cursor-not-allowed disabled:opacity-70 dark:bg-[#f6c67a] dark:text-[#1b1634] dark:hover:bg-[#ffd58f]"
                    >
                      {actionLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      Kirim permohonan izin
                    </button>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={onLogout}
                      className="font-sans-ui inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--line)] px-4 py-2.5 text-xs font-medium text-[var(--ink)] transition-colors duration-200 hover:bg-[var(--surface)]"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      Ganti akun
                    </button>
                  </div>
                </form>
              )}

              {!isChecking && isPending && currentRequest && (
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
                    Akunmu (<span className="break-all text-[var(--ink)]">{requestIdentity}</span>)
                    sudah masuk ke daftar tunggu. Halaman ini akan terbuka otomatis begitu{' '}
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
                      <dd className="mt-0.5 font-medium text-[var(--ink)]">{AUTHOR_NAME}</dd>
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
                        disabled={actionLoading}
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

              {!isChecking && isRejected && currentRequest && (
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
                    <span className="break-all text-[var(--ink)]">{requestIdentity}</span> belum
                    dapat diberikan oleh penulis.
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
                      maxLength={MAX_MESSAGE_LENGTH}
                      value={retryMessage}
                      onChange={(e) => setRetryMessage(e.target.value)}
                      placeholder="Sampaikan pesan singkat ke penulis…"
                      className="font-sans-ui w-full resize-none rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]/70 focus:border-[var(--gold)] focus:outline-none"
                    />
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="submit"
                        disabled={actionLoading}
                        className="font-sans-ui inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1c1747] px-4 py-2 text-xs font-medium text-[#fff3d6] transition-colors duration-200 hover:bg-[#2c2564] disabled:opacity-70 dark:bg-[#f6c67a] dark:text-[#1b1634] dark:hover:bg-[#ffd58f]"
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

              {/* Invisible reCAPTCHA mount point for Firebase Phone Auth */}
              <div id="recaptcha-container" />
            </div>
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
