import { useState } from 'react';
import { ArrowLeft, Check, Copy, ExternalLink, Lock, X } from 'lucide-react';
import {
  AUTHOR_INSTAGRAM,
  AUTHOR_INSTAGRAM_URL,
  AUTHOR_NAME,
  AUTHOR_PEN_NAME,
  BOOK_PRICE_ONLINE,
  BOOK_PRICE_PRINT,
  COVER_FRONT_SRC,
  NOVEL_TITLE,
  PREVIEW_MAX_PAGE,
  TOTAL_BOOK_PAGES,
} from '../data/novelData';

interface PurchasePromptProps {
  mode: 'page' | 'modal';
  lockedChapterTitle?: string;
  onClose?: () => void;
  onBackToPage91?: () => void;
  onBackToOverview?: () => void;
}

export function PurchasePrompt({
  mode,
  lockedChapterTitle,
  onClose,
  onBackToPage91,
  onBackToOverview,
}: PurchasePromptProps) {
  const [copied, setCopied] = useState(false);
  const [selectedEdition, setSelectedEdition] = useState<'online' | 'print'>('online');

  const handleCopyInstagram = async () => {
    try {
      await navigator.clipboard.writeText(AUTHOR_INSTAGRAM);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = AUTHOR_INSTAGRAM;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2400);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const cardContent = (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-[0_24px_70px_rgba(28,23,71,0.16)] dark:shadow-[0_24px_70px_rgba(0,0,0,0.5)] ${
        mode === 'modal' ? 'max-w-[600px]' : 'max-w-[660px]'
      }`}
    >
      {mode === 'modal' && onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup jendela pembelian"
          className="absolute top-4 right-4 z-10 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)]/90 text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr]">
        {/* Cover preview side */}
        <div className="hero-dusk flex flex-col items-center justify-center p-6 sm:p-7">
          <img
            src={COVER_FRONT_SRC}
            alt={`Sampul ${NOVEL_TITLE}`}
            className="w-32 rounded-lg shadow-[0_14px_32px_rgba(0,0,0,0.42)] sm:w-full"
          />
        </div>

        {/* Copy & purchase CTA side */}
        <div className="flex flex-col justify-between p-6 sm:p-8">
          <div>
            <p className="font-sans-ui inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.04em] text-[var(--accent)]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              {lockedChapterTitle ? 'Bagian terkunci' : 'Akhir pratinjau'}
            </p>

            <h2 className="font-serif-editorial mt-2 text-[clamp(1.65rem,3.6vw,2.15rem)] leading-[1.15] font-semibold italic text-[var(--ink)] [text-wrap:balance]">
              Lanjutkan kisah sampai halaman terakhir
            </h2>

            <p className="font-sans-ui mt-3 text-[13.5px] leading-[1.68] text-[var(--muted)]">
              {lockedChapterTitle ? (
                <>
                  <strong className="font-medium text-[var(--ink)]">{lockedChapterTitle}</strong>{' '}
                  berada di luar batas pratinjau. Pratinjau gratis hanya tersedia sampai{' '}
                  <strong className="font-medium text-[var(--ink)]">
                    halaman {PREVIEW_MAX_PAGE}
                  </strong>{' '}
                  (akhir Bab 4).
                </>
              ) : (
                <>
                  Kamu telah mencapai batas pratinjau di{' '}
                  <strong className="font-medium text-[var(--ink)]">
                    halaman {PREVIEW_MAX_PAGE}
                  </strong>{' '}
                  (akhir Bab 4). Untuk membaca kelanjutannya dari{' '}
                  <strong className="font-medium text-[var(--ink)]">Bab 5 — Lena</strong> sampai
                  halaman {TOTAL_BOOK_PAGES}, silakan beli edisi lengkapnya.
                </>
              )}
            </p>

            {/* Edition options */}
            <div
              role="radiogroup"
              aria-label="Pilih versi novel"
              className="mt-5 space-y-2 border-y border-[var(--line)] py-3.5"
            >
              <p className="font-sans-ui text-[11px] font-medium tracking-[0.03em] text-[var(--muted)]">
                Edisi lengkap (hlm. 1–{TOTAL_BOOK_PAGES}) · {AUTHOR_PEN_NAME} ({AUTHOR_NAME})
              </p>

              <button
                type="button"
                role="radio"
                aria-checked={selectedEdition === 'online'}
                onClick={() => setSelectedEdition('online')}
                className={`flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                  selectedEdition === 'online'
                    ? 'border-[var(--accent)] bg-[var(--accent)]/8'
                    : 'border-[var(--line)] hover:border-[var(--accent)]/50'
                }`}
              >
                <div className="min-w-0">
                  <p className="font-sans-ui text-sm font-medium text-[var(--ink)]">
                    Versi Online
                  </p>
                  <p className="font-sans-ui text-xs text-[var(--muted)]">
                    Akses baca digital penuh di situs ini
                  </p>
                </div>
                <p className="font-sans-ui shrink-0 text-base font-semibold text-[var(--ink)] tabular-nums whitespace-nowrap">
                  {BOOK_PRICE_ONLINE}
                </p>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={selectedEdition === 'print'}
                onClick={() => setSelectedEdition('print')}
                className={`flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                  selectedEdition === 'print'
                    ? 'border-[var(--accent)] bg-[var(--accent)]/8'
                    : 'border-[var(--line)] hover:border-[var(--accent)]/50'
                }`}
              >
                <div className="min-w-0">
                  <p className="font-sans-ui text-sm font-medium text-[var(--ink)]">
                    Versi Cetak
                  </p>
                  <p className="font-sans-ui text-xs text-[var(--muted)]">
                    Buku fisik lengkap
                  </p>
                </div>
                <p className="font-sans-ui shrink-0 text-base font-semibold text-[var(--ink)] tabular-nums whitespace-nowrap">
                  {BOOK_PRICE_PRINT}
                </p>
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-6 space-y-2.5">
            <a
              href={AUTHOR_INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-sans-ui inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1c1747] px-5 py-3 text-sm font-medium text-[#fff3d6] transition-colors duration-200 hover:bg-[#2a2263] dark:bg-[#fff3d6] dark:text-[#1c1747] dark:hover:bg-white"
            >
              <span>
                Pesan {selectedEdition === 'online' ? 'versi online' : 'versi cetak'} lewat Instagram{' '}
                {AUTHOR_INSTAGRAM}
              </span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => void handleCopyInstagram()}
              className="font-sans-ui inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[var(--line)] px-4 py-2.5 text-xs font-medium text-[var(--ink)] transition-colors duration-150 hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>{AUTHOR_INSTAGRAM} tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Salin username Instagram</span>
                </>
              )}
            </button>

            {(onBackToPage91 || onBackToOverview) && (
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-2">
                {onBackToPage91 && (
                  <button
                    type="button"
                    onClick={onBackToPage91}
                    className="font-sans-ui inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--muted)] transition-colors hover:text-[var(--accent)]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Kembali ke halaman {PREVIEW_MAX_PAGE}
                  </button>
                )}
                {onBackToOverview && (
                  <button
                    type="button"
                    onClick={onBackToOverview}
                    className="font-sans-ui cursor-pointer text-xs text-[var(--muted)] underline-offset-4 transition-colors hover:text-[var(--ink)] hover:underline"
                  >
                    Info novel
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (mode === 'modal') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Pembelian novel lengkap"
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f0c24]/70 p-4 backdrop-blur-sm"
        onClick={(e) => {
          if (e.target === e.currentTarget && onClose) onClose();
        }}
      >
        {cardContent}
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-var(--nav-h)-80px)] items-center justify-center px-5 py-10">
      {cardContent}
    </div>
  );
}
