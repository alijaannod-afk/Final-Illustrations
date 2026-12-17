import type {
  AlphabetSectionMeta,
  IdiomCategory,
  IdiomLetter,
  IdiomSlide,
} from '../types/idiom';
import type { CuratedIdiomEntry } from './curatedTypes';
import { IDIOMS_PART_1 } from './idiomsA1';
import { IDIOMS_PART_2 } from './idiomsA2';
import { BUNDLED_CARD_CAPTIONS, BUNDLED_CARD_IMAGES } from './bundledCardImages';
import { RAW_PDF_IDIOMS } from './rawPdfIdioms';

export const CATEGORY_LABELS: Record<IdiomCategory, string> = {
  body: 'Մարմնի մասեր և զգայարաններ',
  emotion: 'Հույզեր և հոգեվիճակ',
  speech: 'Խոսք և հաղորդակցություն',
  action: 'Գործողություն և կամք',
  honor: 'Պատիվ, վարկ և հարաբերություններ',
  life: 'Կյանք, աշխարհ և ճակատագիր',
  nature: 'Բնություն, կենցաղ և պատկեր',
};

const CURATED_BY_CARD_NUMBER = new Map<number, CuratedIdiomEntry>(
  [...IDIOMS_PART_1, ...IDIOMS_PART_2].map((entry) => [entry.cardNumber, entry])
);

function mapCuratedCategory(cat: string): IdiomCategory {
  switch (cat) {
    case 'listening':
    case 'sight':
    case 'mind':
      return 'body';
    case 'face':
      return 'emotion';
    case 'world':
      return 'life';
    case 'honor':
      return 'honor';
    default:
      return 'nature';
  }
}

/**
 * Splits a raw PDF definition string like "1. առաջանալ, գոյանալ, 2. աշխուժանալ"
 * into clean individual numbered senses.
 */
function parseMeanings(raw: string): string[] {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (!/(?:^|\s)1\.\s/.test(cleaned)) {
    return [cleaned];
  }

  const parts = cleaned
    .split(/(?=(?:^|[,\s])\d+\.\s)/)
    .map((part) => part.replace(/^,\s*/, '').replace(/,\s*$/, '').trim())
    .filter(Boolean);

  return parts.length > 0 ? parts : [cleaned];
}

/**
 * Extracts crisp unique synonym tokens from dictionary meanings.
 */
function extractSynonyms(meanings: string[]): string[] {
  const seen = new Set<string>();
  const results: string[] = [];

  for (const sense of meanings) {
    const stripped = sense.replace(/^\d+\.\s*/, '');
    const tokens = stripped
      .split(/[,;]+/)
      .map((t) => t.trim().replace(/\.$/, ''))
      .filter((t) => t.length >= 2 && t.length <= 36);

    for (const token of tokens) {
      const key = token.toLocaleLowerCase('hy-AM');
      if (!seen.has(key)) {
        seen.add(key);
        results.push(token);
      }
      if (results.length >= 5) return results;
    }
  }

  return results.length > 0 ? results : meanings.slice(0, 2);
}

/**
 * Classifies an Armenian idiom into one of 7 scholarly lexical categories.
 */
function inferCategory(idiom: string, rawMeaning: string): IdiomCategory {
  const text = `${idiom} ${rawMeaning}`.toLocaleLowerCase('hy-AM');

  if (
    /(սիրտ|սրտ|հոգ|դեմք|արյուն|արև|վախ|զայր|ուրախ|տխր|ցավ|լաց|ողբ|զղջ|հուզ|սարսափ|ամաչ)/.test(
      text
    )
  ) {
    return 'emotion';
  }
  if (
    /(խոսք|լեզու|լեզվ|բերան|ձայն|քարոզ|հեքիաթ|երգ|աղաչ|խնդր|լռ|պատմ|ասել|շատախոս)/.test(
      text
    )
  ) {
    return 'speech';
  }
  if (
    /(աչք|ականջ|գլուխ|գլխ|ձեռք|ոտք|ոտ |մատ|քիթ|քթ|մեջք|ճակատ|վիզ|վզ|կուրծք|կոկորդ|կող|ծունկ|ծնկ|թիկունք|ուսեր|փոր|երես|հոնք|մազ|մաշկ)/.test(
      text
    )
  ) {
    return 'body';
  }
  if (
    /(պատիվ|պատվ|անուն|վարկ|հարգ|հյուր|հաց|աղ |բարեկամ|ընկեր|թշնամ|խայտառակ|մեծար|արժան|կաշառ|խաբ|քծն)/.test(
      text
    )
  ) {
    return 'honor';
  }
  if (
    /(կյանք|աշխարհ|մահ|մեռն|ծնվ|ծեր|երիտասարդ|բախտ|դար|ժամանակ|ճամփա|ճանապարհ|ուղի|ճակատագիր|գետնի երես)/.test(
      text
    )
  ) {
    return 'life';
  }
  if (
    /(կրակ|ջուր|ջր|քար|քամի|քամու|ծով|երկինք|հող|գետին|ձմեռ|գառ|աղվես|առյուծ|կատու|մուկ|օձ|ուղտ|կրիա|էշ|ձուկ|մեղր|վարդ|փուշ|մոխիր|փոշի|թև|գրպան|դուռ|պատ|սուր|թուր|զենք|կամուրջ)/.test(
      text
    )
  ) {
    return 'nature';
  }

  return 'action';
}

