import { CATEGORY_LABELS } from '../data/idioms';
import type { IdiomSlide } from '../types/idiom';
import { formatSlideNumber } from '../utils/slides';
import { IdiomIllustration } from './illustrations/IdiomIllustration';

interface SlideCanvasProps {
  slide: IdiomSlide;
  total: number;
  variant?: 'stage' | 'presentation' | 'print';
}

function stripSenseNumber(text: string): string {
  return text.replace(/^\d+\.\s*/, '').trim();
}

export function SlideCanvas({
  slide,
  total,
  variant = 'stage',
}: SlideCanvasProps) {
  const slideNum = formatSlideNumber(slide.id, total);
  const totalNum = formatSlideNumber(total, total);
  const categoryLabel = CATEGORY_LABELS[slide.category];

  const containerStyle =
    variant === 'presentation'
      ? 'w-full max-w-[1160px] bg-white rounded-2xl border border-[#DCE1EA] shadow-2xl'
      : variant === 'print'
        ? 'w-full h-full bg-white rounded-xl border border-[#DCE1EA]'
        : 'w-full bg-white rounded-2xl border border-[#DCE1EA] shadow-[0_6px_24px_rgba(20,24,33,0.04)]';

  return (
    <article
      data-testid="active-slide"
      data-slide-id={slide.id}
      aria-label={`Սլայդ ${slide.id}՝ ${slide.idiom}`}
      className={`${containerStyle} overflow-hidden`}
    >
      <div className="h-1 w-full bg-[#EDF0F5]">
        <div
          className="h-full bg-[#1B3B6F] transition-[width] duration-200 ease-out"
          style={{ width: `${(slide.id / total) * 100}%` }}
        />
      </div>

      <div className="p-4 sm:p-6 lg:p-8">
        {/* Clean single-line metadata */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EDF0F5] text-xs text-[#525C6E]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-semibold text-[#1B3B6F] tabular-nums shrink-0">
              {slideNum} / {totalNum}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-[#141821] shrink-0">«{slide.letter}»</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{categoryLabel}</span>
          </div>
        </div>

        {/* Balanced layout: card first on mobile for immediate visual impact, right column on desktop */}
        <div className="mt-4 lg:mt-6 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-stretch">
          <div className="order-first lg:order-last lg:col-span-5 flex flex-col">
            <IdiomIllustration
              letter={slide.letter}
              idiom={slide.idiom}
              literalImage={slide.literalImage}
              imageSrc={slide.defaultImageSrc}
              priority={variant !== 'print'}
              interactive={variant === 'stage'}
            />
          </div>

          <div className="order-last lg:order-first lg:col-span-7 flex flex-col justify-between gap-5">
            <div>
              <h1 className="font-serif text-2xl sm:text-3xl lg:text-[2.5rem] font-bold leading-[1.18] tracking-tight text-[#141821] text-balance">
                {slide.idiom}
              </h1>

              {slide.variants && (
                <p className="mt-1.5 text-xs sm:text-sm text-[#525C6E]">
                  {slide.variants}
                </p>
              )}

              <div className="mt-4 sm:mt-5 pt-4 border-t border-[#EDF0F5]">
                <h2 className="text-xs font-semibold text-[#8C2332]">Իմաստ</h2>
                {slide.meanings.length === 1 ? (
                  <p className="mt-1.5 font-serif text-lg sm:text-2xl font-semibold text-[#141821] leading-snug">
                    {stripSenseNumber(slide.meanings[0])}
                  </p>
                ) : (
                  <ol className="mt-2 space-y-1.5">
                    {slide.meanings.map((meaning, idx) => (
                      <li
                        key={idx}
                        className="flex items-baseline gap-2 font-serif text-base sm:text-xl font-semibold text-[#141821] leading-snug"
                      >
                        <span className="font-sans text-xs font-semibold text-[#8C2332] tabular-nums shrink-0">
                          {idx + 1}.
                        </span>
                        <span>{stripSenseNumber(meaning)}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              <p className="mt-3.5 text-sm sm:text-[15.5px] text-[#2B3342] leading-[1.7] max-w-[65ch]">
                {slide.expandedExplanation}
              </p>
            </div>

            <div className="space-y-3.5">
              <blockquote className="py-3 border-y border-[#EDF0F5]">
                <p className="text-xs font-semibold text-[#1B3B6F] mb-1">Օրինակ</p>
                <p className="font-serif italic text-[15px] sm:text-base text-[#1D2432] leading-relaxed">
                  «{slide.example}»
                </p>
              </blockquote>

              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs sm:text-sm text-[#525C6E]">
                <span className="font-semibold text-[#141821]">Հոմանիշներ՝</span>
                {slide.synonyms.map((syn, idx) => (
                  <span key={`${syn}-${idx}`} className="inline-flex items-center gap-2">
                    <span>{syn}</span>
                    {idx < slide.synonyms.length - 1 && <span aria-hidden="true">·</span>}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
