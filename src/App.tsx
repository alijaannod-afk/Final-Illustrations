import { useCallback, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { IDIOMS_DECK, SECTION_BY_LETTER } from './data/idioms';
import type {
  IdiomLetter,
  IdiomSlide,
  PrintScope,
  ViewMode,
} from './types/idiom';
import {
  clampSlideIndex,
  formatSlideNumber,
  getNextIndex,
  getPrevIndex,
  parseSlideIndexFromHash,
} from './utils/slides';
import { TopBar } from './components/TopBar';
import { AlphabetBar } from './components/AlphabetBar';
import { SlideCanvas } from './components/SlideCanvas';
import { SlideFilmstrip } from './components/SlideFilmstrip';
import { OverviewGrid } from './components/OverviewGrid';
import { PresentationMode } from './components/PresentationMode';
import { PracticeHub } from './components/practice/PracticeHub';

const STORAGE_KEY = 'arm-idioms-555-current-slide';

function getInitialSlideIndex(): number {
  if (typeof window === 'undefined') return 0;

  const fromHash = parseSlideIndexFromHash(window.location.hash, IDIOMS_DECK.length);
  if (fromHash !== null) return fromHash;

  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved !== null) {
      const parsed = Number.parseInt(saved, 10);
      if (!Number.isNaN(parsed)) {
        return clampSlideIndex(parsed, IDIOMS_DECK.length);
      }
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }

  return 0;
}

