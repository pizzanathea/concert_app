"use client";

import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { WheelGesturesPlugin } from "embla-carousel-wheel-gestures";
import {
  pickSafeImage,
  slides as fallbackSlides,
  type Slide,
} from "@/lib/slides";
import { fetchAdminEvents, fetchArtists } from "@/lib/admin-api";
import SlideItem from "./SlideItem";
import SlideIndicator from "./SlideIndicator";
import SlideNavArrow from "./SlideNavArrow";
import FollowButton from "./FollowButton";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function formatShortDate(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate.slice(0, 10);
  return `${String(d.getUTCDate()).padStart(2, "0")} ${MONTHS[d.getUTCMonth()] ?? ""} ${d.getUTCFullYear()}`;
}

export default function HeroSlider() {
  const [slides, setSlides] = useState<Slide[]>(fallbackSlides);
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true }, [
    Autoplay({ delay: 6000, stopOnInteraction: false }),
    WheelGesturesPlugin(),
  ]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    let mounted = true;
    void Promise.all([fetchAdminEvents(), fetchArtists()])
      .then(([events, artists]) => {
        if (!mounted || (events.length === 0 && artists.length === 0)) return;

        const dynamicSlides: Slide[] = [
          {
            id: "slide-1",
            variant: "center",
            title: "1st Edition",
            subtitle: "Explore More",
          },
          {
            id: "slide-2",
            variant: "center",
            title: "Z FEST 2026",
            subtitle: "First Edition of Z Fest",
          },
        ];

        events.slice(0, 3).forEach((ev, idx) => {
          const lineupNames = (ev.artists ?? []).map((a) => a.name).join(" · ");
          dynamicSlides.push({
            id: `event-${ev.id}`,
            variant: "split",
            eyebrow: "Special Show",
            title: ev.title,
            subtitle: `${ev.location} · ${formatShortDate(ev.event_date)}`,
            badgeLabel: lineupNames || (ev.sales_status === "open" ? "Tickets On Sale" : "Z Fest Live"),
            date: formatShortDate(ev.event_date),
            image: pickSafeImage(ev.image, idx),
          });
        });

        artists.slice(0, 2).forEach((artist, idx) => {
          const badge = [artist.genre, artist.origin].filter(Boolean).join(" · ") || "Official Lineup";
          dynamicSlides.push({
            id: `artist-${artist.id}`,
            variant: "split",
            eyebrow: "Featured Artist",
            title: artist.name,
            subtitle: artist.description?.trim() || "Performing Live at Z Fest 2026",
            badgeLabel: badge,
            image: pickSafeImage(artist.photo, idx + 3),
          });
        });

        setSlides(dynamicSlides);
      })
      .catch(() => {
        // Keep clean fallback slides when backend is unreachable
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    emblaApi?.reInit();
  }, [emblaApi, slides]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setActiveIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, onSelect]);

  const scrollTo = useCallback(
    (index: number) => emblaApi && emblaApi.scrollTo(index),
    [emblaApi],
  );
  const scrollPrev = useCallback(
    () => emblaApi && emblaApi.scrollPrev(),
    [emblaApi],
  );
  const scrollNext = useCallback(
    () => emblaApi && emblaApi.scrollNext(),
    [emblaApi],
  );

  return (
    <section className="relative h-[calc(100vh-80px)] w-full overflow-hidden">
      <div className="h-full overflow-hidden" ref={emblaRef}>
        <div className="flex h-full">
          {slides.map((slide) => (
            <div
              key={slide.id}
              className="relative h-full min-w-0 flex-[0_0_100%]"
            >
              <SlideItem slide={slide} />
            </div>
          ))}
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-8 flex items-center justify-between px-6 md:px-16">
        <SlideNavArrow onPrev={scrollPrev} onNext={scrollNext} />
        <SlideIndicator
          count={slides.length}
          activeIndex={activeIndex}
          onSelect={scrollTo}
        />
        <FollowButton />
      </div>
    </section>
  );
}
