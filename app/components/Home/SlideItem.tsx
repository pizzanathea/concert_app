import type { Slide } from "@/lib/slides";
import BrandText from "@/app/components/ui/BrandText";

export default function SlideItem({ slide }: { slide: Slide }) {
  if (slide.variant === "center") {
    return (
      <div className="flex h-full flex-col items-center justify-center text-center">
        {slide.subtitle && (
          <p className="mb-4 text-xs uppercase tracking-[0.3em] text-white/60">
            {slide.subtitle}
          </p>
        )}
        <h1 className="text-5xl font-bold leading-tight text-white md:text-7xl">
          <BrandText text={slide.title} tone="on-dark" />
        </h1>
      </div>
    );
  }

  // variant: split
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6 px-6 pb-24 pt-4 md:flex-row md:items-center md:justify-between md:gap-12 md:px-16 md:pb-20">
      <div className="max-w-lg text-center md:text-left">
        {slide.eyebrow && (
          <p className="mb-3 text-xs uppercase tracking-[0.3em] text-white/60">
            <BrandText text={slide.eyebrow} tone="on-dark" />
          </p>
        )}
        {slide.badgeLabel && (
          <span className="mb-4 inline-block rounded-full border border-amber-400/40 px-3 py-1 text-[11px] uppercase tracking-wide text-amber-300">
            {slide.badgeLabel}
          </span>
        )}
        <h2 className="text-4xl font-extrabold text-white md:text-6xl">
          <BrandText text={slide.title} tone="on-dark" />
        </h2>
        {slide.subtitle && (
          <p className="mt-2 text-sm text-white/70">{slide.subtitle}</p>
        )}
      </div>

      {slide.image && (
        <div className="relative h-[44vh] min-h-[300px] w-full max-w-[360px] flex-shrink-0 overflow-hidden rounded-2xl border border-white/10 shadow-2xl grayscale transition-all duration-500 hover:grayscale-0 md:h-[72vh] md:max-h-[680px] md:w-[48vw] md:max-w-[760px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={slide.image}
            alt={slide.title}
            className="h-full w-full object-cover"
          />
        </div>
      )}
    </div>
  );
}
