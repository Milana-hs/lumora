import Link from "next/link";
import { notFound } from "next/navigation";
import { Building2 } from "lucide-react";
import { query, queryOne } from "@/lib/db";
import Reveal from "@/components/site/Reveal";
import TiltCard from "@/components/site/TiltCard";
import PosterFrame from "@/components/site/PosterFrame";
import type { DepartmentRow, EventRow } from "@/types/db";

// Always reflect the latest admin edits — this route reads live data with no fetch cache to hook into.
export const dynamic = "force-dynamic";

async function getDepartment(slug: string) {
  const department = await queryOne<DepartmentRow>("SELECT * FROM departments WHERE slug = ?", [slug]);
  if (!department) return null;

  const events = await query<EventRow>(
    "SELECT * FROM events WHERE department = ? ORDER BY event_type ASC, name ASC",
    [department.name]
  );

  return { department, events };
}

export default async function DepartmentDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getDepartment(slug);
  if (!data) notFound();
  const { department, events } = data;

  const competitionsAndTalks = events.filter((e) => !["stall", "exhibition"].includes(e.event_type));
  const stallsAndExhibitions = events.filter((e) => ["stall", "exhibition"].includes(e.event_type));

  return (
    <div className="min-h-screen pb-20 pt-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link href="/departments" className="secondary-button">
          &larr; All Departments
        </Link>

        <PosterFrame
          src={department.image_path}
          alt={department.name}
          seed={department.id}
          category={department.name}
          icon={Building2}
          className="mt-6 aspect-21/9 w-full rounded-3xl border border-white/10"
          iconClassName="h-14 w-14"
        />

        <h1 className="section-title mt-6">{department.name}</h1>
        {department.description && <p className="section-copy mt-4">{department.description}</p>}

        {competitionsAndTalks.length > 0 && (
          <section className="mt-10">
            <h2 className="text-2xl font-black text-white mb-4">Events</h2>
            <Reveal stagger className="grid sm:grid-cols-2 gap-4">
              {competitionsAndTalks.map((event) => (
                <TiltCard key={event.id}>
                  <Link
                    href={`/events/${event.id}`}
                    className="premium-card block h-full p-5 transition-all hover:border-primary/60"
                  >
                    <p className="text-white font-medium">{event.name}</p>
                    <p className="text-xs text-zinc-500 mt-1 capitalize">{event.event_type}</p>
                  </Link>
                </TiltCard>
              ))}
            </Reveal>
          </section>
        )}

        {stallsAndExhibitions.length > 0 && (
          <section className="mt-10">
            <h2 className="text-2xl font-black text-white mb-4">Stalls & Exhibitions</h2>
            <Reveal stagger className="grid sm:grid-cols-2 gap-4">
              {stallsAndExhibitions.map((event) => (
                <div key={event.id} className="premium-card p-5">
                  <p className="text-white font-medium">{event.name}</p>
                  {event.venue && <p className="text-xs text-zinc-500 mt-1">{event.venue}</p>}
                </div>
              ))}
            </Reveal>
          </section>
        )}

        {events.length === 0 && <p className="text-zinc-500 mt-10">No events listed for this department yet.</p>}
      </div>
    </div>
  );
}
