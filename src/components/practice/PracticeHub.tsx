import { useCallback, useEffect, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type {
  IdiomCategory,
  IdiomLetter,
  IdiomSlide,
  PracticeMode,
  PracticeProgress,
  PracticeScopeType,
} from '../../types/idiom';
import {
  computeProgressSummary,
  EMPTY_PRACTICE_PROGRESS,
  filterPracticePool,
  loadPracticeProgress,
  markIdiomStatus,
  savePracticeProgress,
} from '../../utils/practice';
import { ScopeSelector } from './ScopeSelector';
import { QuizSection } from './QuizSection';
import { MatchingSection } from './MatchingSection';
import { FlashcardsSection } from './FlashcardsSection';

interface PracticeHubProps {
  slides: IdiomSlide[];
  initialLetter: IdiomLetter;
  onOpenSlide: (slideIndex: number) => void;
}

const MODE_TABS: Array<{
  id: PracticeMode;
  label: string;
  mobileLabel: string;
}> = [
  { id: 'quiz', label: 'Քուիզ', mobileLabel: 'Քուիզ' },
  { id: 'matching', label: 'Համապատասխանեցում', mobileLabel: 'Զույգեր' },
  { id: 'flashcards', label: 'Ֆլեշքարտեր', mobileLabel: 'Քարտեր' },
];

export function PracticeHub({
  slides,
  initialLetter,
  onOpenSlide,
}: PracticeHubProps) {
  const [mode, setMode] = useState<PracticeMode>('quiz');
  const [scopeType, setScopeType] = useState<PracticeScopeType>('all');
  const [selectedLetter, setSelectedLetter] = useState<IdiomLetter>(initialLetter);
  const [selectedCategory, setSelectedCategory] = useState<IdiomCategory>('emotion');
  const [progress, setProgress] = useState<PracticeProgress>(loadPracticeProgress);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);

  useEffect(() => {
    savePracticeProgress(progress);
  }, [progress]);

  const pool = useMemo(
    () => filterPracticePool(slides, scopeType, selectedLetter, selectedCategory),
    [slides, scopeType, selectedLetter, selectedCategory]
  );

  const summary = useMemo(
    () => computeProgressSummary(slides, progress),
    [slides, progress]
  );

  const poolMasteredCount = useMemo(() => {
    const masteredSet = new Set(progress.masteredIds);
    return pool.filter((s) => masteredSet.has(s.id)).length;
  }, [pool, progress.masteredIds]);

  const scopeKey =
    scopeType === 'all'
      ? 'all'
      : scopeType === 'letter'
        ? `letter:${selectedLetter}`
        : `category:${selectedCategory}`;

  const handleMarkStatus = useCallback(
    (slideId: number, status: 'mastered' | 'review') => {
      setProgress((prev) => markIdiomStatus(prev, slideId, status));
    },
    []
  );

  const handleRecordQuizResult = useCallback(
    (
      correctCount: number,
      totalCount: number,
      correctSlideIds: number[],
      wrongSlideIds: number[]
    ) => {
      setProgress((prev) => {
        let next = prev;
        for (const id of correctSlideIds) {
          next = markIdiomStatus(next, id, 'mastered');
        }
        for (const id of wrongSlideIds) {
          next = markIdiomStatus(next, id, 'review');
        }
        return {
          ...next,
          quizzesCompleted: next.quizzesCompleted + 1,
          totalCorrectAnswers: next.totalCorrectAnswers + correctCount,
          totalAnswered: next.totalAnswered + totalCount,
        };
      });
    },
    []
  );

  const handleCompleteMatchingRound = useCallback(
    (matchedSlideIds: number[], mistakes: number) => {
      setProgress((prev) => {
        let next = prev;
        if (mistakes === 0) {
          for (const id of matchedSlideIds) {
            next = markIdiomStatus(next, id, 'mastered');
          }
        }
        return {
          ...next,
          matchingRoundsCompleted: next.matchingRoundsCompleted + 1,
        };
      });
    },
    []
  );

  const handleResetProgress = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setProgress(EMPTY_PRACTICE_PROGRESS);
    setConfirmReset(false);
  };

  const accuracyPercent =
    progress.totalAnswered > 0
      ? Math.round((progress.totalCorrectAnswers / progress.totalAnswered) * 100)
      : null;

  return (
    <div className="space-y-3">
      {/* Compact Header & Progress */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-serif text-xl sm:text-2xl font-bold text-[#141821]">
          Վարժություններ
        </h1>

        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#525C6E] tabular-nums">
          <span>
            Յուրացված՝ <strong className="text-[#141821]">{summary.mastered}</strong>/{summary.total}
          </span>
          {summary.review > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                Կրկնելու՝ <strong className="text-[#141821]">{summary.review}</strong>
              </span>
            </>
          )}
          {accuracyPercent !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="text-[#141821]">{accuracyPercent}%</strong>
              </span>
            </>
          )}
          {(summary.mastered > 0 ||
            summary.review > 0 ||
            progress.quizzesCompleted > 0 ||
            progress.matchingRoundsCompleted > 0) && (
            <button
              type="button"
              onClick={handleResetProgress}
              onBlur={() => setConfirmReset(false)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#9B2C2C] whitespace-nowrap hover:underline cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              {confirmReset ? 'Հաստատել' : 'Զրոյացնել'}
            </button>
          )}
        </div>
      </div>

      {/* Mode Switcher Tabs */}
      <div
        role="tablist"
        aria-label="Վարժության տեսակը"
        className="grid grid-cols-3 gap-2"
      >
        {MODE_TABS.map((tab) => {
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMode(tab.id)}
              className={`flex min-h-[42px] items-center justify-center rounded-xl border px-2 sm:px-4 py-2 text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B3B6F] ${
                active
                  ? 'border-[#1B3B6F] bg-[#1B3B6F] text-white'
                  : 'border-[#DCE1EA] bg-white text-[#141821] hover:border-[#1B3B6F] hover:bg-[#FAFBFD]'
              }`}
            >
              <span className="font-serif text-xs sm:text-sm font-bold leading-snug">
                <span className="sm:hidden">{tab.mobileLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </span>
            </button>
          );
        })}
      </div>

      <ScopeSelector
        scopeType={scopeType}
        selectedLetter={selectedLetter}
        selectedCategory={selectedCategory}
        poolCount={pool.length}
        poolMasteredCount={poolMasteredCount}
        summary={summary}
        onChangeScopeType={setScopeType}
        onSelectLetter={setSelectedLetter}
        onSelectCategory={setSelectedCategory}
      />

      {mode === 'quiz' ? (
        <QuizSection
          pool={pool}
          allSlides={slides}
          scopeKey={scopeKey}
          onRecordQuizResult={handleRecordQuizResult}
          onOpenSlide={onOpenSlide}
        />
      ) : mode === 'matching' ? (
        <MatchingSection
          pool={pool}
          allSlides={slides}
          scopeKey={scopeKey}
          onCompleteRound={handleCompleteMatchingRound}
          onOpenSlide={onOpenSlide}
        />
      ) : (
        <FlashcardsSection
          pool={pool}
          allSlides={slides}
          scopeKey={scopeKey}
          masteredIds={progress.masteredIds}
          reviewIds={progress.reviewIds}
          onMarkStatus={handleMarkStatus}
          onOpenSlide={onOpenSlide}
        />
      )}
    </div>
  );
}
