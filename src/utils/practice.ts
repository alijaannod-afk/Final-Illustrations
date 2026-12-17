import type {
  IdiomCategory,
  IdiomLetter,
  IdiomSlide,
  PracticeProgress,
  PracticeScopeType,
  QuizDirection,
} from '../types/idiom';

export const PRACTICE_PROGRESS_STORAGE_KEY = 'arm-idioms-555-practice-progress-v1';

export type RngFn = () => number;

export interface QuizOption {
  id: number;
  label: string;
  isCorrect: boolean;
}

export interface QuizQuestion {
  slide: IdiomSlide;
  promptType: 'idiom-to-meaning' | 'meaning-to-idiom';
  promptText: string;
  options: QuizOption[];
  correctSlideId: number;
}

export interface MatchingItem {
  slideId: number;
  text: string;
  letter: IdiomLetter;
}

export interface MatchingRound {
  pairs: IdiomSlide[];
  leftItems: MatchingItem[];
  rightItems: MatchingItem[];
  supplementedFromCategory: boolean;
}

export interface ScopeSummary {
  total: number;
  mastered: number;
  review: number;
  byLetter: Record<string, { total: number; mastered: number }>;
  byCategory: Record<IdiomCategory, { total: number; mastered: number }>;
}

export const EMPTY_PRACTICE_PROGRESS: PracticeProgress = {
  masteredIds: [],
  reviewIds: [],
  quizzesCompleted: 0,
  totalCorrectAnswers: 0,
  totalAnswered: 0,
  matchingRoundsCompleted: 0,
};

/**
 * Deterministic-capable Fisher-Yates shuffle that never mutates the input array.
 */
