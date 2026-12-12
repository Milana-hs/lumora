"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Printer } from "lucide-react";
import type { EventRow } from "@/types/db";
import Reveal from "@/components/site/Reveal";

function formatDay(day: string): string {
  return new Date(`${day}T00:00:00`).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

export default function SchedulePage() {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [venueFilter, setVenueFilter] = useState("all");
  const [deptFilter, setDeptFilter] = useState("all");

  useEffect(() => {
    fetch("/api/events")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setEvents(json.data as EventRow[]);
        setLoading(false);
      });
  }, []);

  const scheduledEvents = useMemo(() => events.filter((e) => e.event_day), [events]);
  const unscheduledEvents = useMemo(() => events.filter((e) => !e.event_day), [events]);

  const days = useMemo(
    () => [...new Set(scheduledEvents.map((e) => e.event_day as string))].sort(),
    [scheduledEvents]
  );

  const activeDay = selectedDay ?? days[0] ?? null;

  const venues = useMemo(() => [...new Set(events.map((e) => e.venue).filter(Boolean))].sort() as string[], [events]);
  const departments = useMemo(() => [...new Set(events.map((e) => e.department))].sort(), [events]);

  const dayEvents = useMemo(() => {
    return scheduledEvents
      .filter((e) => e.event_day === activeDay)
      .filter((e) => venueFilter === "all" || e.venue === venueFilter)
      .filter((e) => deptFilter === "all" || e.department === deptFilter)
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [scheduledEvents, activeDay, venueFilter, deptFilter]);

  return (
    <div className="min-h-screen pb-20 pt-12 print:bg-white print:pt-0">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 mb-2 sm:flex-row sm:items-center sm:justify-between print:hidden">
          <div>
            <span className="section-kicker">Plan Your Day</span>
            <h1 className="section-title">Schedule</h1>
          </div>
          <button
            onClick={() => window.print()}
            className="secondary-button text-sm w-fit"
          >
            <Printer className="h-4 w-4" /> Print / Save as PDF
          </button>
        </div>
        <p className="section-copy mb-8 print:text-black">Day-wise event timeline for Lumora.</p>

        {loading ? (
          <div className="text-center py-24 text-zinc-500">Loading schedule...</div>
        ) : days.length === 0 ? (
          <div className="text-center py-24 text-zinc-500">Schedule coming soon.</div>
        ) : (
          <>
            <div className="mb-6 flex flex-wrap gap-2 print:hidden">
              {days.map((day) => (
                <button
                  key={day}
                  onClick={() => setSelectedDay(day)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                    activeDay === day ? "bg-white text-black" : "border border-white/10 bg-white/[0.06] text-zinc-400 hover:text-white"
                  }`}
                >
                  {formatDay(day)}
                </button>
              ))}
            </div>

            <div className="premium-card mb-8 flex flex-col gap-3 p-3 sm:flex-row print:hidden">
              <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="field-control text-sm">
                <option value="all">All Departments</option>
                {departments.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <select value={venueFilter} onChange={(e) => setVenueFilter(e.target.value)} className="field-control text-sm">
                <option value="all">All Venues</option>
                {venues.map((v) => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </div>

            <h2 className="hidden print:block text-2xl font-bold text-black mb-4">
              {activeDay && formatDay(activeDay)}
            </h2>

            <div className="relative">
              <div
                className="pointer-events-none absolute bottom-2 left-[7px] top-2 w-px bg-linear-to-b from-primary/70 via-white/15 to-transparent print:hidden"
                aria-hidden="true"
              />
              <Reveal key={activeDay} stagger y={16} className="space-y-4">
                {dayEvents.map((event) => (
                  <Link
                    key={event.id}
                    href={`/events/${event.id}`}
                    className="group relative flex gap-4 print:block"
                  >
                    <span className="relative z-10 mt-6 h-[15px] w-[15px] shrink-0 rounded-full border-2 border-primary bg-black shadow-[0_0_0_5px_rgba(223,37,49,0.15)] transition-transform duration-200 group-hover:scale-125 group-hover:bg-primary print:hidden" />
                    <div className="premium-card flex flex-1 flex-col justify-between gap-2 p-4 transition-all group-hover:border-primary/60 sm:flex-row sm:items-center print:bg-white print:border-gray-300 print:shadow-none">
                      <div>
                        <p className="text-white font-medium print:text-black">{event.name}</p>
                        <p className="text-xs text-zinc-500 print:text-gray-600">{event.department}</p>
                      </div>
                      <div className="text-sm text-zinc-400 print:text-gray-600 sm:text-right">
                        {event.duration && <p>{event.duration}</p>}
                        {event.venue && <p>{event.venue}</p>}
                      </div>
                    </div>
                  </Link>
                ))}
                {dayEvents.length === 0 && <p className="text-zinc-500">No events match these filters.</p>}
              </Reveal>
            </div>
          </>
        )}

        {unscheduledEvents.length > 0 && (
          <section className="mt-12 border-t border-zinc-800 pt-8 print:hidden">
            <h2 className="text-lg font-semibold text-white mb-3">Not Yet Scheduled / Multi-day / Online</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {unscheduledEvents.map((event) => (
                <Link key={event.id} href={`/events/${event.id}`} className="text-sm text-zinc-400 hover:text-white">
                  {event.name} <span className="text-zinc-600">({event.department})</span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
