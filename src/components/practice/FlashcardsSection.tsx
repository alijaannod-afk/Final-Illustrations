import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Eye,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import { CATEGORY_LABELS } from '../../data/idioms';
import type { IdiomSlide } from '../../types/idiom';
import { buildFlashcardDeck, formatMeaningSummary } from '../../utils/practice';
import { formatSlideNumber } from '../../utils/slides';

interface FlashcardsSectionProps {
  pool: IdiomSlide[];
  allSlides: IdiomSlide[];
  scopeKey: string;
  masteredIds: number[];
  reviewIds: number[];
  onMarkStatus: (slideId: number, status: 'mastered' | 'review') => void;
  onOpenSlide: (slideIndex: number) => void;
}

type CardFilter = 'all' | 'unmastered' | 'review';
type CardFrontMode = 'idiom' | 'meaning';

export function FlashcardsSection({
  pool,
  allSlides,
  scopeKey,
  masteredIds,
  reviewIds,
  onMarkStatus,
  onOpenSlide,
}: FlashcardsSectionProps) {
  const [filterMode, setFilterMode] = useState<CardFilter>('all');
  const [frontMode, setFrontMode] = useState<CardFrontMode>('idiom');
  const [shuffled, setShuffled] = useState<boolean>(false);
  const [shuffleTick, setShuffleTick] = useState<number>(0);

  const [deck, setDeck] = useState<IdiomSlide[]>(() =>
    buildFlashcardDeck(pool, { filterMode: 'all', shuffle: false })
  );
  const [index, setIndex] = useState<number>(0);
  const [flipped, setFlipped] = useState<boolean>(false);
  const [showHint, setShowHint] = useState<boolean>(false);

  const masteredSet = useMemo(() => new Set(masteredIds), [masteredIds]);
  const reviewSet = useMemo(() => new Set(reviewIds), [reviewIds]);

  // Rebuild deck only when scope, filterMode, or explicit shuffle changes
  // (NOT on every mastered click so cards don't jump unpredictably under the user's hand)
  useEffect(() => {
    const nextDeck = buildFlashcardDeck(pool, {
      filterMode,
      shuffle: shuffled,
      masteredIds,
      reviewIds,
    });
    setDeck(nextDeck);
    setIndex(0);
    setFlipped(false);
    setShowHint(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool, scopeKey, filterMode, shuffled, shuffleTick]);

  const currentCard = deck[index];
  const currentCardImageSrc = currentCard?.defaultImageSrc;

  const handlePrev = useCallback(() => {
    if (deck.length === 0) return;
    setIndex((prev) => (prev > 0 ? prev - 1 : deck.length - 1));
    setFlipped(false);
    setShowHint(false);
  }, [deck.length]);

  const handleNext = useCallback(() => {
    if (deck.length === 0) return;
    setIndex((prev) => (prev + 1 < deck.length ? prev + 1 : 0));
    setFlipped(false);
    setShowHint(false);
  }, [deck.length]);

  const handleRate = useCallback(
    (status: 'mastered' | 'review') => {
      if (!currentCard) return;
      onMarkStatus(currentCard.id, status);
      if (index + 1 < deck.length) {
        setIndex((prev) => prev + 1);
      } else {
        setIndex(0);
      }
      setFlipped(false);
      setShowHint(false);
    },
    [currentCard, onMarkStatus, index, deck.length]
  );

  // Keyboard shortcuts: Space to flip, Left/Right to move, 1=Review, 2=Mastered
  useEffect(() => {
    if (!currentCard) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (event.key === ' ') {
        const isActiveTab =
          target?.getAttribute('role') === 'tab' &&
          target?.getAttribute('aria-selected') === 'true';
        if (target?.tagName === 'BUTTON' && !isActiveTab) return;
        event.preventDefault();
        setFlipped((prev) => !prev);
      } else if (event.key === 'Enter') {
        if (target?.tagName === 'BUTTON') return;
        event.preventDefault();
        setFlipped((prev) => !prev);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        handleNext();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        handlePrev();
      } else if (event.key === '1' && flipped) {
        event.preventDefault();
        handleRate('review');
      } else if (event.key === '2' && flipped) {
        event.preventDefault();
        handleRate('mastered');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentCard, flipped, handleNext, handlePrev, handleRate]);

  const unmasteredInPool = useMemo(
    () => pool.filter((s) => !masteredSet.has(s.id)).length,
    [pool, masteredSet]
  );
  const reviewInPool = useMemo(
    () => pool.filter((s) => reviewSet.has(s.id)).length,
    [pool, reviewSet]
  );

  const filterButtons: Array<{
    id: CardFilter;
    label: string;
    mobileLabel: string;
  }> = [
    { id: 'all', label: `Բոլորը (${pool.length})`, mobileLabel: `Բոլորը (${pool.length})` },
    {
      id: 'unmastered',
      label: `Չյուրացված (${unmasteredInPool})`,
      mobileLabel: `Նոր (${unmasteredInPool})`,
    },
    {
      id: 'review',
      label: `Կրկնելու (${reviewInPool})`,
      mobileLabel: `Կրկնելու (${reviewInPool})`,
    },
  ];

  return (
    <div className="space-y-3.5 sm:space-y-4">
      {/* Controls bar */}
      <div className="flex flex-col gap-2.5 rounded-xl border border-[#DCE1EA] bg-white p-3 sm:p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Քարտերի զտիչ"
          className="grid grid-cols-3 sm:inline-flex items-center gap-1 rounded-lg bg-[#F1F4F8] p-1"
        >
          {filterButtons.map((btn) => {
            const active = filterMode === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilterMode(btn.id)}
                className={`min-h-[34px] rounded-md px-1.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium whitespace-nowrap text-center tabular-nums transition-colors cursor-pointer ${
                  active
                    ? 'bg-white text-[#141821] shadow-xs'
                    : 'text-[#525C6E] hover:text-[#141821]'
                }`}
              >
                <span className="sm:hidden">{btn.mobileLabel}</span>
                <span className="hidden sm:inline">{btn.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2">
          <div
            role="group"
            aria-label="Քարտի առջևի կողմը"
            className="grid flex-1 sm:flex-none grid-cols-2 sm:inline-flex items-center gap-1 rounded-lg bg-[#F1F4F8] p-1"
          >
            <button
              type="button"
              aria-pressed={frontMode === 'idiom'}
              onClick={() => {
                setFrontMode('idiom');
                setFlipped(false);
              }}
              className={`min-h-[32px] rounded-md px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-medium whitespace-nowrap text-center transition-colors cursor-pointer ${
                frontMode === 'idiom'
                  ? 'bg-white text-[#141821] shadow-xs'
                  : 'text-[#525C6E] hover:text-[#141821]'
              }`}
            >
              <span className="sm:hidden">Դարձ. → Իմաստ</span>
              <span className="hidden sm:inline">Դարձվածք → Իմաստ</span>
            </button>
            <button
              type="button"
              aria-pressed={frontMode === 'meaning'}
              onClick={() => {
                setFrontMode('meaning');
                setFlipped(false);
              }}
              className={`min-h-[32px] rounded-md px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-medium whitespace-nowrap text-center transition-colors cursor-pointer ${
                frontMode === 'meaning'
                  ? 'bg-white text-[#141821] shadow-xs'
                  : 'text-[#525C6E] hover:text-[#141821]'
              }`}
            >
              <span className="sm:hidden">Իմաստ → Դարձ.</span>
              <span className="hidden sm:inline">Իմաստ → Դարձվածք</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setShuffled(true);
              setShuffleTick((t) => t + 1);
            }}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 sm:px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              shuffled
                ? 'border-[#1B3B6F] bg-[#F0F4FA] text-[#1B3B6F]'
                : 'border-[#DCE1EA] bg-white text-[#141821] hover:border-[#1B3B6F]'
            }`}
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            Խառնել
          </button>
        </div>
      </div>

      {/* Empty filtered state */}
      {!currentCard ? (
        <section className="rounded-xl border border-[#DCE1EA] bg-white p-10 text-center">
          <h2 className="font-serif text-xl font-bold text-[#141821]">
            {filterMode === 'unmastered'
              ? 'Այս բաժնի բոլոր դարձվածքները յուրացված են'
              : 'Կրկնելու համար նշված դարձվածքներ չկան'}
          </h2>
          <p className="mt-2 text-sm text-[#525C6E]">
            Կարող եք վերադառնալ բոլոր քարտերին կամ ընտրել մեկ այլ տառ կամ թեմա։
          </p>
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className="mt-5 inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#1B3B6F] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#142D56] cursor-pointer"
          >
            Ցույց տալ բոլոր քարտերը ({pool.length})
          </button>
        </section>
      ) : (
        /* Active Flashcard Stage */
        <section
          aria-label={`Ֆլեշքարտ ${index + 1} / ${deck.length}`}
          className="overflow-hidden rounded-xl border border-[#DCE1EA] bg-white"
        >
          {/* Top progress hairline */}
          <div className="h-1 w-full bg-[#ECEFF5]">
            <div
              className="h-full bg-[#1B3B6F] transition-transform duration-300 origin-left"
              style={{
                transform: `scaleX(${deck.length > 0 ? (index + 1) / deck.length : 0})`,
              }}
            />
          </div>

          <div className="p-4 sm:p-7">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#ECEFF5] text-xs sm:text-sm text-[#525C6E] tabular-nums">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-semibold text-[#1B3B6F] shrink-0">
                  {index + 1} / {deck.length}
                </span>
                <span aria-hidden="true">·</span>
                <span className="shrink-0">«{currentCard.letter}»</span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span className="hidden sm:inline truncate">
                  {CATEGORY_LABELS[currentCard.category]}
                </span>
              </div>

              <div className="shrink-0">
                {masteredSet.has(currentCard.id) ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-[#047857]">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Յուրացված
                  </span>
                ) : reviewSet.has(currentCard.id) ? (
                  <span className="font-semibold text-[#B45309]">Կրկնելու</span>
                ) : null}
              </div>
            </div>

            {!flipped ? (
              <div className="my-4 sm:my-6 flex min-h-[230px] sm:min-h-[290px] flex-col items-center justify-center rounded-xl border border-[#E2E6EE] bg-[#FAFBFD] px-5 py-8 text-center">
                <p className="text-xs font-semibold text-[#9B2C2C]">
                  {frontMode === 'idiom' ? 'Ի՞նչ է նշանակում' : 'Ո՞ր դարձվածքն է'}
                </p>

                <h2 className="mt-3 max-w-2xl font-serif text-2xl sm:text-4xl font-bold text-[#141821] text-balance leading-snug">
                  {frontMode === 'idiom'
                    ? currentCard.idiom
                    : formatMeaningSummary(currentCard)}
                </h2>

                {frontMode === 'idiom' && currentCard.variants && (
                  <p className="mt-2 text-sm text-[#525C6E]">
                    Տարբերակ՝ {currentCard.variants}
                  </p>
                )}

                {showHint && (
                  <p className="mt-5 max-w-xl rounded-lg border border-[#E2E6EE] bg-white px-4 py-2.5 text-sm text-[#394150]">
                    <span className="font-semibold text-[#1B3B6F]">Հուշում՝ </span>
                    {frontMode === 'idiom'
                      ? currentCard.literalImage
                      : `Սկսվում է «${currentCard.letter}» տառով · ${currentCard.literalImage}`}
                  </p>
                )}

                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                  {!showHint && (
                    <button
                      type="button"
                      onClick={() => setShowHint(true)}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#DCE1EA] bg-white px-4 py-2 text-sm font-medium text-[#141821] whitespace-nowrap transition-colors hover:border-[#1B3B6F] cursor-pointer"
                    >
                      Ցույց տալ հուշում
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setFlipped(true)}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#1B3B6F] px-6 py-2 text-sm font-medium text-white whitespace-nowrap transition-colors hover:bg-[#142D56] cursor-pointer"
                  >
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    Շրջել քարտը
                  </button>
                </div>
              </div>
            ) : (
              <div className="my-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch rounded-xl border border-[#E2E6EE] bg-[#FAFBFD] p-5 sm:p-6">
                <div className="lg:col-span-7 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#9B2C2C]">
                      Դարձվածք և բացատրություն
                    </p>
                    <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl font-bold text-[#141821]">
                      {currentCard.idiom}
                    </h2>
                    <div className="mt-3 space-y-1">
                      {currentCard.meanings.map((m, idx) => (
                        <p
                          key={idx}
                          className="font-serif text-base sm:text-lg font-semibold text-[#1B3B6F]"
                        >
                          {m}
                        </p>
                      ))}
                    </div>

                    <p className="mt-4 text-sm text-[#394150] leading-relaxed">
                      {currentCard.expandedExplanation}
                    </p>

                    <div className="mt-4 rounded-lg border border-[#E2E6EE] bg-white p-3.5">
                      <p className="text-xs font-semibold text-[#525C6E]">
                        Կիրառության օրինակ
                      </p>
                      <p className="mt-1 text-sm italic text-[#141821] leading-relaxed">
                        «{currentCard.example}»
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E2E6EE] text-xs text-[#525C6E]">
                    <span>
                      Հոմանիշներ՝ {currentCard.synonyms.join(' · ')}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenSlide(currentCard.id - 1)}
                      className="inline-flex items-center gap-1 font-medium text-[#1B3B6F] whitespace-nowrap hover:underline cursor-pointer"
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      Սլայդ {formatSlideNumber(currentCard.id, allSlides.length)}
                    </button>
                  </div>
                </div>

                {currentCardImageSrc && (
                  <div className="lg:col-span-5 flex flex-col items-center justify-center rounded-lg border border-[#E2E6EE] bg-white p-2.5">
                    <img
                      src={currentCardImageSrc}
                      alt={`«${currentCard.idiom}»`}
                      className="max-h-[280px] sm:max-h-[340px] w-auto rounded-md object-contain"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Navigation & Mastery actions */}
            <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:items-center sm:justify-between">
              <div className="grid grid-cols-2 sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrev}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-[#DCE1EA] bg-white px-3.5 py-2 text-sm font-medium text-[#141821] whitespace-nowrap transition-colors hover:border-[#1B3B6F] cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Նախորդ
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-[#DCE1EA] bg-white px-3.5 py-2 text-sm font-medium text-[#141821] whitespace-nowrap transition-colors hover:border-[#1B3B6F] cursor-pointer"
                >
                  Հաջորդ
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                {flipped && (
                  <button
                    type="button"
                    onClick={() => setFlipped(false)}
                    className="col-span-2 sm:col-span-1 inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#DCE1EA] bg-white px-3 py-2 text-xs font-medium text-[#525C6E] whitespace-nowrap transition-colors hover:text-[#141821] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Թաքցնել
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleRate('review')}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-[#D97706] bg-[#FFFBEB] px-4 py-2 text-sm font-semibold text-[#92400E] whitespace-nowrap transition-colors hover:bg-[#FEF3C7] cursor-pointer"
                >
                  Կրկնել հետո
                </button>
                <button
                  type="button"
                  onClick={() => handleRate('mastered')}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[#047857] px-5 py-2 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#065F46] cursor-pointer"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Գիտեմ
                </button>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
