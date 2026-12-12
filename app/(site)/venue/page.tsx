import { MapPin } from "lucide-react";
import { query } from "@/lib/db";
import { siteConfig } from "@/lib/site-config";
import Reveal from "@/components/site/Reveal";
import TiltCard from "@/components/site/TiltCard";
import PosterFrame from "@/components/site/PosterFrame";
import type { VenueRow } from "@/types/db";

// Always reflect the latest admin edits — this route reads live data with no fetch cache to hook into.
export const dynamic = "force-dynamic";

export default async function VenuePage() {
  const venues = await query<VenueRow>("SELECT * FROM venues ORDER BY display_order ASC, name ASC");

  return (
    <div className="min-h-screen pb-20 pt-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <span className="section-kicker">Campus Map</span>
        <h1 className="section-title mb-4">Venue & Campus Guide</h1>
        <p className="text-zinc-300 mb-2">{siteConfig.contact.address}</p>
        <p className="text-zinc-500 text-sm mb-10">Where each part of Lumora happens on campus.</p>

        {venues.length === 0 ? (
          <p className="text-zinc-500">Venue details coming soon.</p>
        ) : (
          <Reveal stagger className="grid sm:grid-cols-2 gap-6">
            {venues.map((venue) => (
              <TiltCard key={venue.id}>
                <div className="premium-card group h-full overflow-hidden">
                  <PosterFrame
                    src={venue.image_path}
                    alt={venue.name}
                    seed={venue.id}
                    category="college campus"
                    icon={MapPin}
                    className="aspect-video w-full"
                  />
                  <div className="relative flex items-start gap-3 p-6">
                    <MapPin className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <div>
                      <h2 className="text-lg font-semibold text-white">{venue.name}</h2>
                      {venue.description && <p className="text-sm leading-6 text-zinc-400 mt-1">{venue.description}</p>}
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
