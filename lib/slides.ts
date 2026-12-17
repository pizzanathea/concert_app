import { resolveMediaUrl } from "@/lib/admin-api";

export type Slide = {
  id: string;
  variant: "center" | "split";
  eyebrow?: string;
  title: string;
  subtitle?: string;
  badgeLabel?: string;
  date?: string;
  image?: string;
};

export const CONCERT_FALLBACK_IMAGES = [
  "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1600&q=90",
  "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1600&q=90",
  "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1600&q=90",
  "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=1600&q=90",
  "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1600&q=90",
] as const;

export function pickSafeImage(raw: string | null | undefined, index: number): string {
  const resolved = resolveMediaUrl(raw);
  if (resolved) {
    return resolved;
  }
  return CONCERT_FALLBACK_IMAGES[index % CONCERT_FALLBACK_IMAGES.length];
}

export const slides: Slide[] = [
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
  {
    id: "slide-3",
    variant: "split",
    eyebrow: "Special Show",
    title: "Jon Batiste Live",
    subtitle: "Special Show · Fri, 12 Dec 2026",
    badgeLabel: "8X Grammy Award Winner",
    date: "12 Dec 2026",
    image: CONCERT_FALLBACK_IMAGES[0],
  },
  {
    id: "slide-4",
    variant: "split",
    eyebrow: "Special Show",
    title: "Ella Mai",
    subtitle: "Special Show · Sat, 13 Dec 2026",
    badgeLabel: "Grammy Winner for Best RnB Song",
    date: "13 Dec 2026",
    image: CONCERT_FALLBACK_IMAGES[1],
  },
  {
    id: "slide-5",
    variant: "split",
    eyebrow: "Special Show",
    title: "The 1975",
    subtitle: "Special Show · Sun, 14 Dec 2026",
    badgeLabel: "Headline Act",
    date: "14 Dec 2026",
    image: CONCERT_FALLBACK_IMAGES[2],
  },
];
