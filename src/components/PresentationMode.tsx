import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import type { IdiomSlide } from '../types/idiom';
import { formatSlideNumber } from '../utils/slides';
import { SlideCanvas } from './SlideCanvas';

interface PresentationModeProps {
  slides: IdiomSlide[];
  currentIndex: number;
  onPrev: () => void;
  onNext: () => void;
  onExit: () => void;
}

export function PresentationMode({
  slides,
  currentIndex,
  onPrev,
  onNext,
  onExit,
}: PresentationModeProps) {
  const [autoPlay, setAutoPlay] = useState(false);

  const slide = slides[currentIndex];
  const isFirst = currentIndex === 0;
  const isLast = currentIndex === slides.length - 1;

  useEffect(() => {
    if (!autoPlay) return;
    if (isLast) {
      setAutoPlay(false);
      return;
    }
    const timer = window.setInterval(() => {
      onNext();
    }, 6000);
    return () => window.clearInterval(timer);
  }, [autoPlay, isLast, onNext]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Լիաէկրան սլայդ-ներկայացում"
      className="no-print fixed inset-0 z-50 flex flex-col bg-[#12151C] text-white"
    >
      <div className="flex items-center justify-between px-4 sm:px-8 py-3 border-b border-white/10">
        <span className="text-xs sm:text-sm font-medium text-white/85 tabular-nums">
          {formatSlideNumber(slide.id, slides.length)} /{' '}
          {formatSlideNumber(slides.length, slides.length)}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoPlay((prev) => !prev)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/20 px-3 text-xs sm:text-sm font-medium text-white whitespace-nowrap transition-colors hover:bg-white/10 cursor-pointer"
          >
            {autoPlay ? (
              <>
                <Pause className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Դադար</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Ավտոմատ</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onExit}
            aria-label="Փակել ներկայացումը"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white px-3 text-xs sm:text-sm font-medium text-[#141821] whitespace-nowrap transition-colors hover:bg-[#E7EBF2] cursor-pointer"
          >
            <X className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Փակել</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto flex items-center justify-center p-3 sm:p-6">
        <SlideCanvas slide={slide} total={slides.length} variant="presentation" />
      </div>

      <div className="grid grid-cols-2 sm:flex items-center justify-between gap-3 px-4 sm:px-8 py-3 border-t border-white/10">
        <button
          type="button"
          onClick={onPrev}
          disabled={isFirst}
          aria-label="Նախորդ սլայդ ներկայացման մեջ"
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-white/20 px-4 py-2 text-sm font-medium text-white whitespace-nowrap transition-colors hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Նախորդ</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          disabled={isLast}
          aria-label="Հաջորդ սլայդ ներկայացման մեջ"
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-white px-4 py-2 text-sm font-medium text-[#141821] whitespace-nowrap transition-colors hover:bg-[#E7EBF2] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
        >
          <span>Հաջորդ</span>
          <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
