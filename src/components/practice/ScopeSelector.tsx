import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { ALPHABET_SECTIONS, CATEGORY_LABELS } from '../../data/idioms';
import type {
  IdiomCategory,
  IdiomLetter,
  PracticeScopeType,
} from '../../types/idiom';
import type { ScopeSummary } from '../../utils/practice';

interface ScopeSelectorProps {
  scopeType: PracticeScopeType;
  selectedLetter: IdiomLetter;
  selectedCategory: IdiomCategory;
  poolCount: number;
  poolMasteredCount: number;
  summary: ScopeSummary;
  onChangeScopeType: (type: PracticeScopeType) => void;
  onSelectLetter: (letter: IdiomLetter) => void;
  onSelectCategory: (category: IdiomCategory) => void;
}

const CATEGORY_ORDER: IdiomCategory[] = [
  'body',
  'emotion',
  'speech',
  'action',
  'honor',
  'life',
  'nature',
];

export function ScopeSelector({
  scopeType,
  selectedLetter,
  selectedCategory,
  poolCount,
  poolMasteredCount,
  summary,
  onChangeScopeType,
  onSelectLetter,
  onSelectCategory,
}: ScopeSelectorProps) {
  const [pickerOpen, setPickerOpen] = useState<boolean>(false);

  const scopeTabs: Array<{
    id: PracticeScopeType;
    label: string;
    mobileLabel: string;
  }> = [
    { id: 'all', label: 'Ամբողջը', mobileLabel: 'Ամբողջը' },
    { id: 'letter', label: 'Ըստ տառի', mobileLabel: 'Ըստ տառի' },
    { id: 'category', label: 'Ըստ թեմայի', mobileLabel: 'Ըստ թեմայի' },
  ];

  const activeScopeDescription =
    scopeType === 'all'
      ? null
      : scopeType === 'letter'
        ? `«${selectedLetter}» տառ`
        : CATEGORY_LABELS[selectedCategory];

  const handleTabClick = (nextType: PracticeScopeType) => {
    if (nextType === 'all') {
      onChangeScopeType('all');
      setPickerOpen(false);
      return;
    }
    if (scopeType === nextType) {
      setPickerOpen((prev) => !prev);
    } else {
      onChangeScopeType(nextType);
      setPickerOpen(true);
    }
  };

  const handlePickLetter = (letter: IdiomLetter) => {
    onSelectLetter(letter);
    setPickerOpen(false);
  };

  const handlePickCategory = (cat: IdiomCategory) => {
    onSelectCategory(cat);
    setPickerOpen(false);
  };

  return (
    <section
      aria-label="Վարժության թեմայի և տառի ընտրություն"
      className="rounded-xl border border-[#DCE1EA] bg-white px-3 py-2.5 sm:px-4"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Ընտրույթի տեսակը"
          className="grid grid-cols-3 sm:inline-flex items-center gap-1 rounded-lg bg-[#F1F4F8] p-1"
        >
          {scopeTabs.map((tab) => {
            const active = scopeType === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleTabClick(tab.id)}
                className={`min-h-[34px] rounded-md px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B3B6F] ${
                  active
                    ? 'bg-white text-[#141821] shadow-xs'
                    : 'text-[#525C6E] hover:text-[#141821]'
                }`}
              >
                <span className="sm:hidden">{tab.mobileLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2.5 text-xs sm:text-sm text-[#525C6E] tabular-nums">
          <div className="flex items-center gap-1.5 min-w-0">
            {activeScopeDescription && (
              <>
                <span className="font-semibold text-[#141821] truncate">
                  {activeScopeDescription}
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="whitespace-nowrap">{poolCount} դարձվածք</span>
            {poolMasteredCount > 0 && (
              <>
                <span aria-hidden="true" className="hidden sm:inline">
                  ·
                </span>
                <span className="hidden sm:inline whitespace-nowrap">
                  {poolMasteredCount}/{poolCount}
                </span>
              </>
            )}
          </div>

          {scopeType !== 'all' && (
            <button
              type="button"
              aria-expanded={pickerOpen}
              onClick={() => setPickerOpen((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-md border border-[#DCE1EA] bg-[#FAFBFD] px-2.5 py-1 text-xs font-medium text-[#1B3B6F] whitespace-nowrap shrink-0 transition-colors hover:border-[#1B3B6F] hover:bg-white cursor-pointer"
            >
              <span>
                {pickerOpen
                  ? 'Փակել'
                  : scopeType === 'letter'
                    ? 'Փոխել տառը'
                    : 'Փոխել թեման'}
              </span>
              {pickerOpen ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>

      {scopeType === 'letter' && pickerOpen && (
        <div className="mt-3 pt-3 border-t border-[#ECEFF5]">
          <div className="grid grid-cols-7 sm:grid-cols-11 gap-1.5">
            {ALPHABET_SECTIONS.map((section) => {
              const active = selectedLetter === section.letter;
              const stats = summary.byLetter[section.letter];
              const isComplete = stats && stats.mastered === stats.total && stats.total > 0;
              return (
                <button
                  key={section.letter}
                  type="button"
                  aria-pressed={active}
                  aria-label={`«${section.letter}» տառ՝ ${section.count} դարձվածք`}
                  onClick={() => handlePickLetter(section.letter)}
                  className={`flex min-h-[40px] flex-col items-center justify-center rounded-lg border px-1 py-1 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B3B6F] ${
                    active
                      ? 'border-[#1B3B6F] bg-[#1B3B6F] text-white'
                      : isComplete
                        ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46] hover:border-[#059669]'
                        : 'border-[#E2E6EE] bg-[#FAFBFD] text-[#141821] hover:border-[#1B3B6F] hover:bg-white'
                  }`}
                >
                  <span className="font-serif text-sm font-bold leading-none">
                    {section.letter}
                  </span>
                  <span
                    className={`mt-1 text-[10px] leading-none tabular-nums ${
                      active ? 'text-white/80' : 'text-[#647084]'
                    }`}
                  >
                    {section.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {scopeType === 'category' && pickerOpen && (
        <div className="mt-3 pt-3 border-t border-[#ECEFF5]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {CATEGORY_ORDER.map((cat) => {
              const active = selectedCategory === cat;
              const stats = summary.byCategory[cat];
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handlePickCategory(cat)}
                  className={`flex min-h-[46px] flex-col items-start justify-between rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B3B6F] ${
                    active
                      ? 'border-[#1B3B6F] bg-[#1B3B6F] text-white'
                      : 'border-[#E2E6EE] bg-[#FAFBFD] text-[#141821] hover:border-[#1B3B6F] hover:bg-white'
                  }`}
                >
                  <span className="text-xs sm:text-sm font-semibold leading-snug">
                    {CATEGORY_LABELS[cat]}
                  </span>
                  <span
                    className={`mt-1 text-xs tabular-nums ${
                      active ? 'text-white/80' : 'text-[#525C6E]'
                    }`}
                  >
                    {stats.total} դարձվածք · յուրացված {stats.mastered}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
