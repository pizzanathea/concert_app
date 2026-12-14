"use client";

import { useEffect, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import BrandText from "@/app/components/ui/BrandText";
import ScrambledText from "@/app/components/ui/ScrambledText";
import { fetchAdminEvents, fetchArtists, resolveMediaUrl, type AdminArtist } from "@/lib/admin-api";

type LineupArtist = {
  id?: number;
  name: string;
  genre?: string | null;
  origin?: string | null;
  description?: string | null;
  photo?: string | null;
  instagram_url?: string | null;
  spotify_url?: string | null;
};

type LineupDay = {
  id: number;
  weekday: string;
  date: string;
  year: string;
  eventTitle?: string;
  artists: LineupArtist[];
};

const fallbackDays: LineupDay[] = [
  {
    id: 1,
    weekday: "FRIDAY",
    date: "12 DEC",
    year: "2026",
    artists: [{ name: "Jon Batiste", genre: "Jazz · Soul", origin: "New Orleans, USA" }],
  },
  {
    id: 2,
    weekday: "SATURDAY",
    date: "13 DEC",
    year: "2026",
    artists: [
      { name: "Ella Mai", genre: "R&B", origin: "London, UK" },
      { name: "The 1975", genre: "Indie Rock", origin: "Manchester, UK" },
    ],
  },
  {
    id: 3,
    weekday: "SUNDAY",
    date: "14 DEC",
    year: "2026",
    artists: [{ name: "wave to earth", genre: "Indie Pop", origin: "Seoul, South Korea" }],
  },
];

function toLineupArtist(a: AdminArtist): LineupArtist {
  return {
    id: a.id,
    name: a.name,
    genre: a.genre ?? null,
    origin: a.origin ?? null,
    description: a.description ?? null,
    photo: a.photo ?? null,
    instagram_url: a.instagram_url ?? null,
    spotify_url: a.spotify_url ?? null,
  };
}

const WEEKDAYS = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

function formatEventDay(isoDate: string) {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) {
    return { weekday: "CONCERT", date: isoDate.slice(0, 10), year: "" };
  }
  return {
    weekday: WEEKDAYS[d.getUTCDay()] ?? "CONCERT",
    date: `${String(d.getUTCDate()).padStart(2, "0")} ${MONTHS[d.getUTCMonth()] ?? ""}`,
    year: String(d.getUTCFullYear()),
  };
}

