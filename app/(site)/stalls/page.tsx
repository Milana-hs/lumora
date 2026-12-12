import { query } from "@/lib/db";
import Reveal from "@/components/site/Reveal";
import TiltCard from "@/components/site/TiltCard";
import PosterFrame from "@/components/site/PosterFrame";
import { EVENT_TYPE_ICONS } from "@/lib/event-visuals";
import type { EventRow } from "@/types/db";

// Always reflect the latest admin edits — this route reads live data with no fetch cache to hook into.
export const dynamic = "force-dynamic";

export default async function StallsPage() {
  const stalls = await query<EventRow>(
    "SELECT * FROM events WHERE event_type IN ('stall', 'exhibition') ORDER BY department ASC, name ASC"
  );

  return (
    <div className="min-h-screen pb-20 pt-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <span className="section-kicker">Explore</span>
        <h1 className="section-title mb-4">Stalls & Exhibitions</h1>
        <p className="section-copy mb-10">Walk-through experiences, showcases, and stalls running throughout the fest.</p>

        {stalls.length === 0 ? (
          <p className="text-zinc-500">No stalls or exhibitions listed yet.</p>
        ) : (
          <Reveal stagger className="grid sm:grid-cols-2 gap-6">
            {stalls.map((stall) => (
              <TiltCard key={stall.id}>
                <div className="premium-card group h-full overflow-hidden">
                  <PosterFrame
                    src={null}
                    alt={stall.name}
                    seed={stall.id}
                    category={stall.department}
                    icon={EVENT_TYPE_ICONS[stall.event_type]}
                    className="aspect-video w-full"
                  />
                  <div className="relative p-6">
                    <span className="text-xs font-bold uppercase tracking-[0.18em] text-primary">{stall.department}</span>
                    <h2 className="text-lg font-semibold text-white mt-2">{stall.name}</h2>
                    {stall.description && <p className="text-sm leading-6 text-zinc-400 mt-2">{stall.description}</p>}
                    <div className="mt-4 flex flex-wrap gap-3 text-xs text-zinc-500">
                      {stall.event_date && <span>{stall.event_date}</span>}
                      {stall.venue && <span>{stall.venue}</span>}
                    </div>
                  </div>
                </div>
              </TiltCard>
            ))}
          </Reveal>
        )}
      </div>
    </div>
  );
}