export default function App() {
  const [currentIndex, setCurrentIndex] = useState<number>(getInitialSlideIndex);
  const [viewMode, setViewMode] = useState<ViewMode>('slide');
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [printSlides, setPrintSlides] = useState<IdiomSlide[]>([]);

  const total = IDIOMS_DECK.length;
  const activeSlide = IDIOMS_DECK[currentIndex];
  const activeSection = SECTION_BY_LETTER.get(activeSlide.letter);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(currentIndex));
    } catch {
      // Ignore storage access errors
    }

    const targetHash = `#slide-${currentIndex + 1}`;
    if (window.location.hash !== targetHash) {
      window.history.replaceState(null, '', targetHash);
    }
  }, [currentIndex]);

  useEffect(() => {
    const onAfterPrint = () => {
      setPrintSlides([]);
    };
    window.addEventListener('afterprint', onAfterPrint);
    return () => window.removeEventListener('afterprint', onAfterPrint);
  }, []);

  const handleSelectSlide = useCallback(
    (index: number) => {
      setCurrentIndex(clampSlideIndex(index, total));
    },
    [total]
  );

  const handleSelectLetter = useCallback((letter: IdiomLetter) => {
    const section = SECTION_BY_LETTER.get(letter);
    if (section) {
      setCurrentIndex(section.startIndex);
    }
  }, []);

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => getNextIndex(prev, total, false));
  }, [total]);

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => getPrevIndex(prev, total, false));
  }, [total]);

  const handleOpenSlideFromChild = useCallback(
    (index: number) => {
      setCurrentIndex(clampSlideIndex(index, total));
      setViewMode('slide');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [total]
  );

  const handleChangeView = useCallback((mode: ViewMode) => {
    setViewMode(mode);
    if (mode !== 'present') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const executePrintScope = useCallback(
    (scope: PrintScope) => {
      let targetSlides: IdiomSlide[] = [activeSlide];

      if (scope === 'letter' && activeSection) {
        targetSlides = IDIOMS_DECK.slice(
          activeSection.startIndex,
          activeSection.endIndex + 1
        );
      }

      setPrintModalOpen(false);
      setPrintSlides(targetSlides);

      window.setTimeout(() => {
        window.print();
      }, 120);
    },
    [activeSlide, activeSection]
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && printModalOpen) {
        event.preventDefault();
        setPrintModalOpen(false);
        return;
      }

      const target = event.target as HTMLElement | null;
      const isFormField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isFormField || printModalOpen) return;

      if (event.key === 'Escape' && viewMode === 'present') {
        event.preventDefault();
        setViewMode('slide');
        return;
      }

      if (viewMode === 'overview' || viewMode === 'practice') {
        return;
      }

      if (event.key === 'ArrowRight' || event.key === 'PageDown') {
        event.preventDefault();
        handleNext();
      } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        event.preventDefault();
        handlePrev();
      } else if (event.key === 'Home') {
        event.preventDefault();
        setCurrentIndex(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        setCurrentIndex(total - 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode, printModalOpen, handleNext, handlePrev, total]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-[#141821]">
      <TopBar
        viewMode={viewMode}
        onChangeView={handleChangeView}
        onPrint={() => setPrintModalOpen(true)}
      />

      <main className="no-print flex-1 mx-auto w-full max-w-[1260px] px-3 sm:px-6 lg:px-8 py-3.5 sm:py-6">
        {viewMode === 'overview' ? (
          <OverviewGrid
            slides={IDIOMS_DECK}
            currentIndex={currentIndex}
            onOpenSlide={handleOpenSlideFromChild}
          />
        ) : viewMode === 'practice' ? (
          <PracticeHub
            slides={IDIOMS_DECK}
            initialLetter={activeSlide.letter}
            onOpenSlide={handleOpenSlideFromChild}
          />
        ) : (
          <div>
            <AlphabetBar
              activeLetter={activeSlide.letter}
              onSelectLetter={handleSelectLetter}
            />
            <SlideCanvas slide={activeSlide} total={total} variant="stage" />
            <SlideFilmstrip
              slides={IDIOMS_DECK}
              currentIndex={currentIndex}
              onSelect={handleSelectSlide}
              onPrev={handlePrev}
              onNext={handleNext}
              onEnterPresent={() => setViewMode('present')}
            />
          </div>
        )}
      </main>

      {viewMode === 'present' && (
        <PresentationMode
          slides={IDIOMS_DECK}
          currentIndex={currentIndex}
          onPrev={handlePrev}
          onNext={handleNext}
          onExit={() => setViewMode('slide')}
        />
      )}

      {printModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Տպել կամ պահպանել PDF"
          onClick={() => setPrintModalOpen(false)}
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#DCE1EA] bg-white p-5 sm:p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 pb-3.5 border-b border-[#E7EBF2]">
              <h2 className="font-serif text-lg sm:text-xl font-bold text-[#141821]">
                Տպել / PDF
              </h2>
              <button
                type="button"
                onClick={() => setPrintModalOpen(false)}
                aria-label="Փակել"
                className="rounded-lg p-1.5 text-[#525C6E] hover:bg-[#F1F4F8] hover:text-[#141821] cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => executePrintScope('current')}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#DCE1EA] bg-white px-4 py-3.5 text-left transition-colors hover:border-[#1B3B6F] hover:bg-[#F7F9FC] cursor-pointer"
              >
                <div>
                  <p className="text-sm font-semibold text-[#141821]">
                    Ընթացիկ սլայդը
                  </p>
                  <p className="mt-0.5 text-xs text-[#525C6E] tabular-nums">
                    {formatSlideNumber(activeSlide.id, total)} · {activeSlide.idiom}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#1B3B6F] tabular-nums shrink-0">
                  1 էջ
                </span>
              </button>

              {activeSection && (
                <button
                  type="button"
                  onClick={() => executePrintScope('letter')}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#DCE1EA] bg-white px-4 py-3.5 text-left transition-colors hover:border-[#1B3B6F] hover:bg-[#F7F9FC] cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#141821]">
                      «{activeSection.letter}» տառի բաժինը
                    </p>
                    <p className="mt-0.5 text-xs text-[#525C6E] tabular-nums">
                      {formatSlideNumber(activeSection.firstId, total)}–
                      {formatSlideNumber(activeSection.lastId, total)}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#1B3B6F] tabular-nums shrink-0">
                    {activeSection.count} էջ
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {printSlides.length > 0 && (
        <div className="print-deck hidden" aria-hidden="true">
          {printSlides.map((slide) => (
            <div key={slide.id} className="print-slide-page">
              <SlideCanvas slide={slide} total={total} variant="print" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
