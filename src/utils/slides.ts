import type { IdiomCategory, IdiomLetter, IdiomSlide } from '../types/idiom';

/**
 * Clamps a slide index within valid 0-based bounds [0, total - 1].
 */
export function clampSlideIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  if (!Number.isFinite(index)) return 0;
  return Math.max(0, Math.min(total - 1, Math.trunc(index)));
}

/**
 * Returns the next slide index, stopping at the final slide unless wrap is enabled.
 */
export function getNextIndex(current: number, total: number, wrap = false): number {
  if (total <= 0) return 0;
  if (current >= total - 1) return wrap ? 0 : total - 1;
  return current + 1;
}

/**
 * Returns the previous slide index, stopping at slide 0 unless wrap is enabled.
 */
export function getPrevIndex(current: number, total: number, wrap = false): number {
  if (total <= 0) return 0;
  if (current <= 0) return wrap ? total - 1 : 0;
  return current - 1;
}

/**
 * Formats a 1-based slide number with zero-padding (3 digits for >= 100 slides, e.g. "001", "555").
 */
export function formatSlideNumber(num: number, total = 555): string {
  const width = total >= 100 ? 3 : 2;
  return String(num).padStart(width, '0');
}

/**
 * Normalizes Armenian text for case-insensitive search matching.
 */
export function normalizeArmenianQuery(text: string): string {
  return text.trim().toLocaleLowerCase('hy-AM');
}

/**
 * Filters idioms by Armenian alphabetical letter, optional topic category, and Armenian search query.
 */
export function filterIdioms(
  idioms: IdiomSlide[],
  letter: IdiomLetter | 'all',
  query: string,
  category: IdiomCategory | 'all' = 'all'
): IdiomSlide[] {
  const normalizedQuery = normalizeArmenianQuery(query);

  return idioms.filter((item) => {
    if (letter !== 'all' && item.letter !== letter) {
      return false;
    }

    if (category !== 'all' && item.category !== category) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const haystack = [
      String(item.id),
      formatSlideNumber(item.id, idioms.length),
      item.letter,
      item.idiom,
      item.variants ?? '',
      ...item.meanings,
      item.expandedExplanation,
      item.example,
      ...item.synonyms,
    ]
      .join(' ')
      .toLocaleLowerCase('hy-AM');

    return haystack.includes(normalizedQuery);
  });
}

/**
 * Counts how many slides belong to each Armenian letter section.
 */
export function countByLetter(idioms: IdiomSlide[]): Record<string, number> {
  const counts: Record<string, number> = { all: idioms.length };
  for (const item of idioms) {
    counts[item.letter] = (counts[item.letter] ?? 0) + 1;
  }
  return counts;
}

/**
 * Parses a slide index from URL hash like "#slide-76" (returns 0-based index or null).
 */
export function parseSlideIndexFromHash(hash: string, total: number): number | null {
  const match = /^#slide-(\d+)$/.exec(hash.trim());
  if (!match) return null;
  const parsedOneBased = Number.parseInt(match[1], 10);
  if (Number.isNaN(parsedOneBased) || parsedOneBased < 1 || parsedOneBased > total) {
    return null;
  }
  return parsedOneBased - 1;
}