export default function LineupPage() {
  const [lineupDays, setLineupDays] = useState<LineupDay[]>(fallbackDays);
  const [activeDay, setActiveDay] = useState<number>(fallbackDays[0].id);
  const { scrollY } = useScroll();
  const backgroundTextX = useTransform(scrollY, [0, 1100], [0, -420]);

  useEffect(() => {
    let mounted = true;
    void Promise.all([fetchAdminEvents(), fetchArtists()])
      .then(([events, artists]) => {
        if (!mounted || events.length === 0) return;
        const allArtists = artists.map(toLineupArtist);
        const byId = new Map(allArtists.map((a) => [a.id, a]));
        const mapped: LineupDay[] = events.map((ev) => {
          const info = formatEventDay(ev.event_date);
          const evArtists = (ev.artists ?? []).map((a) => byId.get(a.id) ?? toLineupArtist(a));
          return {
            id: ev.id,
            weekday: info.weekday,
            date: info.date,
            year: info.year,
            eventTitle: ev.title,
            artists: evArtists.length > 0 ? evArtists : allArtists,
          };
        });
        setLineupDays(mapped);
        setActiveDay(mapped[0].id);
      })
      .catch(() => {
        // Keep fallback static lineup if backend is unreachable.
      });
    return () => {
      mounted = false;
    };
  }, []);

  const currentDay = lineupDays.find((day) => day.id === activeDay) ?? lineupDays[0];

  return (
    <main className="min-h-screen overflow-hidden bg-[#f7f5f0] text-black">
      <section className="relative isolate flex min-h-[calc(100svh+12rem)] flex-col justify-start overflow-hidden bg-[#080706] px-6 pb-16 pt-32 text-white md:min-h-[calc(100svh+18rem)] md:px-10 md:pb-24 md:pt-40 lg:px-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_78%_38%,rgba(245,158,11,0.2),transparent_35%),radial-gradient(ellipse_at_12%_90%,rgba(180,83,9,0.15),transparent_42%),linear-gradient(115deg,#080706_25%,#120d07_100%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 top-[18%] h-72 w-72 rounded-full bg-amber-300/[0.08] blur-[90px] md:right-[12%] md:top-[10%] md:h-[28rem] md:w-[28rem]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 top-[33%] h-32 w-56 rotate-[-28deg] rounded-[45%] bg-orange-500/[0.12] blur-[55px] md:right-[17%] md:top-[27%] md:h-52 md:w-80"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-[22rem] bg-[linear-gradient(to_bottom,transparent_0%,rgba(8,7,6,0.12)_18%,rgba(247,245,240,0.58)_72%,#f7f5f0_100%)] md:h-[28rem]"
        />
        <motion.div
          aria-hidden="true"
          style={{ x: backgroundTextX }}
          className="pointer-events-none absolute left-[-24%] top-[22%] z-0 w-max whitespace-nowrap text-[24vw] font-black uppercase leading-none tracking-[-0.09em] text-white/[0.055] md:top-[19%] md:text-[19vw]"
        >
          ARTIST LINEUP&nbsp;&nbsp;&nbsp;ARTIST LINEUP
        </motion.div>

        <div className="relative z-10 mx-auto w-full max-w-7xl">
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mb-8 flex items-center gap-3 text-[10px] font-medium uppercase tracking-[0.35em] text-amber-300"
          >
            <span className="h-px w-8 bg-amber-300" />
            <BrandText text="Z FEST" tone="on-dark" />
            <span>/ ARTISTS LINEUP</span>
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 42 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 max-w-5xl text-[19vw] font-black uppercase leading-[0.77] tracking-[-0.085em] sm:text-[16vw] md:text-[13vw] lg:text-[11vw]"
          >
            ARTIST
            <br />
            <span className="ml-[8vw] text-amber-400">LINEUP.</span>
          </motion.h1>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="mt-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end"
          >
            <p className="max-w-md text-sm leading-7 text-white/55 md:text-base">
              Choose a concert date and meet the artists taking the stage.
            </p>
            <span className="text-[9px] font-medium uppercase tracking-[0.28em] text-white/35">
              {currentDay.eventTitle ?? "Jakarta Live"}
            </span>
          </motion.div>
        </div>
      </section>

      <section className="px-6 py-16 md:px-10 md:py-24 lg:px-16 lg:py-28">
        <div className="mx-auto max-w-7xl">
          <div className="mb-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="mb-3 text-[9px] font-semibold uppercase tracking-[0.3em] text-amber-700">
                Find your day
              </p>
              <h2 className="text-3xl font-semibold uppercase tracking-[-0.06em] md:text-5xl">
                Choose a date.
              </h2>
            </div>
            <p className="text-[9px] font-medium uppercase tracking-[0.24em] text-black/40">
              Live festival schedule
            </p>
          </div>

          <div
            role="group"
            aria-label="Choose a festival day"
            className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-4"
          >
            {lineupDays.map((day) => {
              const isActive = currentDay.id === day.id;

              return (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => setActiveDay(day.id)}
                  aria-pressed={isActive}
                  className={`group relative min-h-28 overflow-hidden rounded-2xl px-3 py-5 text-left transition-all duration-300 sm:min-h-36 sm:px-7 sm:py-7 ${
                    isActive
                      ? "bg-black text-white shadow-[0_18px_45px_rgba(0,0,0,0.14)]"
                      : "bg-white/70 text-black/55 hover:-translate-y-1 hover:bg-white hover:text-black"
                  }`}
                >
                  <span
                    className={`block text-[8px] font-semibold uppercase tracking-[0.2em] sm:text-[10px] sm:tracking-[0.28em] ${
                      isActive ? "text-amber-300" : "text-black/40"
                    }`}
                  >
                    {day.weekday}
                  </span>
                  <span className="mt-2 block text-2xl font-black tracking-[-0.06em] sm:mt-3 sm:text-4xl">
                    {day.date}
                  </span>
                  {day.eventTitle && (
                    <span className={`mt-1 block truncate text-xs ${isActive ? "text-white/70" : "text-black/45"}`}>
                      {day.eventTitle}
                    </span>
                  )}
                  {isActive && (
                    <motion.span
                      layoutId="lineup-active-day"
                      className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-amber-400/20 blur-2xl"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-8 flex items-center justify-between">
            <p className="text-[9px] font-semibold uppercase tracking-[0.28em] text-black/40">
              {currentDay.weekday} · {currentDay.date} {currentDay.year}
            </p>
            <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-black/40">
              {String(currentDay.artists.length).padStart(2, "0")} ARTIST
              {currentDay.artists.length === 1 ? "" : "S"}
            </p>
          </div>

          <motion.div
            key={currentDay.id}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28 }}
            className="mt-2 space-y-2"
          >
            {currentDay.artists.length === 0 ? (
              <div className="rounded-2xl bg-white/70 px-6 py-12 text-center text-sm text-black/50">
                Lineup artis untuk konser ini akan segera diumumkan.
              </div>
            ) : (
              currentDay.artists.map((artist, index) => {
                const photoUrl = resolveMediaUrl(artist.photo);
                const metaParts = [artist.genre, artist.origin].filter(Boolean);
                return (
                  <motion.div
                    key={`${currentDay.id}-${artist.id ?? artist.name}`}
                    initial={{ opacity: 0, x: -18 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.08, duration: 0.35 }}
                    className={`group relative flex min-h-36 flex-col justify-between gap-5 overflow-hidden rounded-2xl px-5 py-7 sm:min-h-48 sm:flex-row sm:items-center sm:gap-8 sm:px-10 sm:py-10 ${
                      index % 2 === 0 ? "bg-white/70" : "bg-[#efebe2]"
                    }`}
                  >
                    <div className="relative z-10 flex min-w-0 flex-1 items-start gap-4 sm:items-center sm:gap-7">
                      <span className="w-8 shrink-0 pt-2 text-[9px] font-semibold tracking-[0.18em] text-amber-700 sm:w-12 sm:pt-0 sm:text-xs">
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      {photoUrl && (
                        <div className="hidden h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-black grayscale transition-all duration-300 group-hover:grayscale-0 sm:block md:h-24 md:w-24">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photoUrl}
                            alt={artist.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        {metaParts.length > 0 && (
                          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.24em] text-amber-700">
                            {metaParts.join(" · ")}
                          </p>
                        )}
                        <h3 className="text-[clamp(1.9rem,6.5vw,5rem)] font-black uppercase leading-[0.9] tracking-[-0.075em] transition-transform duration-300 group-hover:translate-x-2">
                          <ScrambledText
                            className="inline-block"
                            effect="scramble"
                            radius={110}
                            strength={1}
                            trail={0.25}
                            duration={0.35}
                            speed={1}
                            scrambleChars=".:"
                            scrambleColor="#d97706"
                            clickBurst
                            intro
                          >
                            {artist.name}
                          </ScrambledText>
                        </h3>
                        {artist.description && (
                          <p className="mt-2.5 max-w-xl line-clamp-2 text-xs leading-relaxed text-black/60 sm:text-sm">
                            {artist.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="relative z-10 flex shrink-0 items-center gap-4 pl-12 sm:pl-0">
                      {artist.instagram_url && (
                        <a
                          href={artist.instagram_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 border-b border-black/25 pb-0.5 text-[11px] font-bold uppercase tracking-[0.16em] text-black/70 transition-colors hover:border-amber-600 hover:text-amber-700"
                        >
                          Instagram
                          <ArrowUpRight size={12} />
                        </a>
                      )}
                      {artist.spotify_url && (
                        <a
                          href={artist.spotify_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 border-b border-black/25 pb-0.5 text-[11px] font-bold uppercase tracking-[0.16em] text-black/70 transition-colors hover:border-emerald-700 hover:text-emerald-700"
                        >
                          Spotify
                          <ArrowUpRight size={12} />
                        </a>
                      )}
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 shrink-0 rounded-full bg-amber-400 transition-shadow duration-300 group-hover:shadow-[0_0_18px_rgba(251,191,36,0.8)] sm:h-3 sm:w-3"
                      />
                    </div>
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute -right-10 top-1/2 h-40 w-56 -translate-y-1/2 rounded-[45%] blur-[55px] ${
                        index % 2 === 0 ? "bg-amber-300/20" : "bg-orange-400/15"
                      }`}
                    />
                  </motion.div>
                );
              })
            )}
          </motion.div>
        </div>
      </section>
    </main>
  );
}
