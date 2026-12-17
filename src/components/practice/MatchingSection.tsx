import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  HelpCircle,
  RotateCcw,
  X,
} from 'lucide-react';
import type { IdiomSlide } from '../../types/idiom';
import {
  buildMatchingRound,
  formatMeaningSummary,
  type MatchingRound,
} from '../../utils/practice';
import { formatSlideNumber } from '../../utils/slides';

interface MatchingSectionProps {
  pool: IdiomSlide[];
  allSlides: IdiomSlide[];
  scopeKey: string;
  onCompleteRound: (matchedSlideIds: number[], mistakes: number) => void;
  onOpenSlide: (slideIndex: number) => void;
}

export function MatchingSection({
  pool,
  allSlides,
  scopeKey,
  onCompleteRound,
  onOpenSlide,
}: MatchingSectionProps) {
  const [roundNumber, setRoundNumber] = useState<number>(1);
  const [usedIds, setUsedIds] = useState<number[]>([]);
  const [round, setRound] = useState<MatchingRound>(() =>
    buildMatchingRound(pool, allSlides, { pairCount: 5 })
  );

  const [selectedLeftId, setSelectedLeftId] = useState<number | null>(null);
  const [selectedRightId, setSelectedRightId] = useState<number | null>(null);
  const [matchedIds, setMatchedIds] = useState<number[]>([]);
  const [wrongPair, setWrongPair] = useState<{ leftId: number; rightId: number } | null>(
    null
  );
  const [mistakes, setMistakes] = useState<number>(0);
  const [hintSlideId, setHintSlideId] = useState<number | null>(null);
  const [roundCompleted, setRoundCompleted] = useState<boolean>(false);

  const mismatchTimerRef = useRef<number | null>(null);

  const clearMismatchTimer = useCallback(() => {
    if (mismatchTimerRef.current !== null) {
      window.clearTimeout(mismatchTimerRef.current);
      mismatchTimerRef.current = null;
    }
  }, []);

  // Reset board cleanly whenever scope changes
  useEffect(() => {
    clearMismatchTimer();
    const fresh = buildMatchingRound(pool, allSlides, { pairCount: 5 });
    setRound(fresh);
    setRoundNumber(1);
    setUsedIds(fresh.pairs.map((p) => p.id));
    setSelectedLeftId(null);
    setSelectedRightId(null);
    setMatchedIds([]);
    setWrongPair(null);
    setMistakes(0);
    setHintSlideId(null);
    setRoundCompleted(false);
  }, [pool, allSlides, scopeKey, clearMismatchTimer]);

  useEffect(() => () => clearMismatchTimer(), [clearMismatchTimer]);

  const matchedSet = useMemo(() => new Set(matchedIds), [matchedIds]);

  const evaluatePair = useCallback(
    (leftId: number, rightId: number) => {
      if (leftId === rightId) {
        clearMismatchTimer();
        setWrongPair(null);
        setSelectedLeftId(null);
        setSelectedRightId(null);
        setHintSlideId((prev) => (prev === leftId ? null : prev));

        const nextMatched = [...matchedIds, leftId];
        setMatchedIds(nextMatched);

        if (nextMatched.length === round.pairs.length && round.pairs.length > 0) {
          setRoundCompleted(true);
          onCompleteRound(nextMatched, mistakes);
        }
      } else {
        setMistakes((prev) => prev + 1);
        setWrongPair({ leftId, rightId });
        clearMismatchTimer();
        mismatchTimerRef.current = window.setTimeout(() => {
          setWrongPair(null);
          setSelectedLeftId(null);
          setSelectedRightId(null);
        }, 620);
      }
    },
    [clearMismatchTimer, matchedIds, mistakes, onCompleteRound, round.pairs.length]
  );

  const handleSelectLeft = (slideId: number) => {
    if (matchedSet.has(slideId) || wrongPair) return;
    if (selectedLeftId === slideId) {
      setSelectedLeftId(null);
      return;
    }
    setSelectedLeftId(slideId);
    if (selectedRightId !== null) {
      evaluatePair(slideId, selectedRightId);
    }
  };

  const handleSelectRight = (slideId: number) => {
    if (matchedSet.has(slideId) || wrongPair) return;
    if (selectedRightId === slideId) {
      setSelectedRightId(null);
      return;
    }
    setSelectedRightId(slideId);
    if (selectedLeftId !== null) {
      evaluatePair(selectedLeftId, slideId);
    }
  };

  const handleHint = () => {
    if (roundCompleted) return;
    const remaining = round.leftItems.find((item) => !matchedSet.has(item.slideId));
    if (!remaining) return;
    setHintSlideId(remaining.slideId);
    setSelectedLeftId(remaining.slideId);
    setSelectedRightId(null);
  };

  const handleNextRound = () => {
    clearMismatchTimer();
    const exclude = usedIds.length >= pool.length ? [] : usedIds;
    const nextRound = buildMatchingRound(pool, allSlides, {
      pairCount: 5,
      excludeIds: exclude,
    });
    const nextUsed =
      exclude.length === 0
        ? nextRound.pairs.map((p) => p.id)
        : [...exclude, ...nextRound.pairs.map((p) => p.id)];

    setRound(nextRound);
    setRoundNumber((prev) => prev + 1);
    setUsedIds(nextUsed);
    setSelectedLeftId(null);
    setSelectedRightId(null);
    setMatchedIds([]);
    setWrongPair(null);
    setMistakes(0);
    setHintSlideId(null);
    setRoundCompleted(false);
  };

  const handleRestartRound = () => {
    clearMismatchTimer();
    const fresh = buildMatchingRound(pool, allSlides, { pairCount: 5 });
    setRound(fresh);
    setSelectedLeftId(null);
    setSelectedRightId(null);
    setMatchedIds([]);
    setWrongPair(null);
    setMistakes(0);
    setHintSlideId(null);
    setRoundCompleted(false);
  };

  if (round.pairs.length === 0) {
    return (
      <div className="rounded-xl border border-[#DCE1EA] bg-white p-8 text-center">
        <p className="text-sm text-[#525C6E]">Համապատասխանեցման համար դարձվածքներ չեն գտնվել։</p>
      </div>
    );
  }

  return (
    <div className="space-y-3.5 sm:space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#DCE1EA] bg-white p-3 sm:p-3.5">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#525C6E] tabular-nums">
          <span className="font-semibold text-[#141821]">Փուլ {roundNumber}</span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="text-[#141821]">
              {matchedIds.length}/{round.pairs.length}
            </strong>
          </span>
          {mistakes > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>Սխալ՝ {mistakes}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={roundCompleted}
            onClick={handleHint}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#DCE1EA] bg-white px-3 py-1.5 text-xs font-medium text-[#141821] whitespace-nowrap shrink-0 transition-colors hover:border-[#1B3B6F] hover:bg-[#F7F9FC] disabled:opacity-40 cursor-pointer"
          >
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Հուշում
          </button>
          <button
            type="button"
            onClick={handleRestartRound}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#DCE1EA] bg-white px-3 py-1.5 text-xs font-medium text-[#141821] whitespace-nowrap shrink-0 transition-colors hover:border-[#1B3B6F] hover:bg-[#F7F9FC] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Խառնել
          </button>
        </div>
      </div>

      <section
        aria-label="Դարձվածքների և բացատրությունների համապատասխանեցում"
        className="rounded-xl border border-[#DCE1EA] bg-white p-4 sm:p-6"
      >
        {wrongPair && (
          <div className="mb-4 flex items-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#B91C1C]">
            <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Չի համապատասխանում, փորձեք կրկին
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 lg:gap-7">
          {/* Left column: Idioms */}
          <div>
            <h2 className="mb-3 text-xs font-semibold text-[#9B2C2C]">
              Դարձվածքներ
            </h2>
            <div className="space-y-2.5">
              {round.leftItems.map((item, idx) => {
                const isMatched = matchedSet.has(item.slideId);
                const isSelected = selectedLeftId === item.slideId;
                const isWrong = wrongPair?.leftId === item.slideId;
                const isHinted = hintSlideId === item.slideId && !isMatched;

                let cls =
                  'border-[#DCE1EA] bg-white text-[#141821] hover:border-[#1B3B6F] hover:bg-[#F7F9FC]';
                if (isMatched) {
                  cls = 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]';
                } else if (isWrong) {
                  cls = 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]';
                } else if (isSelected) {
                  cls = 'border-[#1B3B6F] bg-[#1B3B6F] text-white';
                } else if (isHinted) {
                  cls = 'border-[#D97706] bg-[#FFFBEB] text-[#92400E]';
                }

                return (
                  <button
                    key={item.slideId}
                    type="button"
                    disabled={isMatched}
                    aria-pressed={isSelected}
                    onClick={() => handleSelectLeft(item.slideId)}
                    className={`flex w-full min-h-[58px] items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B3B6F] ${
                      isMatched ? 'cursor-default' : 'cursor-pointer'
                    } ${cls}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`text-xs font-semibold tabular-nums shrink-0 ${
                          isSelected ? 'text-white/75' : 'text-[#647084]'
                        }`}
                      >
                        {idx + 1}.
                      </span>
                      <span className="font-serif text-base font-bold leading-snug">
                        {item.text}
                      </span>
                    </div>

                    {isMatched && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] whitespace-nowrap shrink-0">
                        <Check className="h-4 w-4" aria-hidden="true" />
                        Գտնված
                      </span>
                    )}
                    {isHinted && !isSelected && (
                      <span className="text-xs font-semibold text-[#B45309] whitespace-nowrap shrink-0">
                        Հուշում
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right column: Meanings */}
          <div>
            <h2 className="mb-3 text-xs font-semibold text-[#1B3B6F]">
              Բացատրություններ
            </h2>
            <div className="space-y-2.5">
              {round.rightItems.map((item) => {
                const isMatched = matchedSet.has(item.slideId);
                const isSelected = selectedRightId === item.slideId;
                const isWrong = wrongPair?.rightId === item.slideId;
                const isHinted = hintSlideId === item.slideId && !isMatched;

                let cls =
                  'border-[#DCE1EA] bg-[#FAFBFD] text-[#141821] hover:border-[#1B3B6F] hover:bg-white';
                if (isMatched) {
                  cls = 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]';
                } else if (isWrong) {
                  cls = 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]';
                } else if (isSelected) {
                  cls = 'border-[#1B3B6F] bg-[#1B3B6F] text-white';
                } else if (isHinted) {
                  cls = 'border-[#D97706] bg-[#FFFBEB] text-[#92400E]';
                }

                return (
                  <button
                    key={item.slideId}
                    type="button"
                    disabled={isMatched}
                    aria-pressed={isSelected}
                    onClick={() => handleSelectRight(item.slideId)}
                    className={`flex w-full min-h-[58px] items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B3B6F] ${
                      isMatched ? 'cursor-default' : 'cursor-pointer'
                    } ${cls}`}
                  >
                    <span className="text-sm font-medium leading-snug">
                      {item.text}
                    </span>

                    {isMatched && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] whitespace-nowrap shrink-0">
                        <Check className="h-4 w-4" aria-hidden="true" />
                        Ճիշտ
                      </span>
                    )}
                    {isHinted && !isSelected && (
                      <span className="text-xs font-semibold text-[#B45309] whitespace-nowrap shrink-0">
                        Համապատասխան
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Round complete panel with revealed watercolor cards */}
        {roundCompleted && (
          <div className="mt-7 pt-6 border-t border-[#ECEFF5]">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857]">
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Փուլ {roundNumber}-ն ավարտվեց
                </p>
                <h3 className="mt-1 font-serif text-xl font-bold text-[#141821]">
                  Բոլոր {round.pairs.length} զույգերը ճիշտ համապատասխանեցված են
                </h3>
                <p className="mt-0.5 text-xs sm:text-sm text-[#525C6E] tabular-nums">
                  {mistakes === 0
                    ? 'Առանց որևէ սխալի՝ 100% ճշգրտություն։'
                    : `Կատարվել է ${mistakes} սխալ փորձ։`}
                </p>
              </div>

              <button
                type="button"
                onClick={handleNextRound}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#1B3B6F] px-5 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#142D56] cursor-pointer"
              >
                Հաջորդ փուլը
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {round.pairs.map((slide) => {
                const imgSrc = slide.defaultImageSrc;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => onOpenSlide(slide.id - 1)}
                    className="group flex flex-col overflow-hidden rounded-lg border border-[#E2E6EE] bg-[#FAFBFD] p-2 text-left transition-colors hover:border-[#1B3B6F] hover:bg-white cursor-pointer"
                  >
                    {imgSrc && (
                      <img
                        src={imgSrc}
                        alt={slide.idiom}
                        className="aspect-[3/4] w-full rounded-md object-cover"
                      />
                    )}
                    <p className="mt-2 font-serif text-xs font-bold text-[#141821] line-clamp-1">
                      {slide.idiom}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#525C6E] line-clamp-2 leading-snug">
                      {formatMeaningSummary(slide)}
                    </p>
                    <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#1B3B6F] group-hover:underline">
                      <BookOpen className="h-3 w-3" aria-hidden="true" />
                      № {formatSlideNumber(slide.id, allSlides.length)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
