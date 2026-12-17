import { useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { ALPHABET_SECTIONS, CATEGORY_LABELS } from '../data/idioms';
import type { IdiomCategory, IdiomLetter, IdiomSlide } from '../types/idiom';
import { filterIdioms, formatSlideNumber } from '../utils/slides';
import { IdiomIllustration } from './illustrations/IdiomIllustration';

const PAGE_SIZE = 36;

const CATEGORY_OPTIONS: IdiomCategory[] = [
  'body',
  'emotion',
  'speech',
  'action',
  'honor',
  'life',
  'nature',
];

interface OverviewGridProps {
  slides: IdiomSlide[];
  currentIndex: number;
  onOpenSlide: (index: number) => void;
}

export function OverviewGrid({
  slides,
  currentIndex,
  onOpenSlide,
}: OverviewGridProps) {
  const [selectedLetter, setSelectedLetter] = useState<IdiomLetter | 'all'>('all');
  const [selectedCategory, setSelectedCategory] = useState<IdiomCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [selectedLetter, selectedCategory, searchQuery]);

  const filteredSlides = useMemo(
    () => filterIdioms(slides, selectedLetter, searchQuery, selectedCategory),
    [slides, selectedLetter, searchQuery, selectedCategory]
  );

  const visibleSlides = filteredSlides.slice(0, visibleCount);
  const remainingCount = filteredSlides.length - visibleSlides.length;

  return (
    <section
      aria-label="Դարձվածքների բառարան"
      className="no-print space-y-4 sm:space-y-5"
    >
      {/* Compact Header, Search & Topic Select */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-baseline gap-2.5">
          <h1 className="font-serif text-xl sm:text-2xl font-bold text-[#141821]">
            Բառարան
          </h1>
          <span className="text-xs sm:text-sm text-[#525C6E] tabular-nums">
            {filteredSlides.length} դարձվածք
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1 sm:w-72">
            <label htmlFor="idiom-search" className="sr-only">
              Որոնել դարձվածք կամ բացատրություն
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#647084]"
              aria-hidden="true"
            />
            <input
              id="idiom-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Որոնել..."
              className="w-full h-10 rounded-lg border border-[#D4DBE6] bg-white pl-9 pr-8 text-sm text-[#141821] placeholder:text-[#7A8496] focus:border-[#1B3B6F] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Մաքրել որոնումը"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[#647084] hover:text-[#141821] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <select
            aria-label="Զտել ըստ թեմայի"
            value={selectedCategory}
            onChange={(e) =>
              setSelectedCategory(e.target.value as IdiomCategory | 'all')
            }
            className="h-10 rounded-lg border border-[#D4DBE6] bg-white px-3 text-sm text-[#141821] focus:border-[#1B3B6F] focus:outline-none"
          >
            <option value="all">Բոլոր թեմաները</option>
            {CATEGORY_OPTIONS.map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Compact 33-letter strip */}
      <div
        role="group"
        aria-label="Այբբենական բաժիններ (Ա–Օ)"
        className="rounded-xl border border-[#E2E6EE] bg-white px-2.5 py-2 sm:px-3.5"
      >
        <div className="filmstrip-scroll flex items-center gap-1 overflow-x-auto lg:flex-wrap lg:overflow-visible">
          <button
            type="button"
            onClick={() => setSelectedLetter('all')}
            aria-pressed={selectedLetter === 'all'}
            className={`inline-flex h-8 shrink-0 items-center justify-center rounded-md px-2.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B3B6F] ${
              selectedLetter === 'all'
                ? 'bg-[#1B3B6F] text-white'
                : 'bg-[#F4F6F9] text-[#3B4454] hover:bg-[#E7ECF4] hover:text-[#141821]'
            }`}
          >
            Բոլորը
          </button>

          {ALPHABET_SECTIONS.map((sec) => {
            const isActive = selectedLetter === sec.letter;
            return (
              <button
                key={sec.letter}
                type="button"
                onClick={() => setSelectedLetter(sec.letter)}
                aria-pressed={isActive}
                title={`${sec.letter} · ${sec.count}`}
                className={`inline-flex h-8 min-w-[32px] shrink-0 items-center justify-center rounded-md px-1.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B3B6F] ${
                  isActive
                    ? 'bg-[#1B3B6F] text-white'
                    : 'text-[#3B4454] hover:bg-[#F1F4F8] hover:text-[#141821]'
                }`}
              >
                {sec.letter}
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty state */}
      {filteredSlides.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E6EE] bg-white px-6 py-14 text-center">
          <p className="font-serif text-lg font-semibold text-[#141821]">
            Դարձվածք չի գտնվել
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedLetter('all');
              setSelectedCategory('all');
              setSearchQuery('');
            }}
            className="mt-4 inline-flex min-h-[40px] items-center rounded-lg bg-[#1B3B6F] px-5 py-2 text-sm font-medium text-white hover:bg-[#142D56] cursor-pointer"
          >
            Ցույց տալ բոլորը
          </button>
        </div>
      ) : (
        <>
          <div
            data-testid="overview-grid"
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5"
          >
            {visibleSlides.map((slide) => {
              const slideIdx = slide.id - 1;
              const isCurrent = slideIdx === currentIndex;

              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => onOpenSlide(slideIdx)}
                  className={`group flex flex-col text-left rounded-xl border bg-white p-2.5 sm:p-3 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B3B6F] ${
                    isCurrent
                      ? 'border-[#1B3B6F] ring-1 ring-[#1B3B6F]'
                      : 'border-[#E2E6EE] hover:border-[#9EB1CF] hover:shadow-[0_6px_20px_rgba(27,59,111,0.07)]'
                  }`}
                >
                  <div className="aspect-[3/4] w-full">
                    <IdiomIllustration
                      letter={slide.letter}
                      idiom={slide.idiom}
                      literalImage={slide.literalImage}
                      imageSrc={slide.defaultImageSrc}
                      compact
                    />
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-1 text-[11px] text-[#647084] tabular-nums">
                    <span className="font-semibold text-[#1B3B6F]">
                      {formatSlideNumber(slide.id, slides.length)}
                    </span>
                    <span>{slide.letter}</span>
                  </div>

                  <h2 className="mt-0.5 font-serif text-sm sm:text-base font-bold text-[#141821] line-clamp-1 group-hover:text-[#1B3B6F] transition-colors">
                    {slide.idiom}
                  </h2>

                  <p className="mt-0.5 text-xs text-[#525C6E] line-clamp-2 leading-snug">
                    {slide.meanings.join(' ')}
                  </p>
                </button>
              );
            })}
          </div>

          {remainingCount > 0 && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="inline-flex min-h-[42px] items-center rounded-lg border border-[#1B3B6F] bg-white px-5 py-2 text-sm font-medium text-[#1B3B6F] tabular-nums transition-colors hover:bg-[#1B3B6F] hover:text-white cursor-pointer"
              >
                Ցույց տալ ևս {Math.min(PAGE_SIZE, remainingCount)}-ը ({remainingCount})
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
