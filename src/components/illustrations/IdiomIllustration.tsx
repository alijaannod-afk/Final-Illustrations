import { useEffect, useState } from 'react';
import { Maximize2, X } from 'lucide-react';
import type { IdiomLetter } from '../../types/idiom';

interface IdiomIllustrationProps {
  letter: IdiomLetter;
  idiom: string;
  literalImage: string;
  imageSrc?: string;
  compact?: boolean;
  priority?: boolean;
  interactive?: boolean;
}

export function IdiomIllustration({
  letter,
  idiom,
  literalImage,
  imageSrc,
  compact = false,
  priority = false,
  interactive = false,
}: IdiomIllustrationProps) {
  const [hasError, setHasError] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);

  useEffect(() => {
    setHasError(false);
    setZoomOpen(false);
  }, [imageSrc]);

  useEffect(() => {
    if (!zoomOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setZoomOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomOpen]);

  const showImage = Boolean(imageSrc) && !hasError;

  const imageClass = compact
    ? 'h-full w-full object-contain rounded-md transition-transform duration-200 group-hover:scale-[1.02]'
    : 'w-full h-full max-h-[300px] sm:max-h-[380px] lg:max-h-[440px] object-contain rounded-lg shadow-[0_6px_20px_rgba(20,24,33,0.08)]';

  return (
    <>
      <div
        className={`relative flex h-full w-full items-center justify-center border border-[#E5E9F0] bg-[#F8F9FB] overflow-hidden ${
          compact ? 'rounded-lg p-1.5 sm:p-2' : 'rounded-xl p-2.5 sm:p-3.5'
        }`}
      >
        {showImage ? (
          interactive && !compact ? (
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label={`Մեծացնել «${idiom}» պատկերը`}
              className="group relative flex h-full w-full items-center justify-center cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B3B6F]"
            >
              <img
                src={imageSrc}
                alt={`«${idiom}» — ${literalImage}`}
                loading={priority ? 'eager' : 'lazy'}
                decoding="async"
                onError={() => setHasError(true)}
                className={imageClass}
              />
              <span
                aria-hidden="true"
                className="no-print absolute top-2 right-2 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/90 border border-[#DCE1EA] text-[#141821] shadow-xs transition-colors group-hover:bg-[#1B3B6F] group-hover:text-white group-hover:border-[#1B3B6F]"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </span>
            </button>
          ) : (
            <img
              src={imageSrc}
              alt={`«${idiom}» — ${literalImage}`}
              loading={priority ? 'eager' : 'lazy'}
              decoding="async"
              onError={() => setHasError(true)}
              className={imageClass}
            />
          )
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center py-8 text-center">
            <span className="font-serif text-5xl sm:text-6xl font-bold text-[#1B3B6F]/25 select-none">
              {letter}
            </span>
          </div>
        )}
      </div>

      {zoomOpen && showImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`«${idiom}» պատկերի մեծացված դիտում`}
          onClick={() => setZoomOpen(false)}
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 sm:p-8 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] max-w-[92vw] flex flex-col items-center"
          >
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="Փակել մեծացված դիտումը"
              className="absolute -top-12 right-0 inline-flex h-10 items-center gap-1.5 rounded-lg bg-white px-3.5 text-sm font-medium text-[#141821] hover:bg-[#E7EBF2] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>Փակել</span>
            </button>
            <img
              src={imageSrc}
              alt={`«${idiom}»`}
              className="max-h-[84vh] max-w-full rounded-xl object-contain shadow-2xl"
            />
          </div>
        </div>
      )}
    </>
  );
}
