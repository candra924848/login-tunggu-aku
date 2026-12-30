import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Lock,
  Moon,
  Sun,
} from 'lucide-react';
import {
  BOOK_PRICE,
  CHAPTERS,
  NOVEL_TITLE,
  PREVIEW_MAX_PAGE,
  PREVIEW_MIN_PAGE,
  TOTAL_BOOK_PAGES,
} from '../data/novelData';
import { PREVIEW_PAGES } from '../data/novelPreviewPages';
import type { PreviewPage, ThemeMode } from '../types';
import { PurchasePrompt } from './PurchasePrompt';

interface NovelReaderProps {
  initialPage: number;
  readerKey: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onBackToOverview: () => void;
  onPageChange?: (page: number) => void;
}

const FONT_SIZES = [
  { label: 'Kecil', className: 'text-[1.08rem] leading-[1.78]' },
  { label: 'Standar', className: 'text-[1.22rem] leading-[1.82]' },
  { label: 'Besar', className: 'text-[1.36rem] leading-[1.84]' },
  { label: 'Ekstra', className: 'text-[1.52rem] leading-[1.85]' },
];

export function getSavedReaderPage(readerKey: string): number {
  try {
    const raw = window.localStorage.getItem(`tadps_reader_page_${readerKey}`);
    const parsed = raw ? Number(raw) : NaN;
    if (Number.isInteger(parsed) && parsed >= PREVIEW_MIN_PAGE && parsed <= PREVIEW_MAX_PAGE) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return PREVIEW_MIN_PAGE;
}

export function NovelReader({
  initialPage,
  readerKey,
  theme,
  onToggleTheme,
  onBackToOverview,
  onPageChange,
}: NovelReaderProps) {
  const clampedInitial = Math.min(
    PREVIEW_MAX_PAGE,
    Math.max(PREVIEW_MIN_PAGE, initialPage)
  );

  const [currentPage, setCurrentPage] = useState<number>(clampedInitial);
  const [showEndPrompt, setShowEndPrompt] = useState<boolean>(false);
  const [lockedModalTitle, setLockedModalTitle] = useState<string | null>(null);
  const [tocOpen, setTocOpen] = useState(false);
  const [fontIdx, setFontIdx] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem('tadps_reader_font_idx'));
      if (Number.isInteger(saved) && saved >= 0 && saved < FONT_SIZES.length) return saved;
    } catch {
      // ignore
    }
    return 1;
  });
  const [pageInput, setPageInput] = useState<string>(String(clampedInitial));
  const tocRef = useRef<HTMLDivElement>(null);

  const pageMap = useMemo(() => {
    const map = new Map<number, PreviewPage>();
    for (const p of PREVIEW_PAGES) {
      map.set(p.page, p);
    }
    return map;
  }, []);

  const pageData = pageMap.get(currentPage) ?? PREVIEW_PAGES[0];

  const goToPage = useCallback(
    (target: number) => {
      if (target > PREVIEW_MAX_PAGE) {
        setShowEndPrompt(true);
        setTocOpen(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const next = Math.max(PREVIEW_MIN_PAGE, Math.min(PREVIEW_MAX_PAGE, target));
      setShowEndPrompt(false);
      setCurrentPage(next);
      setPageInput(String(next));
      setTocOpen(false);
      onPageChange?.(next);
      try {
        window.localStorage.setItem(`tadps_reader_page_${readerKey}`, String(next));
      } catch {
        // ignore storage errors
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [onPageChange, readerKey]
  );

  useEffect(() => {
    setPageInput(String(currentPage));
  }, [currentPage]);

  useEffect(() => {
    try {
      window.localStorage.setItem('tadps_reader_font_idx', String(fontIdx));
    } catch {
      // ignore
    }
  }, [fontIdx]);

  // Close TOC dropdown on outside click
  useEffect(() => {
    if (!tocOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (tocRef.current && !tocRef.current.contains(e.target as Node)) {
        setTocOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [tocOpen]);

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.key === 'Escape') {
        if (lockedModalTitle) setLockedModalTitle(null);
        else if (tocOpen) setTocOpen(false);
        return;
      }
      if (lockedModalTitle) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (!showEndPrompt) goToPage(currentPage + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (showEndPrompt) {
          setShowEndPrompt(false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (currentPage > PREVIEW_MIN_PAGE) {
          goToPage(currentPage - 1);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [currentPage, goToPage, lockedModalTitle, showEndPrompt, tocOpen]);

  const progressPct = showEndPrompt
    ? 100
    : Math.max(
        2,
        Math.round(
          ((currentPage - PREVIEW_MIN_PAGE) / (PREVIEW_MAX_PAGE - PREVIEW_MIN_PAGE)) * 100
        )
      );

  const handlePageInputSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(pageInput);
    if (!Number.isFinite(num)) {
      setPageInput(String(currentPage));
      return;
    }
    goToPage(Math.round(num));
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex flex-col">
      {/* Minimal sticky reader toolbar */}
      <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--surface)]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-[var(--nav-h)] max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={onBackToOverview}
            className="font-sans-ui inline-flex shrink-0 cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Info Novel</span>
          </button>

          {/* Chapter dropdown */}
          <div ref={tocRef} className="relative min-w-0 flex-1 max-w-[320px]">
            <button
              type="button"
              onClick={() => setTocOpen((o) => !o)}
              aria-expanded={tocOpen}
              aria-haspopup="listbox"
              className="font-sans-ui mx-auto flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--bg)] px-3.5 py-1.5 text-xs text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
            >
              <span className="truncate font-medium">
                {showEndPrompt
                  ? 'Akhir pratinjau (Hlm. 91)'
                  : pageData.chapterLabel === pageData.chapterTitle
                    ? pageData.chapterTitle
                    : `${pageData.chapterLabel} — ${pageData.chapterTitle}`}
              </span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" aria-hidden="true" />
            </button>

            {tocOpen && (
              <div
                role="listbox"
                aria-label="Pilih bab novel"
                className="absolute left-1/2 top-[calc(100%+8px)] z-40 max-h-[65vh] w-[min(92vw,340px)] -translate-x-1/2 overflow-y-auto rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-2 shadow-[0_18px_48px_rgba(28,23,71,0.18)] dark:shadow-[0_18px_48px_rgba(0,0,0,0.5)]"
              >
                <p className="font-sans-ui px-3 pt-2 pb-1.5 text-[11px] font-medium tracking-[0.04em] text-[var(--muted)]">
                  Daftar isi · Pratinjau s.d. hlm. {PREVIEW_MAX_PAGE}
                </p>
                <ul className="space-y-0.5">
                  {CHAPTERS.map((ch) => {
                    const isCurrent =
                      !showEndPrompt && !ch.locked && ch.chapterId === pageData.chapterId;
                    return (
                      <li key={`${ch.number}-${ch.title}`}>
                        <button
                          type="button"
                          onClick={() => {
                            if (ch.locked) {
                              setTocOpen(false);
                              setLockedModalTitle(
                                ch.number === '•' || ch.number === '—'
                                  ? ch.title
                                  : `Bab ${ch.number} — ${ch.title}`
                              );
                            } else {
                              goToPage(ch.startPage);
                            }
                          }}
                          className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                            isCurrent
                              ? 'bg-[var(--accent)]/12 font-medium text-[var(--accent)]'
                              : ch.locked
                                ? 'text-[var(--muted)] hover:bg-[var(--bg)]'
                                : 'text-[var(--ink)] hover:bg-[var(--bg)]'
                          }`}
                        >
                          <span className="truncate font-serif-editorial text-[0.98rem]">
                            {ch.number === '—' ? (
                              ch.title
                            ) : (
                              <>
                                <span className="font-sans-ui mr-1.5 text-[11px] text-[var(--muted)] tabular-nums">
                                  {ch.number}.
                                </span>
                                {ch.title}
                              </>
                            )}
                          </span>
                          <span className="font-sans-ui inline-flex shrink-0 items-center gap-1 text-[11px] text-[var(--muted)] tabular-nums">
                            {ch.locked && <Lock className="h-3 w-3" aria-hidden="true" />}
                            {ch.startPage}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

          {/* Font size & theme controls */}
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFontIdx((i) => Math.max(0, i - 1))}
              disabled={fontIdx === 0}
              aria-label="Perkecil huruf"
              className="font-serif-editorial inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              A−
            </button>
            <button
              type="button"
              onClick={() => setFontIdx((i) => Math.min(FONT_SIZES.length - 1, i + 1))}
              disabled={fontIdx === FONT_SIZES.length - 1}
              aria-label="Perbesar huruf"
              className="font-serif-editorial inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              A+
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
            >
              {theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Thin reading progress bar */}
        <div className="h-[2px] w-full bg-[var(--line)]/60">
          <div
            className="h-full bg-[var(--accent)] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {/* Main reading canvas */}
      <main className="flex-1">
        {showEndPrompt ? (
          <PurchasePrompt
            mode="page"
            onBackToPage91={() => {
              setShowEndPrompt(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onBackToOverview={onBackToOverview}
          />
        ) : (
          <article className="mx-auto max-w-[700px] px-5 pt-8 pb-12 sm:px-8 sm:pt-11">
            {/* Editorial paper surface */}
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-6 py-9 shadow-[0_14px_45px_rgba(28,23,71,0.06)] dark:shadow-[0_14px_45px_rgba(0,0,0,0.28)] sm:px-12 sm:py-12 min-h-[580px] flex flex-col justify-between select-none">
              <div>
                {/* Running header matching book style */}
                <div className="mb-8 text-center">
                  <p className="font-serif-editorial text-xs italic text-[var(--muted)]">
                    {NOVEL_TITLE}
                  </p>
                </div>

                {/* Chapter opener heading */}
                {pageData.isChapterStart && (
                  <header className="mb-10 pt-2 text-center">
                    {pageData.chapterLabel !== pageData.chapterTitle && (
                      <p className="font-sans-ui mb-2 text-[11px] font-medium tracking-[0.2em] uppercase text-[var(--accent)]">
                        {pageData.chapterLabel}
                      </p>
                    )}
                    <h1 className="font-serif-editorial text-[clamp(2rem,4.5vw,2.6rem)] leading-[1.15] font-semibold italic text-[var(--ink)] [text-wrap:balance]">
                      {pageData.chapterTitle}
                    </h1>
                    <div
                      aria-hidden="true"
                      className="mx-auto mt-5 flex w-36 items-center justify-center gap-3 text-[var(--accent)]/65"
                    >
                      <span className="h-px flex-1 bg-current" />
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      <span className="h-px flex-1 bg-current" />
                    </div>
                  </header>
                )}

                {/* Page blocks */}
                <div
                  className={`font-serif-editorial ${FONT_SIZES[fontIdx].className} space-y-2.5 text-[var(--ink)]`}
                >
                  {pageData.blocks.map((block, bIdx) => {
                    if (block.type === 'subheading') {
                      return (
                        <h2
                          key={bIdx}
                          className="pt-6 pb-2 text-center font-serif-editorial text-[1.28em] font-semibold italic text-[var(--accent)]"
                        >
                          {block.text}
                        </h2>
                      );
                    }

                    const isFirstAfterOpener =
                      pageData.isChapterStart &&
                      bIdx === 0 &&
                      !block.continued;

                    const isFirstAfterSubheading =
                      bIdx > 0 && pageData.blocks[bIdx - 1].type === 'subheading';

                    const shouldIndent =
                      !block.continued && !isFirstAfterOpener && !isFirstAfterSubheading;

                    return (
                      <p
                        key={bIdx}
                        className={`${shouldIndent ? 'indent-7 sm:indent-8' : ''} ${
                          isFirstAfterOpener ? 'prolog-drop' : ''
                        } text-pretty`}
                      >
                        {block.runs.map((run, rIdx) =>
                          run.italic ? (
                            <em key={rIdx}>{run.text}</em>
                          ) : (
                            <span key={rIdx}>{run.text}</span>
                          )
                        )}
                      </p>
                    );
                  })}
                </div>

                {/* Gentle cliffhanger divider on page 91 */}
                {currentPage === PREVIEW_MAX_PAGE && (
                  <div className="mt-10 border-t border-[var(--line)] pt-7 text-center">
                    <p className="font-sans-ui inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)]">
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      Batas akhir pratinjau (halaman {PREVIEW_MAX_PAGE} dari {TOTAL_BOOK_PAGES})
                    </p>
                    <p className="font-serif-editorial mx-auto mt-2 max-w-md text-base italic text-[var(--muted)]">
                      Bab 5 — Lena dan bab-bab selanjutnya tersedia pada novel lengkap seharga{' '}
                      <span className="not-italic font-sans-ui text-sm font-medium text-[var(--ink)] tabular-nums">
                        {BOOK_PRICE}
                      </span>
                      .
                    </p>
                    <button
                      type="button"
                      onClick={() => goToPage(PREVIEW_MAX_PAGE + 1)}
                      className="font-sans-ui mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#1c1747] px-6 py-2.5 text-xs font-medium text-[#fff3d6] transition-colors hover:bg-[#2a2263] dark:bg-[#fff3d6] dark:text-[#1c1747] dark:hover:bg-white"
                    >
                      Lanjut baca — Beli novel lengkap
                    </button>
                  </div>
                )}
              </div>

              {/* Printed page footer */}
              <footer className="mt-10 text-center">
                <span className="font-serif-editorial text-sm text-[var(--muted)] tabular-nums">
                  {currentPage}
                </span>
              </footer>
            </div>

            {/* Bottom pagination & scrubber */}
            <nav
              aria-label="Navigasi halaman novel"
              className="mt-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage <= PREVIEW_MIN_PAGE}
                  className="font-sans-ui inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Sebelumnya</span>
                </button>

                <form
                  onSubmit={handlePageInputSubmit}
                  className="font-sans-ui flex items-center gap-2 text-xs text-[var(--muted)]"
                >
                  <label htmlFor="reader-page-input" className="hidden sm:inline">
                    Halaman
                  </label>
                  <input
                    id="reader-page-input"
                    type="number"
                    min={PREVIEW_MIN_PAGE}
                    max={TOTAL_BOOK_PAGES}
                    value={pageInput}
                    onChange={(e) => setPageInput(e.target.value)}
                    onBlur={handlePageInputSubmit}
                    aria-label="Lompat ke halaman"
                    className="w-14 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2 py-1.5 text-center text-xs font-medium text-[var(--ink)] tabular-nums focus:border-[var(--accent)] focus:outline-none"
                  />
                  <span className="tabular-nums whitespace-nowrap">
                    / {PREVIEW_MAX_PAGE}
                  </span>
                </form>

                <button
                  type="button"
                  onClick={() => goToPage(currentPage + 1)}
                  className={`font-sans-ui inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                    currentPage === PREVIEW_MAX_PAGE
                      ? 'bg-[#1c1747] text-[#fff3d6] hover:bg-[#2a2263] dark:bg-[#fff3d6] dark:text-[#1c1747] dark:hover:bg-white'
                      : 'border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
                  }`}
                >
                  <span>
                    {currentPage === PREVIEW_MAX_PAGE ? 'Beli lengkap' : 'Berikutnya'}
                  </span>
                  {currentPage === PREVIEW_MAX_PAGE ? (
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              {/* Clean page scrubber */}
              <div className="flex items-center gap-3 px-1">
                <span className="font-sans-ui text-[11px] text-[var(--muted)] tabular-nums">
                  {PREVIEW_MIN_PAGE}
                </span>
                <input
                  type="range"
                  min={PREVIEW_MIN_PAGE}
                  max={PREVIEW_MAX_PAGE}
                  value={currentPage}
                  onChange={(e) => goToPage(Number(e.target.value))}
                  aria-label="Geser halaman pratinjau"
                  className="h-1 flex-1 cursor-pointer appearance-none rounded-full bg-[var(--line)] accent-[var(--accent)]"
                />
                <span className="font-sans-ui text-[11px] text-[var(--muted)] tabular-nums">
                  {PREVIEW_MAX_PAGE}
                </span>
              </div>

              <p className="font-sans-ui text-center text-[11px] text-[var(--muted)]">
                Mode pratinjau (halaman {PREVIEW_MIN_PAGE}–{PREVIEW_MAX_PAGE} dari{' '}
                {TOTAL_BOOK_PAGES}). Gunakan tombol panah kiri/kanan untuk berpindah halaman.
              </p>
            </nav>
          </article>
        )}
      </main>

      {lockedModalTitle && (
        <PurchasePrompt
          mode="modal"
          lockedChapterTitle={lockedModalTitle}
          onClose={() => setLockedModalTitle(null)}
        />
      )}
    </div>
  );
}
