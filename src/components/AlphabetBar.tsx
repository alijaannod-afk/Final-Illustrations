import { ALPHABET_SECTIONS } from '../data/idioms';
import type { IdiomLetter } from '../types/idiom';

interface AlphabetBarProps {
  activeLetter: IdiomLetter;
  onSelectLetter: (letter: IdiomLetter) => void;
}

export function AlphabetBar({ activeLetter, onSelectLetter }: AlphabetBarProps) {
  return (
    <section
      aria-label="Այբբենական բաժիններ (Ա–Օ)"
      className="no-print mb-3 sm:mb-4 rounded-xl border border-[#E2E6EE] bg-white px-2.5 py-2 sm:px-3.5"
    >
      <div className="filmstrip-scroll flex items-center gap-1 overflow-x-auto lg:overflow-visible lg:justify-between">
        {ALPHABET_SECTIONS.map((section) => {
          const isActive = section.letter === activeLetter;
          return (
            <button
              key={section.letter}
              type="button"
              onClick={() => onSelectLetter(section.letter)}
              aria-current={isActive ? 'true' : undefined}
              aria-label={`${section.letter} տառ՝ ${section.count} դարձվածք`}
              title={`${section.letter} · ${section.count}`}
              className={`inline-flex h-9 sm:h-8 min-w-[34px] lg:min-w-0 lg:flex-1 shrink-0 items-center justify-center rounded-md px-1.5 lg:px-1 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B3B6F] ${
                isActive
                  ? 'bg-[#1B3B6F] text-white'
                  : 'text-[#3B4454] hover:bg-[#F1F4F8] hover:text-[#141821]'
              }`}
            >
              {section.letter}
            </button>
          );
        })}
      </div>
    </section>
  );
}