export function shuffleArray<T>(items: readonly T[], rng: RngFn = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Formats a slide's dictionary meaning cleanly into a single concise string
 * suitable for quiz choice buttons and matching tiles.
 */
export function formatMeaningSummary(slide: IdiomSlide): string {
  if (slide.meanings.length === 0) return '';
  if (slide.meanings.length === 1) {
    return slide.meanings[0].replace(/^\d+\.\s*/, '').trim();
  }
  return slide.meanings.slice(0, 2).join(' · ');
}

/**
 * Filters the 555-slide master deck by the active practice scope
 * (all idioms, a single Armenian letter, or one of 7 thematic categories).
 */
export function filterPracticePool(
  slides: readonly IdiomSlide[],
  scopeType: PracticeScopeType,
  letter: IdiomLetter,
  category: IdiomCategory
): IdiomSlide[] {
  if (scopeType === 'letter') {
    return slides.filter((s) => s.letter === letter);
  }
  if (scopeType === 'category') {
    return slides.filter((s) => s.category === category);
  }
  return [...slides];
}

/**
 * Builds a multiple-choice quiz with 4 distinct options per question.
 * If a letter scope has fewer than 4 idioms (e.g. Է=1, Ը=2, Չ=3), distractors
 * are smoothly drawn from the same semantic category / full deck so every
 * question remains playable with 4 distinct choices.
 */
export function buildQuizQuestions(
  pool: readonly IdiomSlide[],
  allSlides: readonly IdiomSlide[],
  options: {
    count: number;
    direction: QuizDirection;
    rng?: RngFn;
  }
): QuizQuestion[] {
  const { count, direction, rng = Math.random } = options;
  if (pool.length === 0 || allSlides.length === 0) return [];

  const targetCount = Math.max(1, Math.min(count, pool.length));
  const selectedSlides = shuffleArray(pool, rng).slice(0, targetCount);

  return selectedSlides.map((slide, index) => {
    const promptType: 'idiom-to-meaning' | 'meaning-to-idiom' =
      direction === 'mixed'
        ? index % 2 === 0
          ? 'idiom-to-meaning'
          : 'meaning-to-idiom'
        : direction;

    const correctLabel =
      promptType === 'idiom-to-meaning' ? formatMeaningSummary(slide) : slide.idiom;

    // Prioritize distractors from the active pool, then same category, then full deck
    const usedLabels = new Set<string>([correctLabel.toLocaleLowerCase('hy-AM')]);
    const distractors: IdiomSlide[] = [];

    const candidateTiers: IdiomSlide[][] = [
      shuffleArray(
        pool.filter((s) => s.id !== slide.id),
        rng
      ),
      shuffleArray(
        allSlides.filter((s) => s.id !== slide.id && s.category === slide.category),
        rng
      ),
      shuffleArray(
        allSlides.filter((s) => s.id !== slide.id),
        rng
      ),
    ];

    for (const tier of candidateTiers) {
      for (const candidate of tier) {
        if (distractors.length >= 3) break;
        const label =
          promptType === 'idiom-to-meaning'
            ? formatMeaningSummary(candidate)
            : candidate.idiom;
        const normalized = label.toLocaleLowerCase('hy-AM');
        if (!normalized || usedLabels.has(normalized)) continue;
        usedLabels.add(normalized);
        distractors.push(candidate);
      }
      if (distractors.length >= 3) break;
    }

    const rawOptions: QuizOption[] = [
      { id: slide.id, label: correctLabel, isCorrect: true },
      ...distractors.map((d) => ({
        id: d.id,
        label:
          promptType === 'idiom-to-meaning' ? formatMeaningSummary(d) : d.idiom,
        isCorrect: false,
      })),
    ];

    return {
      slide,
      promptType,
      promptText:
        promptType === 'idiom-to-meaning' ? slide.idiom : formatMeaningSummary(slide),
      options: shuffleArray(rawOptions, rng),
      correctSlideId: slide.id,
    };
  });
}

/**
 * Generates an interactive matching round pairing idioms (left) with
 * their dictionary meanings (right), ensuring every pair has a unique meaning.
 * For 1-idiom letters like Է, supplements 3 related idioms from the same category
 * so the player always has a real matching challenge.
 */
export function buildMatchingRound(
  pool: readonly IdiomSlide[],
  allSlides: readonly IdiomSlide[],
  options: {
    pairCount?: number;
    excludeIds?: readonly number[];
    rng?: RngFn;
  } = {}
): MatchingRound {
  const { pairCount = 5, excludeIds = [], rng = Math.random } = options;
  if (pool.length === 0) {
    return {
      pairs: [],
      leftItems: [],
      rightItems: [],
      supplementedFromCategory: false,
    };
  }

  const excluded = new Set(excludeIds);
  const freshPool = pool.filter((s) => !excluded.has(s.id));
  const primaryCandidates = shuffleArray(freshPool.length > 0 ? freshPool : pool, rng);

  const pairs: IdiomSlide[] = [];
  const seenMeanings = new Set<string>();
  const seenIds = new Set<number>();

  const desiredCount = pool.length === 1 ? Math.min(4, allSlides.length) : Math.min(pairCount, pool.length);

  const tryAdd = (slide: IdiomSlide): boolean => {
    if (seenIds.has(slide.id)) return false;
    const meaningKey = formatMeaningSummary(slide).toLocaleLowerCase('hy-AM');
    if (!meaningKey || seenMeanings.has(meaningKey)) return false;
    seenIds.add(slide.id);
    seenMeanings.add(meaningKey);
    pairs.push(slide);
    return true;
  };

  for (const slide of primaryCandidates) {
    if (pairs.length >= desiredCount) break;
    tryAdd(slide);
  }

  // If fresh pool didn't fill desiredCount, top up from remaining items in the active pool
  if (pairs.length < Math.min(pairCount, pool.length)) {
    for (const slide of shuffleArray(pool, rng)) {
      if (pairs.length >= Math.min(pairCount, pool.length)) break;
      tryAdd(slide);
    }
  }

  // If scope has only 1 idiom (e.g. letter Է), supplement from same semantic category
  let supplementedFromCategory = false;
  if (pairs.length < 2 && allSlides.length >= 2) {
    const baseCategory = pairs[0]?.category ?? pool[0].category;
    const supplemental = shuffleArray(
      allSlides.filter((s) => !seenIds.has(s.id) && s.category === baseCategory),
      rng
    );
    for (const slide of supplemental) {
      if (pairs.length >= Math.min(4, allSlides.length)) break;
      if (tryAdd(slide)) {
        supplementedFromCategory = true;
      }
    }
  }

  const leftItems: MatchingItem[] = shuffleArray(pairs, rng).map((s) => ({
    slideId: s.id,
    text: s.idiom,
    letter: s.letter,
  }));

  const rightItems: MatchingItem[] = shuffleArray(pairs, rng).map((s) => ({
    slideId: s.id,
    text: formatMeaningSummary(s),
    letter: s.letter,
  }));

  return {
    pairs,
    leftItems,
    rightItems,
    supplementedFromCategory,
  };
}

/**
 * Prepares a flashcard deck from the active pool with optional filtering
 * to unmastered/review cards and deterministic-capable shuffling.
 */
export function buildFlashcardDeck(
  pool: readonly IdiomSlide[],
  options: {
    shuffle?: boolean;
    filterMode?: 'all' | 'unmastered' | 'review';
    masteredIds?: readonly number[];
    reviewIds?: readonly number[];
    rng?: RngFn;
  } = {}
): IdiomSlide[] {
  const {
    shuffle = false,
    filterMode = 'all',
    masteredIds = [],
    reviewIds = [],
    rng = Math.random,
  } = options;

  const masteredSet = new Set(masteredIds);
  const reviewSet = new Set(reviewIds);

  let filtered = [...pool];
  if (filterMode === 'unmastered') {
    filtered = filtered.filter((s) => !masteredSet.has(s.id));
  } else if (filterMode === 'review') {
    filtered = filtered.filter((s) => reviewSet.has(s.id));
  }

  return shuffle ? shuffleArray(filtered, rng) : filtered;
}

/**
 * Updates mastered/review sets cleanly without duplicates.
 */
export function markIdiomStatus(
  progress: PracticeProgress,
  slideId: number,
  status: 'mastered' | 'review'
): PracticeProgress {
  const mastered = new Set(progress.masteredIds);
  const review = new Set(progress.reviewIds);

  if (status === 'mastered') {
    mastered.add(slideId);
    review.delete(slideId);
  } else {
    review.add(slideId);
    mastered.delete(slideId);
  }

  return {
    ...progress,
    masteredIds: Array.from(mastered).sort((a, b) => a - b),
    reviewIds: Array.from(review).sort((a, b) => a - b),
  };
}

/**
 * Computes mastery totals overall, by letter, and by thematic category.
 */
export function computeProgressSummary(
  slides: readonly IdiomSlide[],
  progress: PracticeProgress
): ScopeSummary {
  const masteredSet = new Set(progress.masteredIds);
  const reviewSet = new Set(progress.reviewIds);

  const byLetter: Record<string, { total: number; mastered: number }> = {};
  const byCategory: Record<IdiomCategory, { total: number; mastered: number }> = {
    body: { total: 0, mastered: 0 },
    emotion: { total: 0, mastered: 0 },
    speech: { total: 0, mastered: 0 },
    action: { total: 0, mastered: 0 },
    honor: { total: 0, mastered: 0 },
    life: { total: 0, mastered: 0 },
    nature: { total: 0, mastered: 0 },
  };

  let mastered = 0;
  let review = 0;

  for (const slide of slides) {
    const isMastered = masteredSet.has(slide.id);
    if (isMastered) mastered += 1;
    if (reviewSet.has(slide.id)) review += 1;

    if (!byLetter[slide.letter]) {
      byLetter[slide.letter] = { total: 0, mastered: 0 };
    }
    byLetter[slide.letter].total += 1;
    if (isMastered) byLetter[slide.letter].mastered += 1;

    byCategory[slide.category].total += 1;
    if (isMastered) byCategory[slide.category].mastered += 1;
  }

  return {
    total: slides.length,
    mastered,
    review,
    byLetter,
    byCategory,
  };
}

export function loadPracticeProgress(): PracticeProgress {
  if (typeof window === 'undefined') return EMPTY_PRACTICE_PROGRESS;
  try {
    const raw = window.localStorage.getItem(PRACTICE_PROGRESS_STORAGE_KEY);
    if (!raw) return EMPTY_PRACTICE_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<PracticeProgress>;
    return {
      masteredIds: Array.isArray(parsed.masteredIds)
        ? parsed.masteredIds.filter((n): n is number => typeof n === 'number')
        : [],
      reviewIds: Array.isArray(parsed.reviewIds)
        ? parsed.reviewIds.filter((n): n is number => typeof n === 'number')
        : [],
      quizzesCompleted:
        typeof parsed.quizzesCompleted === 'number' ? parsed.quizzesCompleted : 0,
      totalCorrectAnswers:
        typeof parsed.totalCorrectAnswers === 'number' ? parsed.totalCorrectAnswers : 0,
      totalAnswered: typeof parsed.totalAnswered === 'number' ? parsed.totalAnswered : 0,
      matchingRoundsCompleted:
        typeof parsed.matchingRoundsCompleted === 'number'
          ? parsed.matchingRoundsCompleted
          : 0,
    };
  } catch {
    return EMPTY_PRACTICE_PROGRESS;
  }
}

export function savePracticeProgress(progress: PracticeProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      PRACTICE_PROGRESS_STORAGE_KEY,
      JSON.stringify(progress)
    );
  } catch {
    // Ignore restricted storage errors
  }
}
