export interface CuratedIdiomEntry {
  id: number;
  cardNumber: number;
  letter: string;
  idiom: string;
  variants?: string;
  meanings: string[];
  expandedExplanation: string;
  example: string;
  literalImage: string;
  synonyms: string[];
  category: string;
  imageSrc?: string;
}
