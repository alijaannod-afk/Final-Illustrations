import { Printer } from 'lucide-react';
import type { ViewMode } from '../types/idiom';

interface TopBarProps {
  viewMode: ViewMode;
  onChangeView: (mode: ViewMode) => void;
  onPrint: () => void;
}

export function TopBar({ viewMode, onChangeView, onPrint }: TopBarProps) {
  const navItems: Array<{ mode: ViewMode; label: string; mobileLabel: string }> = [
    { mode: 'slide', label: 'Սլայդներ', mobileLabel: 'Սլայդներ' },
    { mode: 'overview', label: 'Բառարան', mobileLabel: 'Բառարան' },
    { mode: 'practice', label: 'Վարժություններ', mobileLabel: 'Խաղեր' },
    { mode: 'present', label: 'Ներկայացում', mobileLabel: 'Ցուցադրել' },
  ];

  return (
    <header className="no-print sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-sm border-b border-[#E2E6EE]">
      <div className="mx-auto flex h-full max-w-[1260px] items-center justify-between gap-2 sm:gap-6 px-3 sm:px-6 lg:px-8">
        <a
          href="#slide-1"
          onClick={(e) => {
            e.preventDefault();
            onChangeView('slide');
          }}
          className="font-serif text-sm sm:text-base lg:text-lg font-bold tracking-tight text-[#141821] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B3B6F]"
        >
          <span className="md:hidden">555</span>
          <span className="hidden md:inline">Դարձվածքներ · 555</span>
        </a>

        <nav
          aria-label="Հիմնական նավիգացիա"
          className="flex items-center gap-3.5 sm:gap-6 lg:gap-8"
        >
          {navItems.map((item) => {
            const isActive = viewMode === item.mode;
            return (
              <button
                key={item.mode}
                type="button"
                onClick={() => onChangeView(item.mode)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative inline-flex h-14 items-center text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B3B6F] ${
                  isActive
                    ? 'text-[#1B3B6F]'
                    : 'text-[#525C6E] hover:text-[#141821]'
                }`}
              >
                <span className="sm:hidden">{item.mobileLabel}</span>
                <span className="hidden sm:inline">{item.label}</span>
                {isActive && item.mode !== 'present' && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#1B3B6F]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={onPrint}
            aria-label="Տպել կամ պահպանել PDF"
            className="inline-flex h-9 sm:h-10 items-center justify-center gap-2 rounded-lg bg-[#1B3B6F] px-2.5 sm:px-4 text-xs sm:text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#142D56] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B3B6F]"
          >
            <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Տպել / PDF</span>
          </button>
        </div>
      </div>
    </header>
  );
}
