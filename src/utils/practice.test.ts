import test from 'node:test';
import assert from 'node:assert/strict';
import { IDIOMS_DECK } from '../data/idioms';
import {
  buildFlashcardDeck,
  buildMatchingRound,
  buildQuizQuestions,
  computeProgressSummary,
  EMPTY_PRACTICE_PROGRESS,
  filterPracticePool,
  markIdiomStatus,
} from './practice';

function createSeededRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

test('filterPracticePool filters accurately by all, letter, and thematic category', () => {
  const allPool = filterPracticePool(IDIOMS_DECK, 'all', 'Ա', 'emotion');
  assert.equal(allPool.length, 555);

  const letterPool = filterPracticePool(IDIOMS_DECK, 'letter', 'Օ', 'emotion');
  assert.equal(letterPool.length, 8);
  assert.equal(letterPool.every((s) => s.letter === 'Օ'), true);

  const singleLetterPool = filterPracticePool(IDIOMS_DECK, 'letter', 'Է', 'emotion');
  assert.equal(singleLetterPool.length, 1);
  assert.equal(singleLetterPool[0].idiom, 'Էշի ականջում քնած');

  const topicPool = filterPracticePool(IDIOMS_DECK, 'category', 'Ա', 'emotion');
  assert.equal(topicPool.length, 86);
  assert.equal(topicPool.every((s) => s.category === 'emotion'), true);
});

test('buildQuizQuestions generates 4 unique options per question, including small letters like Է and Չ', () => {
  const rng = createSeededRng(42);

  // Full deck mixed quiz
  const mixed = buildQuizQuestions(IDIOMS_DECK, IDIOMS_DECK, {
    count: 10,
    direction: 'mixed',
    rng,
  });
  assert.equal(mixed.length, 10);
  assert.equal(mixed.some((q) => q.promptType === 'idiom-to-meaning'), true);
  assert.equal(mixed.some((q) => q.promptType === 'meaning-to-idiom'), true);

  for (const q of mixed) {
    assert.equal(q.options.length, 4);
    assert.equal(q.options.filter((o) => o.isCorrect).length, 1);
    const uniqueLabels = new Set(q.options.map((o) => o.label.toLocaleLowerCase('hy-AM')));
    assert.equal(uniqueLabels.size, 4, `Duplicate option labels in slide ${q.slide.id}`);
  }

  // Edge case: letter Է has only 1 idiom, must still produce 4 unique options
  const letterEPool = filterPracticePool(IDIOMS_DECK, 'letter', 'Է', 'body');
  const quizE = buildQuizQuestions(letterEPool, IDIOMS_DECK, {
    count: 10,
    direction: 'idiom-to-meaning',
    rng: createSeededRng(7),
  });
  assert.equal(quizE.length, 1);
  assert.equal(quizE[0].slide.letter, 'Է');
  assert.equal(quizE[0].options.length, 4);
  assert.equal(quizE[0].options.filter((o) => o.isCorrect).length, 1);

  // Edge case: letter Չ has 3 idioms, must produce 3 questions each with 4 unique options
  const letterChPool = filterPracticePool(IDIOMS_DECK, 'letter', 'Չ', 'body');
  const quizCh = buildQuizQuestions(letterChPool, IDIOMS_DECK, {
    count: 5,
    direction: 'meaning-to-idiom',
    rng: createSeededRng(11),
  });
  assert.equal(quizCh.length, 3);
  for (const q of quizCh) {
    assert.equal(q.options.length, 4);
    assert.equal(q.slide.letter, 'Չ');
  }
});

test('buildMatchingRound builds aligned left/right columns with unique meanings and handles 1-idiom letter Է', () => {
  const topicPool = filterPracticePool(IDIOMS_DECK, 'category', 'Ա', 'speech');
  const round = buildMatchingRound(topicPool, IDIOMS_DECK, {
    pairCount: 5,
    rng: createSeededRng(99),
  });
  assert.equal(round.pairs.length, 5);
  assert.equal(round.leftItems.length, 5);
  assert.equal(round.rightItems.length, 5);
  assert.equal(round.supplementedFromCategory, false);

  const leftIds = new Set(round.leftItems.map((i) => i.slideId));
  const rightIds = new Set(round.rightItems.map((i) => i.slideId));
  assert.deepEqual(leftIds, rightIds);

  const uniqueRightTexts = new Set(round.rightItems.map((i) => i.text.toLocaleLowerCase('hy-AM')));
  assert.equal(uniqueRightTexts.size, 5);

  // Edge case: 1-idiom letter Է supplements from same category so matching is playable
  const letterEPool = filterPracticePool(IDIOMS_DECK, 'letter', 'Է', 'body');
  const roundE = buildMatchingRound(letterEPool, IDIOMS_DECK, {
    pairCount: 5,
    rng: createSeededRng(13),
  });
  assert.equal(roundE.pairs.length, 4);
  assert.equal(roundE.supplementedFromCategory, true);
  assert.equal(roundE.pairs.some((s) => s.letter === 'Է'), true);
});

test('buildFlashcardDeck and progress helpers track mastered and review states cleanly', () => {
  const pool = filterPracticePool(IDIOMS_DECK, 'letter', 'Օ', 'body');
  let progress = EMPTY_PRACTICE_PROGRESS;

  progress = markIdiomStatus(progress, pool[0].id, 'mastered');
  progress = markIdiomStatus(progress, pool[1].id, 'review');
  assert.deepEqual(progress.masteredIds, [pool[0].id]);
  assert.deepEqual(progress.reviewIds, [pool[1].id]);

  // Switching an idiom from review to mastered removes it from reviewIds
  progress = markIdiomStatus(progress, pool[1].id, 'mastered');
  assert.deepEqual(progress.masteredIds, [pool[0].id, pool[1].id]);
  assert.deepEqual(progress.reviewIds, []);

  const unmastered = buildFlashcardDeck(pool, {
    filterMode: 'unmastered',
    masteredIds: progress.masteredIds,
  });
  assert.equal(unmastered.length, 6);

  const summary = computeProgressSummary(IDIOMS_DECK, progress);
  assert.equal(summary.total, 555);
  assert.equal(summary.mastered, 2);
  assert.equal(summary.byLetter['Օ'].total, 8);
  assert.equal(summary.byLetter['Օ'].mastered, 2);
});
