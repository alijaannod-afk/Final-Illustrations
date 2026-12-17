import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import { ALPHABET_SECTIONS, SECTION_BY_LETTER } from '../data/idioms';
import type { IdiomSlide } from '../types/idiom';
import { formatSlideNumber } from '../utils/slides';

interface SlideFilmstripProps {
  slides: IdiomSlide[];
  currentIndex: number;
  onSelect: (index: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onEnterPresent: () => void;
}

export function SlideFilmstrip({
  slides,
  currentIndex,
  onSelect,
  onPrev,
  onNext,
  onEnterPresent,
}: SlideFilmstripProps) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const activeButtonRef = useRef<HTMLButtonElement | null>(null);
  const prevIndexRef = useRef<number>(currentIndex);
  const [jumpValue, setJumpValue] = useState<string>(String(currentIndex + 1));

  useEffect(() => {
    setJumpValue(String(currentIndex + 1));
    const distance = Math.abs(currentIndex - prevIndexRef.current);
    prevIndexRef.current = currentIndex;
    const rail = railRef.current;
    const btn = activeButtonRef.current;
    if (!rail || !btn) return;
    const targetLeft = btn.offsetLeft - rail.clientWidth / 2 + btn.clientWidth / 2;
    rail.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: distance > 3 ? 'auto' : 'smooth',
    });
  }, [currentIndex]);

  const activeSlide = slides[currentIndex];
  const activeSection = SECTION_BY_LETTER.get(activeSlide.letter);
  const sectionSlides = activeSection
    ? slides.slice(activeSection.startIndex, activeSection.endIndex + 1)
    : slides.slice(0, 46);
  const sectionStartIndex = activeSection?.startIndex ?? 0;

  const isFirst = currentIndex === 0;
  const isLast = currentIndex === slides.length - 1;

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number.parseInt(jumpValue.trim(), 10);
    if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= slides.length) {
      onSelect(parsed - 1);
    } else {
      setJumpValue(String(currentIndex + 1));
    }
  };

  return (
    <section
      aria-label="Սլայդների կառավարում"
      className="no-print mt-4 space-y-3"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="grid grid-cols-2 sm:flex items-center gap-2">
          <button
            type="button"
            onClick={onPrev}
            disabled={isFirst}
            aria-label="Նախորդ սլայդ"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#D4DBE6] bg-white px-4 py-2 text-sm font-medium text-[#141821] whitespace-nowrap transition-colors hover:bg-[#F1F4F8] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B3B6F]"
          >
            <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Նախորդ</span>
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={isLast}
            aria-label="Հաջորդ սլայդ"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#1B3B6F] px-4 py-2 text-sm font-medium text-white whitespace-nowrap transition-colors hover:bg-[#142D56] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B3B6F]"
          >
            <span>Հաջորդ</span>
            <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <form onSubmit={handleJumpSubmit} className="hidden md:flex items-center gap-1.5">
            <label htmlFor="slide-number-jump" className="text-xs font-medium text-[#525C6E]">
              №
            </label>
            <input
              id="slide-number-jump"
              type="number"
              min={1}
              max={slides.length}
              value={jumpValue}
              onChange={(e) => setJumpValue(e.target.value)}
              aria-label="Անցնել սլայդի համարով (1–555)"
              className="w-[68px] h-10 rounded-lg border border-[#D4DBE6] bg-white px-2.5 text-sm font-medium text-[#141821] tabular-nums focus:border-[#1B3B6F] focus:outline-none"
            />
            <button
              type="submit"
              className="h-10 rounded-lg border border-[#D4DBE6] bg-white px-3 text-xs font-medium text-[#141821] whitespace-nowrap transition-colors hover:bg-[#F1F4F8] cursor-pointer"
            >
              Անցնել
            </button>
          </form>

          <select
            aria-label="Ընտրել սլայդը ցանկից"
            value={currentIndex}
            onChange={(e) => onSelect(Number(e.target.value))}
            className="h-10 w-full sm:w-[230px] truncate rounded-lg border border-[#D4DBE6] bg-white px-3 text-sm font-medium text-[#141821] tabular-nums focus:border-[#1B3B6F] focus:outline-none"
          >
            {ALPHABET_SECTIONS.map((sec) => (
              <optgroup key={sec.letter} label={`${sec.letter} (${sec.count})`}>
                {slides.slice(sec.startIndex, sec.endIndex + 1).map((s, offset) => (
                  <option key={s.id} value={sec.startIndex + offset}>
                    {formatSlideNumber(s.id, slides.length)}. {s.idiom}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          <button
            type="button"
            onClick={onEnterPresent}
            aria-label="Բացել լիաէկրան ներկայացումը"
            className="hidden lg:inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#D4DBE6] bg-white px-3.5 text-sm font-medium text-[#141821] whitespace-nowrap shrink-0 transition-colors hover:bg-[#F1F4F8] cursor-pointer"
          >
            <Maximize2 className="h-4 w-4 shrink-0 text-[#525C6E]" aria-hidden="true" />
            <span>Լիաէկրան</span>
          </button>
        </div>
      </div>

      {/* Compact horizontal letter filmstrip */}
      <div
        ref={railRef}
        className="filmstrip-scroll relative flex items-stretch gap-2 overflow-x-auto pb-1.5 pt-0.5"
      >
        {sectionSlides.map((slide, offset) => {
          const idx = sectionStartIndex + offset;
          const isActive = idx === currentIndex;

          return (
            <button
              key={slide.id}
              ref={isActive ? activeButtonRef : null}
              type="button"
              onClick={() => onSelect(idx)}
              aria-current={isActive ? 'true' : undefined}
              aria-label={`Սլայդ ${slide.id}՝ ${slide.idiom}`}
              className={`flex min-w-[136px] max-w-[164px] shrink-0 flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B3B6F] ${
                isActive
                  ? 'border-[#1B3B6F] bg-[#1B3B6F] text-white'
                  : 'border-[#E2E6EE] bg-white text-[#141821] hover:border-[#B8C4D8] hover:bg-[#F8FAFC]'
              }`}
            >
              <span
                className={`text-[11px] font-semibold tabular-nums ${
                  isActive ? 'text-[#C8D8F0]' : 'text-[#647084]'
                }`}
              >
                {formatSlideNumber(slide.id, slides.length)}
              </span>
              <span className="mt-0.5 w-full truncate text-xs font-medium">
                {slide.idiom}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
