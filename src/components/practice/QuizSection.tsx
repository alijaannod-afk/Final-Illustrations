import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  RotateCcw,
  X,
} from 'lucide-react';
import { CATEGORY_LABELS } from '../../data/idioms';
import type { IdiomSlide, QuizDirection } from '../../types/idiom';
import {
  buildQuizQuestions,
  formatMeaningSummary,
  type QuizQuestion,
} from '../../utils/practice';
import { formatSlideNumber } from '../../utils/slides';

interface QuizSectionProps {
  pool: IdiomSlide[];
  allSlides: IdiomSlide[];
  scopeKey: string;
  onRecordQuizResult: (
    correctCount: number,
    totalCount: number,
    correctSlideIds: number[],
    wrongSlideIds: number[]
  ) => void;
  onOpenSlide: (slideIndex: number) => void;
}

interface AnswerRecord {
  question: QuizQuestion;
  chosenOptionId: number;
  isCorrect: boolean;
}

const DIRECTION_OPTIONS: Array<{
  id: QuizDirection;
  label: string;
  mobileLabel: string;
}> = [
  { id: 'idiom-to-meaning', label: 'Դարձվածք → Իմաստ', mobileLabel: 'Դարձ. → Իմաստ' },
  { id: 'meaning-to-idiom', label: 'Իմաստ → Դարձվածք', mobileLabel: 'Իմաստ → Դարձ.' },
  { id: 'mixed', label: 'Խառը', mobileLabel: 'Խառը' },
];

const QUESTION_COUNT_CHOICES = [5, 10, 15, 20];

