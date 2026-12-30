import { useState } from 'react';
import { RotateCw } from 'lucide-react';
import { AUTHOR_NAME, COVER_BACK_SRC, COVER_FRONT_SRC, NOVEL_TITLE } from '../data/novelData';

interface BookCover3DProps {
  compact?: boolean;
}

export function BookCover3D({ compact = false }: BookCover3DProps) {
  const [flipped, setFlipped] = useState(false);
  const [frontError, setFrontError] = useState(false);
  const [backError, setBackError] = useState(false);

  const toggle = () => setFlipped((prev) => !prev);

  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={flipped}
        aria-label={
          flipped
            ? 'Putar sampul buku untuk melihat sampul depan'
            : 'Putar sampul buku untuk melihat sampul belakang'
        }
        className={`book-scene aspect-[600/875] block cursor-pointer border-0 bg-transparent p-0 focus-visible:rounded-lg ${
          flipped ? 'is-flipped' : ''
        } ${compact ? 'w-[min(78vw,250px)] sm:w-[270px]' : 'w-[min(76vw,270px)] sm:w-[310px]'}`}
      >
        <span className="book-card block rounded-lg shadow-[0_24px_52px_rgba(0,0,0,0.44)]">
          <span className="book-face rounded-lg bg-[#1c1747]">
            {!frontError ? (
              <img
                src={COVER_FRONT_SRC}
                alt={`Sampul depan novel ${NOVEL_TITLE} karya ${AUTHOR_NAME}`}
                width={600}
                height={875}
                onError={() => setFrontError(true)}
                className="block h-full w-full object-cover"
              />
            ) : (
              <span className="hero-dusk flex h-full w-full flex-col items-center justify-between p-6 text-center">
                <span className="font-sans-ui text-xs tracking-widest uppercase opacity-80">
                  Bagian Pertama
                </span>
                <span className="font-serif-editorial text-2xl font-semibold italic">
                  {NOVEL_TITLE}
                </span>
                <span className="font-sans-ui text-xs opacity-90">{AUTHOR_NAME}</span>
              </span>
            )}
          </span>
          <span className="book-face book-back rounded-lg bg-[#1c1747]">
            {!backError ? (
              <img
                src={COVER_BACK_SRC}
                alt={`Sampul belakang novel ${NOVEL_TITLE} berisi sinopsis`}
                width={600}
                height={875}
                onError={() => setBackError(true)}
                className="block h-full w-full object-cover"
              />
            ) : (
              <span className="read-dusk flex h-full w-full flex-col items-center justify-center p-6 text-center">
                <span className="font-serif-editorial text-base italic opacity-90">
                  Tentang kerja keras, kehilangan, dan janji yang menunggu waktunya.
                </span>
              </span>
            )}
          </span>
        </span>
      </button>

      <button
        type="button"
        onClick={toggle}
        className="font-sans-ui inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#fff3d6]/40 bg-[#1c1747]/55 px-3.5 py-1.5 text-xs font-normal text-[#fff3d6] transition-colors duration-200 hover:bg-[#fff3d6] hover:text-[#2a1f33]"
      >
        <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
        {flipped ? 'Lihat sampul depan' : 'Lihat sampul belakang'}
      </button>
    </div>
  );
}
