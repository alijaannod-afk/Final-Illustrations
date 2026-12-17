import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ALPHABET_SECTIONS, IDIOMS_DECK } from '../data/idioms';
import {
  clampSlideIndex,
  countByLetter,
  filterIdioms,
  formatSlideNumber,
  getNextIndex,
  getPrevIndex,
  parseSlideIndexFromHash,
} from './slides';

test('master deck contains all 555 PDF idioms in sequential order across 33 Armenian letters', () => {
  assert.equal(IDIOMS_DECK.length, 555);
  assert.equal(ALPHABET_SECTIONS.length, 33);

  const seenIds = new Set<number>();

  for (let i = 0; i < IDIOMS_DECK.length; i++) {
    const item = IDIOMS_DECK[i];
    assert.equal(item.id, i + 1, `Expected sequential id ${i + 1}, got ${item.id}`);
    assert.equal(seenIds.has(item.id), false);
    seenIds.add(item.id);

    assert.ok(item.idiom.length >= 4, `Slide ${item.id} has empty idiom`);
    assert.ok(item.meanings.length >= 1, `Slide ${item.id} must have meanings`);
    assert.ok(item.expandedExplanation.length >= 40, `Slide ${item.id} needs rich explanation`);
    assert.ok(item.example.length >= 25, `Slide ${item.id} needs contextual example`);
    assert.ok(item.synonyms.length >= 1, `Slide ${item.id} needs synonyms`);
  }

  assert.equal(IDIOMS_DECK[0].idiom, 'Ականջը կախ');
  assert.equal(IDIOMS_DECK[46].idiom, 'Բաժակը լցվել');
  assert.equal(IDIOMS_DECK[75].idiom, 'Գլխին քարոզ կարդալ');
  assert.equal(IDIOMS_DECK[99].idiom, 'Դեմքը փայլել');
  assert.equal(IDIOMS_DECK[125].idiom, 'Էշի ականջում քնած');
  assert.equal(IDIOMS_DECK[554].idiom, 'Օրը ցերեկով');
});

test('all 555 bundled illustration files and references have been removed', () => {
  const bundledSlides = IDIOMS_DECK.filter((s) => Boolean(s.defaultImageSrc));
  assert.equal(bundledSlides.length, 0);

  const assetsDir = path.resolve(process.cwd(), 'public', 'assets', 'aistudio');
  if (fs.existsSync(assetsDir)) {
    const remainingCards = fs
      .readdirSync(assetsDir)
      .filter((name) => name.startsWith('card_'));
    assert.equal(remainingCards.length, 0);
  }
});

test('navigation helpers and 3-digit formatting handle 555-slide boundaries cleanly', () => {
  assert.equal(clampSlideIndex(-5, 555), 0);
  assert.equal(clampSlideIndex(999, 555), 554);
  assert.equal(clampSlideIndex(75.8, 555), 75);

  assert.equal(getNextIndex(0, 555), 1);
  assert.equal(getNextIndex(554, 555, false), 554);
  assert.equal(getNextIndex(554, 555, true), 0);

  assert.equal(getPrevIndex(0, 555, false), 0);
  assert.equal(getPrevIndex(0, 555, true), 554);

  assert.equal(formatSlideNumber(1, 555), '001');
  assert.equal(formatSlideNumber(76, 555), '076');
  assert.equal(formatSlideNumber(555, 555), '555');
});

test('filtering by letter, category, and Armenian search works across all 555 slides', () => {
  const counts = countByLetter(IDIOMS_DECK);
  assert.equal(counts.all, 555);
  assert.equal(counts['Ա'], 46);
  assert.equal(counts['Գ'], 31);
  assert.equal(counts['Հ'], 51);
  assert.equal(counts['Օ'], 8);

  const emotionOnly = filterIdioms(IDIOMS_DECK, 'all', '', 'emotion');
  assert.ok(emotionOnly.length > 0);
  assert.equal(emotionOnly.every((s) => s.category === 'emotion'), true);

  const heartMatches = filterIdioms(IDIOMS_DECK, 'Ս', 'Սիրտ');
  assert.ok(heartMatches.length >= 20);

  const numberMatch = filterIdioms(IDIOMS_DECK, 'all', '126');
  assert.equal(numberMatch.some((s) => s.idiom === 'Էշի ականջում քնած'), true);
});

test('hash parser resolves valid 1..555 slide hashes and rejects out-of-range hashes', () => {
  assert.equal(parseSlideIndexFromHash('#slide-1', 555), 0);
  assert.equal(parseSlideIndexFromHash('#slide-76', 555), 75);
  assert.equal(parseSlideIndexFromHash('#slide-555', 555), 554);
  assert.equal(parseSlideIndexFromHash('#slide-0', 555), null);
  assert.equal(parseSlideIndexFromHash('#slide-556', 555), null);
});
