import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCheck,
  Copy,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  UserPlus,
  X,
} from 'lucide-react';
import { AUTHOR_EMAIL, AUTHOR_NAME } from '../data/novelData';
import type { AccessRequest, AccessStatus } from '../types';
import {
  formatIndonesianDate,
  isValidEmail,
  MAX_NAME_LENGTH,
  MAX_NOTE_LENGTH,
  normalizeEmail,
} from '../utils/accessStore';

type FilterTab = 'all' | AccessStatus | 'full';

interface AdminPanelProps {
  requests: AccessRequest[];
  errorMessage: string | null;
  onApprove: (id: string) => void;
  onReject: (id: string, note: string) => void;
  onRevoke: (id: string) => void;
  onToggleFullAccess: (id: string, fullAccess: boolean) => void;
  onDelete: (id: string) => void;
  onAddPreApproved: (email: string, name: string, fullAccess: boolean) => void;
  onRetry: () => void;
  onBackToNovel: () => void;
}

function buildFirestoreRules(): string {
  return `rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    function isSignedIn() {
      return request.auth != null && request.auth.token.email is string;
    }

    function userEmail() {
      return request.auth.token.email.lower();
    }

    function isAuthor() {
      return isSignedIn()
        && request.auth.token.email_verified == true
        && userEmail() == '${AUTHOR_EMAIL}';
    }

    function isOwner(emailId) {
      return isSignedIn() && userEmail() == emailId;
    }

    function validStatus(s) {
      return s == 'pending' || s == 'approved' || s == 'rejected';
    }

    function validBaseFields(data, emailId) {
      return data.keys().hasAll(['email', 'name', 'message', 'status', 'requestedAt', 'updatedAt'])
        && data.keys().hasOnly(['email', 'uid', 'name', 'message', 'status', 'authorNote', 'fullAccess', 'requestedAt', 'updatedAt'])
        && data.email is string
        && data.email == emailId
        && data.email.size() <= 254
        && data.name is string
        && data.name.size() >= 1
        && data.name.size() <= 100
        && data.message is string
        && data.message.size() <= 240
        && validStatus(data.status)
        && data.requestedAt is string
        && data.requestedAt.size() <= 40
        && data.updatedAt is string
        && data.updatedAt.size() <= 40
        && (!('uid' in data) || data.uid == null || (data.uid is string && data.uid.size() <= 128))
        && (!('authorNote' in data) || (data.authorNote is string && data.authorNote.size() <= 240))
        && (!('fullAccess' in data) || data.fullAccess is bool);
    }

    match /test/connection {
      allow read: if false;
      allow write: if false;
    }

    match /accessRequests/{emailId} {
      allow get: if isAuthor() || isOwner(emailId);
      allow list: if isAuthor();

      allow create: if validBaseFields(request.resource.data, emailId) && (
        isAuthor() || (
          isOwner(emailId)
          && request.resource.data.status == 'pending'
          && request.resource.data.uid == request.auth.uid
          && !('authorNote' in request.resource.data)
          && (!('fullAccess' in request.resource.data) || request.resource.data.fullAccess == false)
        )
      );

      allow update: if validBaseFields(request.resource.data, emailId) && (
        isAuthor() || (
          isOwner(emailId)
          && resource.data.status == 'rejected'
          && request.resource.data.status == 'pending'
          && request.resource.data.uid == request.auth.uid
          && !('authorNote' in request.resource.data)
          && (!('fullAccess' in request.resource.data) || request.resource.data.fullAccess == false)
          && request.resource.data.email == resource.data.email
        )
      );

      allow delete: if isAuthor() || (isOwner(emailId) && resource.data.status == 'pending');
    }

    match /{document=**} {
      allow read, write: if false;
    }
  }
}`;
}

const STATUS_LABEL: Record<AccessStatus, string> = {
  pending: 'Menunggu',
  approved: 'Disetujui',
  rejected: 'Ditolak',
};

const STATUS_COLOR: Record<AccessStatus, string> = {
  pending: 'text-[var(--status-pending)]',
  approved: 'text-[var(--status-approved)]',
  rejected: 'text-[var(--status-rejected)]',
};

