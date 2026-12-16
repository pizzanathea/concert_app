import type { ReactNode } from "react";

export function estimateReadMinutes(content: string): number {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function formatArticleDate(
  iso: string | null | undefined,
  locale: "en-US" | "id-ID" = "en-US"
): string {
  if (!iso) return locale === "id-ID" ? "Belum tayang" : "Unpublished";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

export function slugifyClient(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 220);
}

export type ArticleHeading = {
  id: string;
  number: string;
  text: string;
};

export function extractArticleHeadings(content: string): ArticleHeading[] {
  const blocks = content
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  const headings: ArticleHeading[] = [];
  let seq = 0;
  for (const block of blocks) {
    if (block.startsWith("## ")) {
      seq += 1;
      const text = block.slice(3).trim();
      const baseId = slugifyClient(text) || `section-${seq}`;
      headings.push({
        id: `${baseId}-${seq}`,
        number: String(seq).padStart(2, "0"),
        text,
      });
    }
  }
  return headings;
}

export function ArticleContentRenderer({
  content,
  editorial = false,
}: {
  content: string;
  editorial?: boolean;
}) {
  const blocks = content
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  let sectionSeq = 0;
  let seenFirstParagraph = false;

  const elements: ReactNode[] = blocks.map((block, idx) => {
    if (block.startsWith("### ")) {
      return (
        <h3
          key={idx}
          className="mt-8 text-lg font-extrabold tracking-tight text-neutral-950 md:text-xl"
        >
          {block.slice(4).trim()}
        </h3>
      );
    }

    if (block.startsWith("## ")) {
      sectionSeq += 1;
      const headingText = block.slice(3).trim();
      const anchorId = `${slugifyClient(headingText) || `section-${sectionSeq}`}-${sectionSeq}`;
      const numLabel = String(sectionSeq).padStart(2, "0");

      if (editorial) {
        return (
          <div
            key={idx}
            id={anchorId}
            className="mt-12 scroll-mt-28 border-t border-black/15 pt-7"
          >
            <span className="block font-mono text-[11px] font-bold tracking-[0.26em] text-amber-700">
              SECTION {numLabel}
            </span>
            <h2 className="mt-2 text-2xl font-black leading-tight tracking-[-0.03em] text-neutral-950 md:text-[28px]">
              {headingText}
            </h2>
          </div>
        );
      }

      return (
        <h2
          key={idx}
          id={anchorId}
          className="mt-9 text-xl font-black tracking-tight text-neutral-950 md:text-2xl"
        >
          {headingText}
        </h2>
      );
    }

    if (block.startsWith("> ")) {
      const quoteText = block
        .split("\n")
        .map((line) => line.replace(/^>\s?/, "").trim())
        .join(" ");

      if (editorial) {
        return (
          <blockquote
            key={idx}
            className="my-10 border-y border-black/15 py-7 pl-5 pr-2 md:py-8 md:pl-8"
          >
            <span
              aria-hidden="true"
              className="block font-serif text-5xl leading-none text-amber-600"
            >
              &ldquo;
            </span>
            <p className="-mt-3 text-xl font-semibold leading-snug tracking-[-0.02em] text-neutral-950 md:text-2xl">
              {quoteText}
            </p>
          </blockquote>
        );
      }

      return (
        <blockquote
          key={idx}
          className="my-7 border-l-2 border-amber-500 bg-[#f0ece3] px-5 py-4 text-base font-medium italic leading-7 text-neutral-800 md:px-6 md:text-lg"
        >
          &ldquo;{quoteText}&rdquo;
        </blockquote>
      );
    }

    const lines = block.split("\n").map((l) => l.trim());
    if (lines.every((l) => l.startsWith("- ") || l.startsWith("* "))) {
      return (
        <ul
          key={idx}
          className={
            editorial
              ? "my-7 divide-y divide-black/10 border-y border-black/10 bg-white/60"
              : "my-5 space-y-2.5 pl-1"
          }
        >
          {lines.map((line, li) => (
            <li
              key={li}
              className={
                editorial
                  ? "flex items-start gap-4 px-5 py-4 text-[15px] leading-7 text-neutral-800 md:text-base"
                  : "flex items-start gap-3 text-[15px] leading-7 text-neutral-700 md:text-base"
              }
            >
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 bg-amber-600" />
              <span>{line.slice(2).trim()}</span>
            </li>
          ))}
        </ul>
      );
    }

    const isLead = editorial && !seenFirstParagraph;
    seenFirstParagraph = true;

    if (isLead) {
      return (
        <p
          key={idx}
          className="my-6 whitespace-pre-line text-[17px] leading-[1.85] text-neutral-800 first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-5xl first-letter:font-black first-letter:leading-[0.85] first-letter:text-black md:text-[18px]"
        >
          {block}
        </p>
      );
    }

    return (
      <p
        key={idx}
        className="my-6 whitespace-pre-line text-[15.5px] leading-[1.85] text-neutral-700 md:text-[16.5px]"
      >
        {block}
      </p>
    );
  });

  return <div>{elements}</div>;
}
