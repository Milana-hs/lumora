import type { LucideIcon } from "lucide-react";

interface PosterFrameProps {
  src?: string | null;
  alt: string;
  seed: string;
  /** Subject keywords (e.g. department name, event type) used to pick a topically relevant placeholder photo. */
  category?: string;
  icon: LucideIcon;
  className?: string;
  iconClassName?: string;
}

function hashSeed(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

// LoremFlickr's match-all ("/all") mode plus 3+ tags very often has no photo
// to match and silently falls back to the same generic default image for
// everyone. Two tags (or fewer) in the default any-match mode reliably finds
// a real, on-topic photo instead.
function tagsFromCategory(category: string): string {
  const words = category
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);
  return (words.length ? words : ["college", "campus"]).map(encodeURIComponent).join(",");
}

/**
 * Rounded media frame: renders the real image when one exists. Otherwise falls
 * back to a topically relevant stock photo (locked to the seed, so a given
 * card keeps the same image across renders) until real content is uploaded
 * via the admin panel.
 */
export default function PosterFrame({ src, alt, seed, category, icon: Icon, className = "", iconClassName = "" }: PosterFrameProps) {
  const isPlaceholder = !src;
  const tags = tagsFromCategory(category || "college campus");
  const lock = hashSeed(seed) % 100000;
  const resolvedSrc = src || `https://loremflickr.com/900/600/${tags}?lock=${lock}`;

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={resolvedSrc}
        alt={alt}
        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
      />
      <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/5 to-transparent" />
      {isPlaceholder && (
        <Icon
          className={`absolute bottom-3 right-3 h-9 w-9 text-white drop-shadow-[0_4px_14px_rgba(0,0,0,0.5)] ${iconClassName}`}
          strokeWidth={1.75}
        />
      )}
    </div>
  );
}
