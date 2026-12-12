import { Mail, Phone, User, Users } from "lucide-react";
import { query } from "@/lib/db";
import Reveal from "@/components/site/Reveal";
import TiltCard from "@/components/site/TiltCard";
import PosterFrame from "@/components/site/PosterFrame";
import type { CoordinatorRow } from "@/types/db";

// Always reflect the latest admin edits — this route reads live data with no fetch cache to hook into.
export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const coordinators = await query<CoordinatorRow>(
    "SELECT * FROM coordinators ORDER BY display_order ASC, name ASC"
  );

  const byRole = new Map<string, CoordinatorRow[]>();
  for (const c of coordinators) {
    const bucket = byRole.get(c.role);
    if (bucket) bucket.push(c);
    else byRole.set(c.role, [c]);
  }

  return (
    <div className="min-h-screen pb-20 pt-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <span className="section-kicker">Organizers</span>
        <h1 className="section-title mb-4">Team & Organizers</h1>
        <p className="section-copy mb-10">The people behind Lumora.</p>

        {coordinators.length === 0 ? (
          <div className="text-center py-24 text-zinc-500">
            <Users className="h-12 w-12 mx-auto mb-4 text-zinc-700" />
            Coordinator listings are coming soon.
          </div>
        ) : (
          <div className="space-y-10">
            {[...byRole.entries()].map(([role, members]) => (
              <div key={role}>
                <h2 className="mb-4 text-sm font-bold uppercase tracking-[0.18em] text-zinc-500">{role}</h2>
                <Reveal stagger className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {members.map((member) => (
                    <TiltCard key={member.id}>
                      <div className="premium-card group h-full p-5">
                        <div className="relative flex items-start gap-4">
                          <PosterFrame
                            src={member.photo_path}
                            alt={member.name}
                            seed={member.id}
                            category="professional portrait"
                            icon={User}
                            className="h-16 w-16 shrink-0 rounded-full border border-white/15"
                            iconClassName="h-6 w-6"
                          />
                          <div>
                            <p className="text-white font-semibold">{member.name}</p>
                            {member.department && <p className="text-xs text-zinc-500 mt-1">{member.department}</p>}
                            <div className="mt-3 space-y-1 text-sm text-zinc-400">
                              {member.phone && (
                                <p className="flex items-center gap-2">
                                  <Phone className="h-3.5 w-3.5" /> {member.phone}
                                </p>
                              )}
                              {member.email && (
                                <p className="flex items-center gap-2">
                                  <Mail className="h-3.5 w-3.5" /> {member.email}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </TiltCard>
                  ))}
                </Reveal>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