const DOT_COLOR: Record<AccessStatus, string> = {
  pending: 'bg-[var(--status-pending)]',
  approved: 'bg-[var(--status-approved)]',
  rejected: 'bg-[var(--status-rejected)]',
};

export function AdminPanel({
  requests,
  errorMessage,
  onApprove,
  onReject,
  onRevoke,
  onToggleFullAccess,
  onDelete,
  onAddPreApproved,
  onRetry,
  onBackToNovel,
}: AdminPanelProps) {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [query, setQuery] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newFullAccess, setNewFullAccess] = useState(false);
  const [addError, setAddError] = useState('');

  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);
  const [copiedRules, setCopiedRules] = useState(false);

  const isPermissionError = Boolean(errorMessage && errorMessage.includes('Akses Firestore ditolak'));

  const handleCopyRules = async () => {
    try {
      await navigator.clipboard.writeText(buildFirestoreRules());
      setCopiedRules(true);
      window.setTimeout(() => setCopiedRules(false), 3000);
    } catch {
      setCopiedRules(false);
    }
  };

  const counts = useMemo(() => {
    const pending = requests.filter((r) => r.status === 'pending').length;
    const approved = requests.filter((r) => r.status === 'approved').length;
    const full = requests.filter((r) => r.status === 'approved' && r.fullAccess === true).length;
    const rejected = requests.filter((r) => r.status === 'rejected').length;
    return { pending, approved, full, rejected, total: requests.length };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...requests]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .filter((r) => {
        if (filter === 'all') return true;
        if (filter === 'full') return r.status === 'approved' && r.fullAccess === true;
        return r.status === filter;
      })
      .filter((r) => {
        if (!q) return true;
        return (
          r.email.toLowerCase().includes(q) ||
          r.name.toLowerCase().includes(q) ||
          r.message.toLowerCase().includes(q)
        );
      });
  }, [requests, filter, query]);

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeEmail(newEmail);
    if (!cleaned || !isValidEmail(cleaned)) {
      setAddError('Masukkan alamat email Google yang valid.');
      return;
    }
    if (cleaned === AUTHOR_EMAIL) {
      setAddError('Akun penulis sudah memiliki akses penuh.');
      return;
    }
    setAddError('');
    onAddPreApproved(cleaned, newName.slice(0, MAX_NAME_LENGTH), newFullAccess);
    setNewEmail('');
    setNewName('');
    setNewFullAccess(false);
  };

  const tabs: { key: FilterTab; label: string; count: number }[] = [
    { key: 'all', label: 'Semua', count: counts.total },
    { key: 'pending', label: 'Menunggu', count: counts.pending },
    { key: 'approved', label: 'Disetujui', count: counts.approved },
    { key: 'full', label: 'Akses penuh', count: counts.full },
    { key: 'rejected', label: 'Ditolak', count: counts.rejected },
  ];

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-8 sm:py-12">
      <div className="mb-8 flex flex-col gap-4 border-b border-[var(--line)] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <button
            type="button"
            onClick={onBackToNovel}
            className="font-sans-ui mb-4 inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--accent)] underline-offset-4 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Kembali ke halaman novel
          </button>
          <div className="flex items-center gap-2 font-sans-ui text-xs font-medium text-[var(--muted)]">
            <ShieldCheck className="h-4 w-4 text-[var(--gold)]" aria-hidden="true" />
            <span>Panel Penulis · {AUTHOR_NAME}</span>
          </div>
          <h1 className="font-serif-editorial mt-1.5 text-3xl font-semibold italic text-[var(--ink)] sm:text-4xl [text-wrap:balance]">
            Kelola izin membaca novel
          </h1>
        </div>

        <dl className="grid grid-cols-3 gap-x-5 gap-y-3 border-t border-[var(--line)] pt-4 font-sans-ui sm:grid-cols-5 sm:border-t-0 sm:pt-0">
          <div>
            <dt className="text-[11px] text-[var(--muted)]">Menunggu</dt>
            <dd className="mt-0.5 text-2xl font-semibold text-[var(--status-pending)] tabular-nums">
              {counts.pending}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-[var(--muted)]">Disetujui</dt>
            <dd className="mt-0.5 text-2xl font-semibold text-[var(--status-approved)] tabular-nums">
              {counts.approved}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-[var(--muted)]">Akses Penuh</dt>
            <dd className="mt-0.5 text-2xl font-semibold text-[var(--gold)] tabular-nums">
              {counts.full}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-[var(--muted)]">Ditolak</dt>
            <dd className="mt-0.5 text-2xl font-semibold text-[var(--status-rejected)] tabular-nums">
              {counts.rejected}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-[var(--muted)]">Total</dt>
            <dd className="mt-0.5 text-2xl font-semibold text-[var(--ink)] tabular-nums">
              {counts.total}
            </dd>
          </div>
        </dl>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mb-6 flex flex-col gap-3 rounded-xl border border-[var(--status-rejected)]/30 bg-[var(--status-rejected)]/10 p-4 font-sans-ui text-xs leading-relaxed text-[var(--status-rejected)]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="flex flex-col gap-1">
              <span>{errorMessage}</span>
              {isPermissionError && (
                <span className="text-[var(--ink)]">
                  Buka Firebase Console → proyek <strong>pembaca</strong> →{' '}
                  <strong>Firestore Database → Rules</strong>, ganti isinya dengan aturan terbaru
                  (mendukung fitur <strong>Akses penuh</strong>), lalu klik{' '}
                  <strong>Publish</strong>.
                </span>
              )}
            </div>
          </div>
          {isPermissionError && (
            <div className="flex flex-wrap items-center gap-2 pl-6">
              <button
                type="button"
                onClick={() => void handleCopyRules()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1c1747] px-3.5 py-1.5 text-xs font-medium text-[#fff3d6] transition-colors duration-200 hover:bg-[#2c2564] dark:bg-[#f6c67a] dark:text-[#1b1634]"
              >
                {copiedRules ? (
                  <>
                    <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Aturan tersalin
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Salin aturan Firestore
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors duration-200 hover:bg-[var(--surface)]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Muat ulang
              </button>
            </div>
          )}
        </div>
      )}

      {/* Add pre-approved email */}
      <section className="mb-10 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <UserPlus className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          <h2 className="font-serif-editorial text-xl font-semibold italic text-[var(--ink)]">
            Tambah pembaca diizinkan
          </h2>
        </div>
        <form
          onSubmit={handleAddSubmit}
          noValidate
          className="grid grid-cols-1 gap-3 sm:grid-cols-[1.2fr_0.9fr_auto_auto]"
        >
          <input
            type="email"
            value={newEmail}
            onChange={(e) => {
              setNewEmail(e.target.value);
              if (addError) setAddError('');
            }}
            placeholder="Email Google pembaca (contoh: teman@gmail.com)"
            aria-label="Email Google pembaca"
            className="font-sans-ui rounded-lg border border-[var(--line)] bg-[var(--surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]/70 focus:border-[var(--gold)] focus:outline-none"
          />
          <input
            type="text"
            maxLength={MAX_NAME_LENGTH}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nama pembaca (opsional)"
            aria-label="Nama pembaca"
            className="font-sans-ui rounded-lg border border-[var(--line)] bg-[var(--surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]/70 focus:border-[var(--gold)] focus:outline-none"
          />
          <select
            value={newFullAccess ? 'full' : 'preview'}
            onChange={(e) => setNewFullAccess(e.target.value === 'full')}
            aria-label="Tingkat akses membaca"
            className="font-sans-ui cursor-pointer rounded-lg border border-[var(--line)] bg-[var(--surface-elevated)] px-3 py-2.5 text-xs font-medium text-[var(--ink)] focus:border-[var(--gold)] focus:outline-none"
          >
            <option value="preview">Pratinjau (hlm. 3–91)</option>
            <option value="full">Akses penuh (hlm. 3–231)</option>
          </select>
          <button
            type="submit"
            className="font-sans-ui inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#1c1747] px-5 py-2.5 text-xs font-medium whitespace-nowrap text-[#fff3d6] transition-colors duration-200 hover:bg-[#2c2564] dark:bg-[#f6c67a] dark:text-[#1b1634] dark:hover:bg-[#ffd58f]"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Izinkan langsung
          </button>
        </form>
        {addError && (
          <p role="alert" className="font-sans-ui mt-2 text-xs text-[var(--status-rejected)]">
            {addError}
          </p>
        )}
      </section>

      {/* Filter & search */}
      <div className="mb-5 flex flex-col gap-4 border-b border-[var(--line)] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Filter status permohonan" className="flex flex-wrap gap-5">
          {tabs.map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.key)}
                className={`font-sans-ui relative cursor-pointer pb-1 text-xs font-medium transition-colors duration-150 ${
                  active
                    ? 'text-[var(--accent)] after:absolute after:right-0 after:-bottom-[17px] after:left-0 after:h-0.5 after:bg-[var(--accent)]'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {tab.label} <span className="tabular-nums opacity-75">({tab.count})</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama atau email…"
            aria-label="Cari pembaca"
            className="font-sans-ui w-full rounded-lg border border-[var(--line)] bg-[var(--surface-elevated)] py-2 pr-3 pl-9 text-xs text-[var(--ink)] placeholder:text-[var(--muted)]/70 focus:border-[var(--gold)] focus:outline-none"
          />
        </div>
      </div>

      {/* Request list */}
      {filteredRequests.length === 0 ? (
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)]/60 px-6 py-12 text-center">
          <p className="font-serif-editorial text-xl italic text-[var(--ink)]">
            {requests.length === 0
              ? 'Belum ada permohonan izin masuk.'
              : 'Tidak ada data yang cocok dengan filter ini.'}
          </p>
          <p className="font-sans-ui mt-1.5 text-xs text-[var(--muted)]">
            {requests.length === 0
              ? 'Saat pembaca masuk dengan Google dan mengajukan izin, permohonannya akan muncul secara langsung di sini.'
              : 'Ubah kata kunci pencarian atau pilih tab status lain.'}
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
          {filteredRequests.map((req) => (
            <li key={req.id} className="flex flex-col gap-3 py-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-sans-ui">
                    <h3 className="font-serif-editorial text-xl font-semibold text-[var(--ink)]">
                      {req.name}
                    </h3>
                    <span className="text-[var(--muted)]">·</span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-medium ${STATUS_COLOR[req.status]}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${DOT_COLOR[req.status]}`}
                        aria-hidden="true"
                      />
                      {STATUS_LABEL[req.status]}
                    </span>
                    {req.status === 'approved' && (
                      <>
                        <span className="text-[var(--muted)]">·</span>
                        {req.fullAccess ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--gold)]">
                            <Unlock className="h-3 w-3" aria-hidden="true" />
                            Akses penuh (hlm. 3–231)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-[var(--muted)]">
                            <Lock className="h-3 w-3" aria-hidden="true" />
                            Pratinjau (hlm. 3–91)
                          </span>
                        )}
                      </>
                    )}
                  </div>
                  <p className="font-sans-ui mt-0.5 text-xs text-[var(--muted)] break-all">
                    {req.email} <span className="mx-1.5">·</span>{' '}
                    <span className="tabular-nums">{formatIndonesianDate(req.updatedAt)}</span>
                  </p>
                  {req.message && (
                    <p className="font-serif-editorial mt-2 text-base italic text-[var(--ink)]/90">
                      “{req.message}”
                    </p>
                  )}
                  {req.authorNote && (
                    <p className="font-sans-ui mt-1 text-xs text-[var(--muted)]">
                      Catatan penulis: <span className="italic">{req.authorNote}</span>
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 font-sans-ui">
                  {req.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => {
                        setRejectingId(null);
                        onApprove(req.id);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1c1747] px-3.5 py-1.5 text-xs font-medium text-[#fff3d6] transition-colors duration-200 hover:bg-[#2c2564] dark:bg-[#7dd3a8] dark:text-[#110e24] dark:hover:bg-[#9be0bd]"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Izinkan
                    </button>
                  )}

                  {req.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => {
                        setRejectingId(rejectingId === req.id ? null : req.id);
                        setRejectNote(req.authorNote ?? '');
                        setConfirmDeleteId(null);
                        setConfirmRevokeId(null);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--line)] px-3.5 py-1.5 text-xs font-medium text-[var(--status-rejected)] transition-colors duration-200 hover:bg-[var(--surface)]"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Tolak
                    </button>
                  )}

                  {req.status === 'approved' && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmRevokeId(null);
                          setConfirmDeleteId(null);
                          setRejectingId(null);
                          onToggleFullAccess(req.id, !req.fullAccess);
                        }}
                        className={
                          req.fullAccess
                            ? 'inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--line)] px-3.5 py-1.5 text-xs font-medium text-[var(--muted)] transition-colors duration-200 hover:bg-[var(--surface)] hover:text-[var(--ink)]'
                            : 'inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1c1747] px-3.5 py-1.5 text-xs font-medium text-[#fff3d6] transition-colors duration-200 hover:bg-[#2c2564] dark:bg-[#f6c67a] dark:text-[#1b1634] dark:hover:bg-[#ffd58f]'
                        }
                      >
                        {req.fullAccess ? (
                          <>
                            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                            Kunci ke pratinjau
                          </>
                        ) : (
                          <>
                            <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                            Buka akses penuh
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setConfirmRevokeId(confirmRevokeId === req.id ? null : req.id);
                          setConfirmDeleteId(null);
                          setRejectingId(null);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--line)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors duration-200 hover:bg-[var(--surface)]"
                      >
                        Cabut izin
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeleteId(confirmDeleteId === req.id ? null : req.id);
                      setConfirmRevokeId(null);
                      setRejectingId(null);
                    }}
                    aria-label={`Hapus data ${req.name}`}
                    className="inline-flex cursor-pointer items-center rounded-full p-2 text-[var(--muted)] transition-colors duration-200 hover:bg-[var(--surface)] hover:text-[var(--status-rejected)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {rejectingId === req.id && (
                <div className="flex flex-col gap-2 rounded-lg bg-[var(--surface)] p-3.5 font-sans-ui text-xs sm:flex-row sm:items-center">
                  <input
                    type="text"
                    maxLength={MAX_NOTE_LENGTH}
                    value={rejectNote}
                    onChange={(e) => setRejectNote(e.target.value)}
                    placeholder="Alasan penolakan (opsional)…"
                    className="flex-1 rounded-md border border-[var(--line)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs text-[var(--ink)] focus:border-[var(--gold)] focus:outline-none"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onReject(req.id, rejectNote.slice(0, MAX_NOTE_LENGTH));
                        setRejectingId(null);
                        setRejectNote('');
                      }}
                      className="cursor-pointer rounded-full bg-[var(--status-rejected)] px-3.5 py-1.5 font-medium text-white"
                    >
                      Konfirmasi tolak
                    </button>
                    <button
                      type="button"
                      onClick={() => setRejectingId(null)}
                      className="cursor-pointer px-2 text-[var(--muted)] hover:underline"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              )}

              {confirmRevokeId === req.id && (
                <div className="flex flex-wrap items-center gap-3 rounded-lg bg-[var(--surface)] p-3 font-sans-ui text-xs">
                  <span className="text-[var(--ink)]">
                    Cabut izin membaca untuk <strong>{req.email}</strong>?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onRevoke(req.id);
                      setConfirmRevokeId(null);
                    }}
                    className="cursor-pointer font-medium text-[var(--status-rejected)] hover:underline"
                  >
                    Ya, cabut
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmRevokeId(null)}
                    className="cursor-pointer text-[var(--muted)] hover:underline"
                  >
                    Batal
                  </button>
                </div>
              )}

              {confirmDeleteId === req.id && (
                <div className="flex flex-wrap items-center gap-3 rounded-lg bg-[var(--surface)] p-3 font-sans-ui text-xs">
                  <span className="text-[var(--ink)]">
                    Hapus catatan permohonan <strong>{req.email}</strong> dari daftar?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(req.id);
                      setConfirmDeleteId(null);
                    }}
                    className="cursor-pointer font-medium text-[var(--status-rejected)] hover:underline"
                  >
                    Ya, hapus
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="cursor-pointer text-[var(--muted)] hover:underline"
                  >
                    Batal
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <p className="font-sans-ui mt-6 text-[11px] leading-relaxed text-[var(--muted)]">
        Data tersinkronisasi secara langsung dengan Cloud Firestore pada proyek Firebase{' '}
        <span className="text-[var(--ink)]">pembaca</span>.
      </p>
    </main>
  );
}