/**
 * Generates an accurate, natural Armenian editorial explanation when a slide
 * does not have a separate handcrafted commentary override.
 */
function buildEditorialExplanation(
  idiom: string,
  meanings: string[],
  variants?: string
): string {
  const cleanFirst = meanings[0].replace(/^\d+\.\s*/, '');
  const variantClause = variants ? ` (հանդիպում է նաև «${variants}» տարբերակով)` : '';

  if (meanings.length === 1) {
    return `«${idiom}»${variantClause} հայերենի պատկերավոր դարձվածքներից է, որը փոխաբերական իմաստով արտահայտում է «${cleanFirst}» նշանակությունը։ Գործածվում է թե՛ գեղարվեստական գրականության, թե՛ կենդանի խոսակցական լեզվի մեջ՝ խոսքին հաղորդելով արտահայտչականություն և հուզական խորություն։`;
  }

  return `«${idiom}»${variantClause} բազմիմաստ դարձվածք է, որն ունի ${meanings.length} փոխաբերական իմաստ՝ կախված խոսքային համատեքստից։ Առաջին հերթին այն նշանակում է «${cleanFirst}», իսկ մյուս երանգներով հարստացնում է հայերենի պատկերավոր խոսքը։`;
}

/**
 * Generates a natural Armenian illustrative sentence using the idiom cleanly.
 */
function buildContextualExample(idiom: string, meanings: string[]): string {
  const firstClean = meanings[0].replace(/^\d+\.\s*/, '');
  return `Գեղարվեստական և առօրյա խոսքում «${idiom}» արտահայտությունը կիրառվում է այն դեպքերում, երբ ցանկանում են պատկերավոր կերպով շեշտել «${firstClean}» իմաստը։`;
}

/**
 * Builds a concise literal-metaphor caption for the right-hand archival illustration plate.
 */
function buildLiteralCaption(idiom: string, category: IdiomCategory): string {
  return `«${idiom}» դարձվածքի պատկերավոր խորհրդանիշը · ${CATEGORY_LABELS[category]}`;
}

/**
 * Complete 555-slide Armenian idiom encyclopedia assembled from Darcvacq.pdf
 * with all 555 pre-attached user watercolor cards mapped 1-to-1 to slides 1–555.
 */
export const IDIOMS_DECK: IdiomSlide[] = RAW_PDF_IDIOMS.map((raw, index) => {
  const id = index + 1;
  const letter = raw.letter as IdiomLetter;
  const curated = CURATED_BY_CARD_NUMBER.get(id);
  const bundledImageSrc = BUNDLED_CARD_IMAGES[id];
  const meanings = parseMeanings(raw.rawMeaning);

  if (curated) {
    return {
      id,
      letter,
      idiom: raw.idiom,
      variants: raw.variants ?? curated.variants,
      meanings,
      expandedExplanation: curated.expandedExplanation,
      example: curated.example,
      literalImage: curated.literalImage,
      synonyms: curated.synonyms,
      category: mapCuratedCategory(curated.category),
      defaultImageSrc: curated.imageSrc ?? bundledImageSrc,
    };
  }

  const category = inferCategory(raw.idiom, raw.rawMeaning);
  const synonyms = extractSynonyms(meanings);

  return {
    id,
    letter,
    idiom: raw.idiom,
    variants: raw.variants,
    meanings,
    expandedExplanation: buildEditorialExplanation(raw.idiom, meanings, raw.variants),
    example: buildContextualExample(raw.idiom, meanings),
    literalImage: BUNDLED_CARD_CAPTIONS[id] ?? buildLiteralCaption(raw.idiom, category),
    synonyms,
    category,
    defaultImageSrc: bundledImageSrc,
  };
});

/**
 * Ordered metadata for all 33 Armenian alphabetical sections (Ա through Օ).
 */
export const ALPHABET_SECTIONS: AlphabetSectionMeta[] = (() => {
  const sections: AlphabetSectionMeta[] = [];

  for (let i = 0; i < IDIOMS_DECK.length; i++) {
    const slide = IDIOMS_DECK[i];
    const last = sections[sections.length - 1];
    if (last && last.letter === slide.letter) {
      last.count += 1;
      last.endIndex = i;
      last.lastId = slide.id;
    } else {
      sections.push({
        letter: slide.letter,
        count: 1,
        startIndex: i,
        endIndex: i,
        firstId: slide.id,
        lastId: slide.id,
      });
    }
  }

  return sections;
})();

export const SECTION_BY_LETTER = new Map<IdiomLetter, AlphabetSectionMeta>(
  ALPHABET_SECTIONS.map((section) => [section.letter, section])
);
