export type IdiomLetter =
  | 'Ա'
  | 'Բ'
  | 'Գ'
  | 'Դ'
  | 'Ե'
  | 'Զ'
  | 'Է'
  | 'Ը'
  | 'Թ'
  | 'Ի'
  | 'Լ'
  | 'Խ'
  | 'Ծ'
  | 'Կ'
  | 'Հ'
  | 'Ձ'
  | 'Ճ'
  | 'Մ'
  | 'Յ'
  | 'Ն'
  | 'Շ'
  | 'Ո'
  | 'Չ'
  | 'Պ'
  | 'Ջ'
  | 'Ս'
  | 'Վ'
  | 'Տ'
  | 'Ց'
  | 'ՈՒ'
  | 'Փ'
  | 'Ք'
  | 'Օ';

export type IdiomCategory =
  | 'body'
  | 'emotion'
  | 'speech'
  | 'action'
  | 'honor'
  | 'life'
  | 'nature';

export interface IdiomSlide {
  /** 1-based slide index (1 to 555), matching Darcvacq.pdf & card numbering */
  id: number;
  /** Armenian alphabetical section letter (33 sections, Ա through Օ) */
  letter: IdiomLetter;
  /** Primary idiom heading */
  idiom: string;
  /** Optional alternate forms from the PDF dictionary */
  variants?: string;
  /** Cleanly structured dictionary meanings verbatim from the PDF */
  meanings: string[];
  /** Comprehensive Armenian editorial explanation */
  expandedExplanation: string;
  /** Natural Armenian literary/everyday usage example */
  example: string;
  /** Short description of the literal visual metaphor */
  literalImage: string;
  /** Related synonyms extracted from dictionary senses & curated lexicon */
  synonyms: string[];
  /** Semantic lexical group */
  category: IdiomCategory;
  /** Pre-bundled local illustrated card path (slides 1–555) */
  defaultImageSrc?: string;
}

export interface AlphabetSectionMeta {
  letter: IdiomLetter;
  count: number;
  startIndex: number;
  endIndex: number;
  firstId: number;
  lastId: number;
}

export type ViewMode = 'slide' | 'overview' | 'practice' | 'present';

export type PracticeMode = 'quiz' | 'matching' | 'flashcards';

export type PracticeScopeType = 'all' | 'letter' | 'category';

export type QuizDirection = 'idiom-to-meaning' | 'meaning-to-idiom' | 'mixed';

export interface PracticeProgress {
  masteredIds: number[];
  reviewIds: number[];
  quizzesCompleted: number;
  totalCorrectAnswers: number;
  totalAnswered: number;
  matchingRoundsCompleted: number;
}

export type PrintScope = 'current' | 'letter';
