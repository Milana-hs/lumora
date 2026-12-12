"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import type { EventRow, EventType } from "@/types/db";
import Reveal from "@/components/site/Reveal";
import TiltCard from "@/components/site/TiltCard";
import PosterFrame from "@/components/site/PosterFrame";
import { EVENT_TYPE_ICONS } from "@/lib/event-visuals";

const EVENT_TYPES: { value: EventType | "all"; label: string }[] = [
  { value: "all", label: "All Types" },
  { value: "competition", label: "Competition" },
  { value: "workshop", label: "Workshop" },
  { value: "panel", label: "Panel/Talk" },
  { value: "online", label: "Online" },
  { value: "pass", label: "Delegate Pass" },
];

export default function EventsPage() {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("all");
  const [eventType, setEventType] = useState<string>("all");

  useEffect(() => {
    fetch("/api/events")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setEvents(json.data as EventRow[]);
        setLoading(false);
      });
  }, []);

  const departments = useMemo(
    () => [...new Set(events.map((e) => e.department))].sort(),
    [events]
  );

  const filtered = useMemo(() => {
    const term = search.toLowerCase();
    return events.filter((event) => {
      const matchesSearch = !term || event.name.toLowerCase().includes(term) || event.department.toLowerCase().includes(term);
      const matchesDept = department === "all" || event.department === department;
      const matchesType = eventType === "all" || event.event_type === eventType;
      return matchesSearch && matchesDept && matchesType;
    });
  }, [events, search, department, eventType]);

  return (
    <div className="min-h-screen pb-20 pt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <span className="section-kicker">Lumora Lineup</span>
        <h1 className="section-title mb-4">Events</h1>
        <p className="section-copy mb-8">Browse every competition, workshop, and session across all departments.</p>

        <div className="premium-card mb-8 space-y-4 p-4 sm:p-5">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 h-5 w-5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search events by name or department..."
              className="field-control h-14 pl-12 text-base"
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="field-control w-auto! min-w-40 py-2.5 text-sm"
            >
              <option value="all">All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
            <select
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              className="field-control w-auto! min-w-36 py-2.5 text-sm"
            >
              {EVENT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-24 text-zinc-500">Loading events...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-24 text-zinc-500">No events match your filters.</div>
        ) : (
          <>
            <p className="text-sm text-zinc-500 mb-4">{filtered.length} events</p>
            <Reveal stagger className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((event) => (
                <TiltCard key={event.id}>
                  <Link
                    href={`/events/${event.id}`}
                    className="premium-card group block h-full overflow-hidden transition-all hover:border-primary/60"
                  >
                    <PosterFrame
                      src={event.image_path}
                      alt={event.name}
                      seed={event.id}
                      category={event.department}
                      icon={EVENT_TYPE_ICONS[event.event_type]}
                      className="aspect-16/10 w-full"
                    />
                    <div className="relative p-6">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-bold uppercase tracking-[0.18em] text-primary">{event.department}</span>
                        <span className="text-xs text-zinc-500 capitalize">{event.event_type}</span>
                      </div>
                      <h3 className="text-xl font-bold text-white">{event.name}</h3>
                      {event.description && (
                        <p className="text-sm leading-6 text-zinc-400 mt-2 line-clamp-2">{event.description}</p>
                      )}
                      <div className="mt-5 flex flex-wrap gap-2 text-xs text-zinc-500">
                        {event.event_date && <span>{event.event_date}</span>}
                        {event.venue && <span>&middot; {event.venue}</span>}
                        {Boolean(event.is_team_event) && <span>&middot; Team event</span>}
                      </div>
                    </div>
                  </Link>
                </TiltCard>
              ))}
            </Reveal>
          </>
        )}
      </div>
    </div>
  );
}