export function QuizSection({
  pool,
  allSlides,
  scopeKey,
  onRecordQuizResult,
  onOpenSlide,
}: QuizSectionProps) {
  const [direction, setDirection] = useState<QuizDirection>('idiom-to-meaning');
  const [requestedCount, setRequestedCount] = useState<number>(10);
  const [seedTick, setSeedTick] = useState<number>(0);

  const [questions, setQuestions] = useState<QuizQuestion[]>(() =>
    buildQuizQuestions(pool, allSlides, { count: 10, direction: 'idiom-to-meaning' })
  );
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);
  const [records, setRecords] = useState<AnswerRecord[]>([]);
  const [finished, setFinished] = useState<boolean>(false);

  useEffect(() => {
    const nextQuestions = buildQuizQuestions(pool, allSlides, {
      count: Math.min(requestedCount, pool.length),
      direction,
    });
    setQuestions(nextQuestions);
    setCurrentIdx(0);
    setSelectedOptionId(null);
    setRecords([]);
    setFinished(false);
  }, [pool, allSlides, scopeKey, direction, requestedCount, seedTick]);

  const currentQuestion = questions[currentIdx];
  const hasAnswered = selectedOptionId !== null;
  const isCurrentCorrect =
    hasAnswered && currentQuestion
      ? selectedOptionId === currentQuestion.correctSlideId
      : false;

  const currentSlideImageSrc = currentQuestion?.slide.defaultImageSrc;

  const handleChooseOption = useCallback(
    (optionId: number) => {
      if (!currentQuestion || selectedOptionId !== null) return;
      const isCorrect = optionId === currentQuestion.correctSlideId;
      setSelectedOptionId(optionId);
      setRecords((prev) => [
        ...prev,
        { question: currentQuestion, chosenOptionId: optionId, isCorrect },
      ]);
    },
    [currentQuestion, selectedOptionId]
  );

  const handleAdvance = useCallback(() => {
    if (!currentQuestion || selectedOptionId === null) return;

    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((prev) => prev + 1);
      setSelectedOptionId(null);
    } else {
      setFinished(true);
      const correctIds = records
        .filter((r) => r.isCorrect)
        .map((r) => r.question.slide.id);
      const wrongIds = records
        .filter((r) => !r.isCorrect)
        .map((r) => r.question.slide.id);
      onRecordQuizResult(correctIds.length, records.length, correctIds, wrongIds);
    }
  }, [
    currentQuestion,
    selectedOptionId,
    currentIdx,
    questions.length,
    records,
    onRecordQuizResult,
  ]);

  const handleRetryWrong = useCallback(() => {
    const wrongSlides = records
      .filter((r) => !r.isCorrect)
      .map((r) => r.question.slide);
    if (wrongSlides.length === 0) {
      setSeedTick((t) => t + 1);
      return;
    }
    const retryQuestions = buildQuizQuestions(wrongSlides, allSlides, {
      count: wrongSlides.length,
      direction,
    });
    setQuestions(retryQuestions);
    setCurrentIdx(0);
    setSelectedOptionId(null);
    setRecords([]);
    setFinished(false);
  }, [records, allSlides, direction]);

  // Keyboard shortcuts: 1-4 to pick an option, Enter/Space to advance after answering
  useEffect(() => {
    if (finished || !currentQuestion) return;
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

      if (selectedOptionId === null) {
        const idx = Number.parseInt(event.key, 10) - 1;
        if (idx >= 0 && idx < currentQuestion.options.length) {
          event.preventDefault();
          handleChooseOption(currentQuestion.options[idx].id);
        }
      } else if (event.key === 'Enter') {
        event.preventDefault();
        handleAdvance();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finished, currentQuestion, selectedOptionId, handleChooseOption, handleAdvance]);

  if (pool.length === 0) {
    return (
      <div className="rounded-xl border border-[#DCE1EA] bg-white p-8 text-center">
        <p className="text-sm text-[#525C6E]">Ընտրված բաժնում դարձվածքներ չեն գտնվել։</p>
      </div>
    );
  }

  const correctSoFar = records.filter((r) => r.isCorrect).length;
  const wrongRecords = records.filter((r) => !r.isCorrect);

  return (
    <div className="space-y-3.5 sm:space-y-4">
      {/* Quiz controls strip */}
      <div className="flex flex-col gap-2.5 rounded-xl border border-[#DCE1EA] bg-white p-3 sm:p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Հարցերի ուղղությունը"
          className="grid grid-cols-3 sm:inline-flex items-center gap-1 rounded-lg bg-[#F1F4F8] p-1"
        >
          {DIRECTION_OPTIONS.map((opt) => {
            const active = direction === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setDirection(opt.id)}
                className={`min-h-[34px] rounded-md px-1.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium whitespace-nowrap text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B3B6F] ${
                  active
                    ? 'bg-white text-[#141821] shadow-xs'
                    : 'text-[#525C6E] hover:text-[#141821]'
                }`}
              >
                <span className="sm:hidden">{opt.mobileLabel}</span>
                <span className="hidden sm:inline">{opt.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2.5">
          <div className="flex items-center gap-1.5 text-xs text-[#525C6E]">
            <span>Հարցեր՝</span>
            <div className="inline-flex items-center gap-0.5 rounded-lg bg-[#F1F4F8] p-0.5">
              {QUESTION_COUNT_CHOICES.map((cnt) => {
                const disabled = cnt > pool.length && cnt !== QUESTION_COUNT_CHOICES[0];
                const active = requestedCount === cnt;
                return (
                  <button
                    key={cnt}
                    type="button"
                    disabled={disabled}
                    aria-pressed={active}
                    onClick={() => setRequestedCount(cnt)}
                    className={`min-h-[30px] rounded-md px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      active
                        ? 'bg-white text-[#141821] shadow-xs'
                        : 'text-[#525C6E] hover:text-[#141821]'
                    }`}
                  >
                    {cnt}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSeedTick((t) => t + 1)}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#DCE1EA] bg-white px-3 py-1.5 text-xs font-medium text-[#141821] whitespace-nowrap shrink-0 transition-colors hover:border-[#1B3B6F] hover:bg-[#F7F9FC] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Նոր քուիզ
          </button>
        </div>
      </div>

      {/* Results View */}
      {finished ? (
        <section
          aria-label="Քուիզի արդյունքներ"
          className="rounded-xl border border-[#DCE1EA] bg-white p-6 sm:p-8"
        >
          <div className="flex flex-col gap-5 pb-6 border-b border-[#ECEFF5] sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-[#9B2C2C]">Քուիզն ավարտվեց</p>
              <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-bold text-[#141821] tabular-nums">
                {correctSoFar} / {records.length} ճիշտ պատասխան (
                {records.length > 0
                  ? Math.round((correctSoFar / records.length) * 100)
                  : 0}
                %)
              </h2>
              <p className="mt-1.5 text-sm text-[#525C6E]">
                {correctSoFar === records.length
                  ? 'Գերազանց արդյունք. բոլոր դարձվածքները ճիշտ են ճանաչված։'
                  : wrongRecords.length <= 2
                    ? 'Շատ լավ արդյունք. կարող եք կրկնել սխալված դարձվածքները։'
                    : 'Լավ փորձ. վերանայեք սխալված դարձվածքները և փորձեք նորից։'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {wrongRecords.length > 0 && (
                <button
                  type="button"
                  onClick={handleRetryWrong}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#1B3B6F] bg-white px-4 py-2 text-sm font-medium text-[#1B3B6F] whitespace-nowrap shrink-0 transition-colors hover:bg-[#F7F9FC] cursor-pointer"
                >
                  Կրկնել սխալվածները ({wrongRecords.length})
                </button>
              )}
              <button
                type="button"
                onClick={() => setSeedTick((t) => t + 1)}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#1B3B6F] px-5 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#142D56] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Խաղալ նորից
              </button>
            </div>
          </div>

          <div className="mt-6 space-y-2.5">
            <h3 className="text-sm font-semibold text-[#141821]">
              Պատասխանների ամփոփում
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {records.map((rec, idx) => {
                const imgSrc = rec.question.slide.defaultImageSrc;
                return (
                  <div
                    key={`${rec.question.slide.id}-${idx}`}
                    className={`flex items-start gap-3 rounded-lg border p-3 ${
                      rec.isCorrect
                        ? 'border-[#D1FAE5] bg-[#F7FDF9]'
                        : 'border-[#FECACA] bg-[#FEF7F7]'
                    }`}
                  >
                    {imgSrc && (
                      <img
                        src={imgSrc}
                        alt={rec.question.slide.idiom}
                        className="h-16 w-12 shrink-0 rounded-md object-cover border border-[#E2E6EE]"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-serif text-sm font-bold text-[#141821]">
                          {rec.question.slide.idiom}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                            rec.isCorrect ? 'text-[#047857]' : 'text-[#B91C1C]'
                          }`}
                        >
                          {rec.isCorrect ? (
                            <>
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Ճիշտ
                            </>
                          ) : (
                            <>
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              Սխալ
                            </>
                          )}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#525C6E] leading-relaxed">
                        {formatMeaningSummary(rec.question.slide)}
                      </p>
                      <button
                        type="button"
                        onClick={() => onOpenSlide(rec.question.slide.id - 1)}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#1B3B6F] hover:underline cursor-pointer"
                      >
                        <BookOpen className="h-3 w-3" aria-hidden="true" />
                        Բացել սլայդ {formatSlideNumber(rec.question.slide.id, allSlides.length)}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      ) : currentQuestion ? (
        /* Active Quiz Stage */
        <section
          aria-label={`Հարց ${currentIdx + 1} / ${questions.length}`}
          className="overflow-hidden rounded-xl border border-[#DCE1EA] bg-white"
        >
          {/* Thin top progress bar */}
          <div className="h-1 w-full bg-[#ECEFF5]">
            <div
              className="h-full bg-[#1B3B6F] transition-transform duration-300 origin-left"
              style={{
                transform: `scaleX(${
                  questions.length > 0
                    ? (currentIdx + (hasAnswered ? 1 : 0)) / questions.length
                    : 0
                })`,
              }}
            />
          </div>

          <div className="p-4 sm:p-7">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#ECEFF5] text-xs sm:text-sm text-[#525C6E] tabular-nums">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-semibold text-[#1B3B6F] shrink-0">
                  {currentIdx + 1} / {questions.length}
                </span>
                <span aria-hidden="true">·</span>
                <span className="shrink-0">«{currentQuestion.slide.letter}»</span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span className="hidden sm:inline truncate">
                  {CATEGORY_LABELS[currentQuestion.slide.category]}
                </span>
              </div>
              <div className="shrink-0">
                Ճիշտ՝{' '}
                <span className="font-semibold text-[#141821]">
                  {correctSoFar}/{records.length}
                </span>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className={hasAnswered ? 'lg:col-span-7' : 'lg:col-span-12 max-w-3xl'}>
                <p className="text-xs font-semibold text-[#9B2C2C]">
                  {currentQuestion.promptType === 'idiom-to-meaning'
                    ? 'Ընտրեք ճիշտ բացատրությունը'
                    : 'Ընտրեք համապատասխան դարձվածքը'}
                </p>

                <h2 className="mt-1.5 font-serif text-xl sm:text-3xl font-bold text-[#141821] text-balance leading-snug">
                  {currentQuestion.promptText}
                </h2>

                {currentQuestion.promptType === 'idiom-to-meaning' &&
                  currentQuestion.slide.variants && (
                    <p className="mt-1.5 text-xs sm:text-sm text-[#525C6E]">
                      Տարբերակ՝ {currentQuestion.slide.variants}
                    </p>
                  )}

                <div className="mt-6 space-y-2.5" role="group" aria-label="Պատասխանի տարբերակներ">
                  {currentQuestion.options.map((opt, idx) => {
                    const isChosen = selectedOptionId === opt.id;
                    const showCorrect = hasAnswered && opt.isCorrect;
                    const showWrong = hasAnswered && isChosen && !opt.isCorrect;

                    let stateClass =
                      'border-[#DCE1EA] bg-white text-[#141821] hover:border-[#1B3B6F] hover:bg-[#F7F9FC]';
                    if (showCorrect) {
                      stateClass = 'border-[#059669] bg-[#ECFDF5] text-[#065F46]';
                    } else if (showWrong) {
                      stateClass = 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]';
                    } else if (hasAnswered) {
                      stateClass = 'border-[#ECEFF5] bg-[#FAFBFD] text-[#7A8496]';
                    }

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={hasAnswered}
                        onClick={() => handleChooseOption(opt.id)}
                        className={`flex w-full min-h-[54px] items-center justify-between gap-4 rounded-xl border px-4 py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B3B6F] ${
                          hasAnswered ? 'cursor-default' : 'cursor-pointer'
                        } ${stateClass}`}
                      >
                        <div className="flex items-start gap-3">
                          <span className="mt-0.5 text-xs font-semibold tabular-nums opacity-70 shrink-0">
                            {idx + 1}.
                          </span>
                          <span className="text-sm sm:text-base font-medium leading-snug">
                            {opt.label}
                          </span>
                        </div>

                        {showCorrect && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] whitespace-nowrap shrink-0">
                            <Check className="h-4 w-4" aria-hidden="true" />
                            Ճիշտ
                          </span>
                        )}
                        {showWrong && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B91C1C] whitespace-nowrap shrink-0">
                            <X className="h-4 w-4" aria-hidden="true" />
                            Սխալ
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {hasAnswered && (
                  <div className="mt-5 flex flex-col gap-3.5 pt-4 border-t border-[#ECEFF5]">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p
                        className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                          isCurrentCorrect ? 'text-[#047857]' : 'text-[#B91C1C]'
                        }`}
                      >
                        {isCurrentCorrect ? (
                          <>
                            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                            Ճիշտ է՝ «{currentQuestion.slide.idiom}»
                          </>
                        ) : (
                          <>
                            <X className="h-4 w-4 shrink-0" aria-hidden="true" />
                            Ճիշտը՝ «{currentQuestion.slide.idiom}»
                          </>
                        )}
                      </p>

                      <button
                        type="button"
                        onClick={handleAdvance}
                        className="inline-flex min-h-[42px] w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#1B3B6F] px-5 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#142D56] cursor-pointer"
                      >
                        {currentIdx + 1 < questions.length
                          ? 'Հաջորդ հարցը'
                          : 'Տեսնել արդյունքը'}
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <p className="text-sm text-[#394150] leading-relaxed">
                      {currentQuestion.slide.expandedExplanation}
                    </p>
                  </div>
                )}
              </div>

              {hasAnswered && currentSlideImageSrc && (
                <div className="lg:col-span-5 flex flex-col items-center rounded-xl border border-[#E2E6EE] bg-[#FAFBFD] p-3">
                  <img
                    src={currentSlideImageSrc}
                    alt={`«${currentQuestion.slide.idiom}»`}
                    className="max-h-[300px] sm:max-h-[340px] w-auto rounded-lg object-contain shadow-xs"
                  />
                  <div className="mt-2.5 flex w-full items-center justify-between gap-2 text-xs text-[#525C6E]">
                    <span className="tabular-nums">
                      № {formatSlideNumber(currentQuestion.slide.id, allSlides.length)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenSlide(currentQuestion.slide.id - 1)}
                      className="inline-flex items-center gap-1 font-medium text-[#1B3B6F] whitespace-nowrap shrink-0 hover:underline cursor-pointer"
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      Բացել սլայդում
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
