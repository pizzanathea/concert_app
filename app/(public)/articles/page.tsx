"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowUpRight, Clock, FileText, Search } from "lucide-react";
import BrandText from "@/app/components/ui/BrandText";
import { fetchPublicArticles, resolveMediaUrl, type Article } from "@/lib/admin-api";
import { estimateReadMinutes, formatArticleDate } from "@/lib/article-content";
import { CONCERT_FALLBACK_IMAGES } from "@/lib/slides";

export default function ArticlesPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const { scrollY } = useScroll();
  const backgroundTextX = useTransform(scrollY, [0, 1100], [0, -380]);

  useEffect(() => {
    let mounted = true;
    void fetchPublicArticles()
      .then((list) => {
        if (mounted) setArticles(list);
      })
      .catch(() => {
        if (mounted) setArticles([]);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(articles.map((a) => a.category).filter(Boolean)));
    return ["All", ...unique];
  }, [articles]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((a) => {
      if (activeCategory !== "All" && a.category !== activeCategory) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        (a.excerpt ?? "").toLowerCase().includes(q) ||
        a.author_name.toLowerCase().includes(q)
      );
    });
  }, [articles, activeCategory, query]);

  const featured = filtered[0] ?? null;
  const rest = filtered.slice(1);

  return (
    <div className="min-h-screen overflow-hidden bg-[#f7f5f0] text-black">
      {/* Dark Editorial Hero */}
      <section className="relative isolate flex min-h-[70svh] flex-col justify-end overflow-hidden bg-[#080706] px-6 pb-20 pt-32 text-white md:min-h-[78svh] md:px-10 md:pb-24 md:pt-40 lg:px-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_80%_30%,rgba(245,158,11,0.22),transparent_38%),radial-gradient(ellipse_at_12%_90%,rgba(180,83,9,0.16),transparent_42%),linear-gradient(125deg,#080706_25%,#140e07_100%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-40 bg-[linear-gradient(to_bottom,transparent_0%,rgba(8,7,6,0.18)_25%,rgba(247,245,240,0.72)_78%,#f7f5f0_100%)] md:h-52"
        />
        <motion.div
          aria-hidden="true"
          style={{ x: backgroundTextX }}
          className="pointer-events-none absolute left-[-18%] top-[24%] z-0 w-max whitespace-nowrap text-[22vw] font-black uppercase leading-none tracking-[-0.09em] text-white/[0.045] md:text-[17vw]"
        >
          Z FEST ARTICLES&nbsp;&nbsp;&nbsp;STORIES &amp; NEWS
        </motion.div>

        <div className="relative z-10 mx-auto w-full max-w-7xl">
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="mb-7 flex items-center gap-3 text-[10px] font-medium uppercase tracking-[0.35em] text-amber-300"
          >
            <span className="h-px w-8 bg-amber-300" />
            <BrandText text="Z FEST" tone="on-dark" />
            <span>/ EDITORIAL &amp; NEWS</span>
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 36 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-5xl text-[17vw] font-black uppercase leading-[0.8] tracking-[-0.08em] sm:text-[14vw] md:text-[11vw] lg:text-[9.5vw]"
          >
            FESTIVAL
            <br />
            <span className="ml-[6vw] text-amber-400">ARTICLES.</span>
          </motion.h1>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.55 }}
            className="mt-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
          >
            <p className="max-w-md text-sm leading-7 text-white/60 md:text-base">
              Lineup announcements, backstage stories, festival guides, and the latest dispatches
              from Z FEST.
            </p>
            <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-white/40">
              {String(articles.length).padStart(2, "0")} PUBLISHED STORIES
            </span>
          </motion.div>
        </div>
      </section>

      {/* Articles Directory */}
      <section className="px-6 py-12 md:px-10 md:py-16 lg:px-16">
        <div className="mx-auto max-w-7xl">
          {/* Category Filter + Search Bar */}
          <div className="mb-10 flex flex-col justify-between gap-5 border-b border-black/10 pb-6 md:flex-row md:items-end">
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const active = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`border px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.16em] transition-colors ${
                      active
                        ? "border-black bg-black text-amber-400"
                        : "border-black/15 bg-white/70 text-black/65 hover:border-black hover:text-black"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full md:w-72">
              <Search
                size={14}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-black/40"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search articles..."
                className="w-full border border-black/15 bg-white py-2.5 pl-9 pr-4 text-xs font-medium text-black outline-none transition-colors focus:border-amber-600"
              />
            </div>
          </div>

          {loading ? (
            <div className="py-20 text-center text-xs font-semibold uppercase tracking-[0.2em] text-black/45">
              Loading latest stories...
            </div>
          ) : !featured ? (
            <div className="border border-black/10 bg-white/70 px-6 py-16 text-center">
              <FileText size={28} className="mx-auto mb-3 text-black/35" />
              <p className="text-sm font-bold text-black/70">No matching articles found.</p>
              <p className="mt-1 text-xs text-black/45">
                Try switching categories or using a different keyword.
              </p>
            </div>
          ) : (
            <div className="space-y-12">
              {/* Featured Lead Article */}
              <Link
                href={`/articles/${featured.slug}`}
                className="group grid overflow-hidden border border-black/10 bg-white transition-colors hover:border-black/30 lg:grid-cols-12"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-black lg:col-span-7 lg:aspect-auto lg:min-h-[380px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolveMediaUrl(featured.cover_image) ?? CONCERT_FALLBACK_IMAGES[0]}
                    alt={featured.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <span className="absolute left-5 top-5 bg-[#0B0B0B] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-amber-400">
                    Featured · {featured.category}
                  </span>
                </div>

                <div className="flex flex-col justify-between p-6 md:p-10 lg:col-span-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] uppercase tracking-[0.18em] text-black/50">
                      <span>{formatArticleDate(featured.published_at ?? featured.created_at)}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock size={11} />
                        {estimateReadMinutes(featured.content)} min read
                      </span>
                    </div>

                    <h2 className="mt-4 text-2xl font-black leading-[1.1] tracking-[-0.03em] text-black transition-colors group-hover:text-amber-700 md:text-3xl">
                      {featured.title}
                    </h2>

                    {featured.excerpt && (
                      <p className="mt-4 line-clamp-4 text-sm leading-7 text-black/65">
                        {featured.excerpt}
                      </p>
                    )}
                  </div>

                  <div className="mt-8 flex items-center justify-between border-t border-black/10 pt-5">
                    <span className="text-xs font-semibold text-black/55">
                      {featured.author_name}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-[0.16em] text-black group-hover:text-amber-700">
                      Read Article
                      <ArrowUpRight
                        size={15}
                        className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      />
                    </span>
                  </div>
                </div>
              </Link>

              {/* Remaining Editorial Grid */}
              {rest.length > 0 && (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {rest.map((article, idx) => {
                    const img =
                      resolveMediaUrl(article.cover_image) ??
                      CONCERT_FALLBACK_IMAGES[(idx + 1) % CONCERT_FALLBACK_IMAGES.length];
                    return (
                      <Link
                        key={article.id}
                        href={`/articles/${article.slug}`}
                        className="group flex flex-col overflow-hidden border border-black/10 bg-white transition-colors hover:border-black/35"
                      >
                        <div className="relative aspect-[16/10] overflow-hidden bg-black">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={img}
                            alt={article.title}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                          />
                          <span className="absolute left-4 top-4 bg-[#0B0B0B]/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400">
                            {article.category}
                          </span>
                        </div>

                        <div className="flex flex-1 flex-col justify-between p-6">
                          <div>
                            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-black/45">
                              <span>
                                {formatArticleDate(article.published_at ?? article.created_at)}
                              </span>
                              <span>·</span>
                              <span>{estimateReadMinutes(article.content)} min</span>
                            </div>

                            <h3 className="mt-3 text-lg font-black leading-snug tracking-[-0.02em] text-black transition-colors group-hover:text-amber-700">
                              {article.title}
                            </h3>

                            {article.excerpt && (
                              <p className="mt-2.5 line-clamp-3 text-xs leading-6 text-black/60">
                                {article.excerpt}
                              </p>
                            )}
                          </div>

                          <div className="mt-6 flex items-center justify-between border-t border-black/10 pt-4 text-[11px]">
                            <span className="font-medium text-black/50">{article.author_name}</span>
                            <span className="inline-flex items-center gap-1 font-extrabold uppercase tracking-[0.14em] text-black group-hover:text-amber-700">
                              Read
                              <ArrowUpRight size={13} />
                            </span>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
