import { LogOut, Moon, ShieldCheck, Sun } from 'lucide-react';
import {
  AUTHOR_NAME,
  CHAPTERS,
  CHARACTERS,
  NOVEL_SHORT_TITLE,
  NOVEL_TAGLINE,
  NOVEL_TITLE,
  PROLOG_PARAGRAPHS,
  QUOTES,
  SYNOPSIS_PARAGRAPHS,
} from '../data/novelData';
import type { AuthSession, ThemeMode } from '../types';
import { BookCover3D } from './BookCover3D';

interface NovelViewProps {
  session: AuthSession;
  theme: ThemeMode;
  pendingCount: number;
  onToggleTheme: () => void;
  onOpenAdmin: () => void;
  onLogout: () => void;
}

const NAV_LINKS = [
  { href: '#prolog', label: 'Prolog' },
  { href: '#sinopsis', label: 'Sinopsis' },
  { href: '#tokoh', label: 'Tokoh' },
  { href: '#kutipan', label: 'Kutipan' },
  { href: '#bab', label: 'Daftar bab' },
];

export function NovelView({
  session,
  theme,
  pendingCount,
  onToggleTheme,
  onOpenAdmin,
  onLogout,
}: NovelViewProps) {
  const isAuthor = session.role === 'author';

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <a
        href="#konten"
        className="font-sans-ui fixed top-2 -left-[9999px] z-50 rounded-full bg-[#fff3d6] px-4 py-2 text-xs font-medium text-[#2a1f33] focus:left-3"
      >
        Langsung ke isi utama
      </a>

      {/* Clean 3-zone sticky top bar */}
      <nav
        aria-label="Navigasi utama"
        className="sticky top-0 z-30 h-[var(--nav-h)] bg-[#1c1747]/95 text-[#fff3d6] backdrop-blur-sm border-b border-[#fff3d6]/10"
      >
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <a
            href="#"
            className="font-serif-editorial shrink-0 text-lg font-semibold italic whitespace-nowrap text-[#fff3d6]"
          >
            {NOVEL_SHORT_TITLE}
          </a>

          <div className="font-sans-ui hidden items-center gap-6 text-[13px] md:flex">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="whitespace-nowrap text-[#fff3d6]/85 transition-colors duration-150 hover:text-[#f6c67a]"
              >
                {item.label}
              </a>
            ))}
          </div>

          {isAuthor ? (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="font-sans-ui inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#fff3d6] px-3.5 py-1.5 text-xs font-medium whitespace-nowrap text-[#1c1747] transition-colors duration-200 hover:bg-[#f6c67a]"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Panel Izin
              {pendingCount > 0 && (
                <span className="tabular-nums font-semibold">({pendingCount})</span>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={onLogout}
              className="font-sans-ui inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#fff3d6]/40 px-3.5 py-1.5 text-xs font-normal whitespace-nowrap text-[#fff3d6] transition-colors duration-200 hover:bg-[#fff3d6] hover:text-[#2a1f33]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Keluar
            </button>
          )}
        </div>
      </nav>

      {/* Hero */}
      <header className="hero-dusk overflow-hidden">
        <div className="mx-auto grid max-w-[1080px] grid-cols-1 items-center gap-10 px-6 py-12 sm:py-16 md:grid-cols-[1.25fr_0.75fr] md:gap-12">
          <div>
            <h1 className="font-serif-editorial text-[clamp(2.6rem,7vw,5.1rem)] leading-[1.02] font-semibold italic tracking-[-0.01em] [text-wrap:balance]">
              {NOVEL_TITLE}
            </h1>
            <p className="font-serif-editorial mt-4 max-w-[30ch] text-xl italic text-[#fff3d6]/92 sm:text-2xl">
              {NOVEL_TAGLINE}
            </p>
            <p className="font-sans-ui mt-5 text-sm font-light text-[#fff3d6]/90">
              Sebuah novel oleh <strong className="font-medium text-[#fff3d6]">{AUTHOR_NAME}</strong>
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href="#prolog"
                className="font-sans-ui inline-block rounded-full bg-[#fff3d6] px-5 py-3 text-sm font-medium text-[#2a1f33] transition-colors duration-200 hover:bg-white"
              >
                Baca prolog
              </a>
              <a
                href="#sinopsis"
                className="font-sans-ui inline-block rounded-full border border-[#fff3d6] px-5 py-3 text-sm font-normal text-[#fff3d6] transition-colors duration-200 hover:bg-[#fff3d6] hover:text-[#2a1f33]"
              >
                Lihat sinopsis
              </a>
            </div>

            {/* Quiet utility strip below hero CTAs */}
            <div className="font-sans-ui mt-7 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-[#fff3d6]/85">
              <span>
                {isAuthor ? 'Penulis' : 'Pembaca'}: <strong className="font-medium">{session.name}</strong>
              </span>
              <span aria-hidden="true" className="opacity-50">
                ·
              </span>
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex cursor-pointer items-center gap-1 underline-offset-4 hover:text-white hover:underline"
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
              {isAuthor && (
                <>
                  <span aria-hidden="true" className="opacity-50">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="inline-flex cursor-pointer items-center gap-1 underline-offset-4 hover:text-white hover:underline"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    Keluar
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="order-first flex justify-center md:order-none">
            <BookCover3D />
          </div>
        </div>
      </header>

      <main id="konten">
        {/* Prolog */}
        <section id="prolog" className="bg-[var(--surface)] px-6 py-16 sm:py-20">
          <div className="mx-auto max-w-[720px]">
            <p className="font-sans-ui mb-2 text-xs font-medium tracking-[0.06em] text-[var(--accent)]">
              Prolog
            </p>
            <h2 className="font-serif-editorial mb-7 text-[clamp(2rem,4.6vw,2.85rem)] leading-[1.12] font-semibold italic [text-wrap:balance]">
              Janji yang tak tertulis
            </h2>
            <div className="space-y-5 font-serif-editorial text-[1.28rem] leading-[1.72] text-[var(--ink)]">
              {PROLOG_PARAGRAPHS.map((paragraph, index) => (
                <p key={index} className={index === 0 ? 'prolog-drop' : ''}>
                  {paragraph}
                </p>
              ))}
            </div>
          </div>
        </section>

        {/* Sinopsis */}
        <section id="sinopsis" className="px-6 pt-16 pb-6 sm:pt-20">
          <div className="mx-auto max-w-[720px]">
            <p className="font-sans-ui mb-2 text-xs font-medium tracking-[0.06em] text-[var(--accent)]">
              Sinopsis
            </p>
            <h2 className="font-serif-editorial mb-6 text-[clamp(2rem,4.6vw,2.85rem)] leading-[1.12] font-semibold italic [text-wrap:balance]">
              Dari iseng, jadi perjalanan
            </h2>
            <div className="space-y-5 font-serif-editorial text-[1.2rem] leading-[1.72] text-[var(--ink)]">
              {SYNOPSIS_PARAGRAPHS.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          </div>
        </section>

        {/* Tokoh */}
        <section id="tokoh" className="px-6 pt-16 pb-6 sm:pt-20">
          <div className="mx-auto max-w-[1080px]">
            <p className="font-sans-ui mb-2 text-xs font-medium tracking-[0.06em] text-[var(--accent)]">
              Tokoh
            </p>
            <h2 className="font-serif-editorial mb-7 text-[clamp(2rem,4.6vw,2.85rem)] leading-[1.12] font-semibold italic [text-wrap:balance]">
              Orang-orang di sepanjang jalan
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {CHARACTERS.map((char) => (
                <article
                  key={char.name}
                  className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5"
                >
                  <h3 className="font-serif-editorial text-[1.35rem] font-semibold italic text-[var(--accent)]">
                    {char.name}
                  </h3>
                  <p className="font-serif-editorial mt-1.5 text-[1.03rem] leading-[1.52] text-[var(--muted)]">
                    {char.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Kutipan — clean editorial hairline dividers, no thick left accent border */}
        <section id="kutipan" className="px-6 pt-16 pb-6 sm:pt-20">
          <div className="mx-auto max-w-[720px]">
            <p className="font-sans-ui mb-2 text-xs font-medium tracking-[0.06em] text-[var(--accent)]">
              Kutipan
            </p>
            <h2 className="font-serif-editorial mb-7 text-[clamp(2rem,4.6vw,2.85rem)] leading-[1.12] font-semibold italic [text-wrap:balance]">
              Beberapa kalimat dari dalam novel
            </h2>
            <div className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
              {QUOTES.map((quote, index) => (
                <blockquote key={index} className="py-7">
                  <p className="font-serif-editorial text-[1.45rem] leading-[1.45] italic text-[var(--ink)] sm:text-[1.6rem]">
                    {quote.text}
                  </p>
                  <cite className="font-sans-ui mt-2.5 block text-xs not-italic text-[var(--muted)]">
                    {quote.source}
                  </cite>
                </blockquote>
              ))}
            </div>
          </div>
        </section>

        {/* Daftar bab */}
        <section id="bab" className="px-6 pt-16 pb-6 sm:pt-20">
          <div className="mx-auto max-w-[720px]">
            <p className="font-sans-ui mb-2 text-xs font-medium tracking-[0.06em] text-[var(--accent)]">
              Daftar bab
            </p>
            <h2 className="font-serif-editorial mb-7 text-[clamp(2rem,4.6vw,2.85rem)] leading-[1.12] font-semibold italic [text-wrap:balance]">
              Bagian pertama
            </h2>
            <ol className="relative pl-9 before:absolute before:top-2.5 before:bottom-2.5 before:left-[11px] before:w-px before:bg-[var(--gold)]/60">
              {CHAPTERS.map((chapter) => (
                <li
                  key={`${chapter.number}-${chapter.title}`}
                  className={`relative py-2 ${chapter.comingSoon ? 'opacity-70' : ''}`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute top-4 -left-[29px] h-2.5 w-2.5 rounded-full ring-4 ring-[var(--bg)] ${
                      chapter.comingSoon ? 'bg-[var(--gold)]' : 'bg-[var(--accent)]'
                    }`}
                  />
                  <span className="font-sans-ui mr-2.5 text-xs text-[var(--muted)] tabular-nums">
                    {chapter.number}
                  </span>
                  <em className="font-serif-editorial text-[1.25rem] font-semibold text-[var(--ink)]">
                    {chapter.title}
                  </em>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Baca CTA */}
        <section id="baca" className="read-dusk mt-16 px-6 py-16 text-center sm:py-20">
          <div className="mx-auto max-w-md">
            <h2 className="font-serif-editorial text-[clamp(2rem,4.6vw,2.8rem)] leading-[1.12] font-semibold italic">
              Mulai membaca
            </h2>
            <p className="font-serif-editorial mt-3 text-lg italic text-[#fff3d6]/90">
              Versi baca online segera hadir. Tunggu kabar terbitnya.
            </p>
            <span
              role="note"
              aria-disabled="true"
              className="font-sans-ui mt-6 inline-block select-none rounded-full border border-[#fff3d6]/70 px-6 py-3 text-sm text-[#fff3d6]/85"
            >
              Segera hadir
            </span>
          </div>
        </section>
      </main>

      <footer className="px-6 py-10 text-center font-serif-editorial text-sm text-[var(--muted)]">
        © 2026 {AUTHOR_NAME}. Seluruh hak cipta dilindungi.
      </footer>
    </div>
  );
}
