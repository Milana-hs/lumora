"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ArrowRight } from "lucide-react";
import type { EventRow } from "@/types/db";
import PosterFrame from "./PosterFrame";
import { EVENT_TYPE_ICONS } from "@/lib/event-visuals";

const AUTO_ADVANCE_MS = 5000;

export default function FeaturedEventsSlider({ events }: { events: EventRow[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const isFirstRender = useRef(true);

  const active = events[activeIndex];

  useEffect(() => {
    if (events.length < 2) return;
    const interval = setInterval(() => {
      setActiveIndex((i) => (i + 1) % events.length);
    }, AUTO_ADVANCE_MS);
    return () => clearInterval(interval);
  }, [events.length]);

  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;

    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { clipPath: "polygon(0% 0%, 0% 0%, 0% 100%, 0% 100%)" },
        { clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)", duration: 0.8, ease: "power3.out" }
      );
    });

    return () => ctx.revert();
  }, [activeIndex]);

  if (events.length === 0) return null;

  return (
    <div className="grid items-stretch gap-6 md:grid-cols-[0.9fr_1.5fr]">
      <div className="premium-card flex gap-1 overflow-x-auto p-2 md:flex-col md:overflow-visible">
        {events.map((event, i) => (
          <button
            key={event.id}
            onClick={() => setActiveIndex(i)}
            className={`shrink-0 whitespace-nowrap rounded-2xl px-4 py-3 text-left transition-colors md:whitespace-normal ${
              i === activeIndex ? "bg-white text-black shadow-lg shadow-black/20" : "text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-300"
            }`}
          >
            <span className="text-sm font-semibold">{event.name}</span>
          </button>
        ))}
      </div>

      <div
        ref={panelRef}
        className="premium-card relative flex min-h-[340px] flex-col justify-end overflow-hidden p-8 sm:p-10"
      >
        <PosterFrame
          src={active.image_path}
          alt={active.name}
          seed={active.id}
          category={active.department}
          icon={EVENT_TYPE_ICONS[active.event_type]}
          className="absolute inset-0"
          iconClassName="h-16 w-16"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/45 to-black/10" />
        <div className="relative">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-primary">{active.department}</span>
        <h3 className="mt-3 text-3xl font-black leading-tight text-white sm:text-5xl">{active.name}</h3>
        {active.description && (
          <p className="mt-4 max-w-md line-clamp-2 text-sm leading-6 text-zinc-300">{active.description}</p>
        )}
        <div className="mt-5 flex flex-wrap gap-3 text-xs font-medium text-zinc-400">
          {active.event_date && <span>{active.event_date}</span>}
          {active.venue && <span>{active.venue}</span>}
        </div>
        <Link
          href={`/events/${active.id}`}
          className="secondary-button mt-7 w-fit"
        >
          View Details <ArrowRight className="h-4 w-4" />
        </Link>
        </div>
      </div>
    </div>
  );
}
