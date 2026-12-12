import { query } from "@/lib/db";
import SponsorInquiryForm from "@/components/site/SponsorInquiryForm";
import Reveal from "@/components/site/Reveal";
import TiltCard from "@/components/site/TiltCard";
import type { SponsorShowcaseRow, SponsorTier } from "@/types/db";

// Always reflect the latest admin edits — this route reads live data with no fetch cache to hook into.
export const dynamic = "force-dynamic";

const TIER_LABELS: Record<SponsorTier, string> = {
  title: "Title Sponsor",
  gold: "Gold Sponsors",
  silver: "Silver Sponsors",
  partner: "Partners",
};

const TIER_ORDER: SponsorTier[] = ["title", "gold", "silver", "partner"];

export default async function SponsorsPage() {
  const sponsors = await query<SponsorShowcaseRow>(
    "SELECT * FROM sponsor_showcase ORDER BY display_order ASC, name ASC"
  );

  const byTier = TIER_ORDER.map((tier) => ({
    tier,
    sponsors: sponsors.filter((s) => s.tier === tier),
  })).filter((group) => group.sponsors.length > 0);

  return (
    <div className="min-h-screen pb-20 pt-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <span className="section-kicker">Partners</span>
        <h1 className="section-title mb-4">Sponsors</h1>
        <p className="section-copy mb-10">The partners making Lumora possible.</p>

        {byTier.length === 0 ? (
          <p className="text-zinc-500 mb-16">No sponsors announced yet — check back soon.</p>
        ) : (
          <div className="space-y-10 mb-16">
            {byTier.map((group) => (
              <div key={group.tier}>
                <h2 className="text-sm font-bold uppercase tracking-[0.18em] text-zinc-500 mb-4">{TIER_LABELS[group.tier]}</h2>
                <Reveal stagger className="flex flex-wrap gap-8 items-center">
                  {group.sponsors.map((sponsor) =>
                    sponsor.website_url ? (
                      <a
                        key={sponsor.id}
                        href={sponsor.website_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center"
                      >
                        <TiltCard>
                          <SponsorLogo sponsor={sponsor} />
                        </TiltCard>
                      </a>
                    ) : (
                      <div key={sponsor.id} className="flex items-center">
                        <TiltCard>
                          <SponsorLogo sponsor={sponsor} />
                        </TiltCard>
                      </div>
                    )
                  )}
                </Reveal>
              </div>
            ))}
          </div>
        )}

        <div className="max-w-2xl">
          <h2 className="text-3xl font-black text-white mb-2">Become a Sponsor</h2>
          <p className="section-copy mb-6">Send us your sponsorship inquiry and our team will get back to you.</p>
          <SponsorInquiryForm />
        </div>
      </div>
    </div>
  );
}

function SponsorLogo({ sponsor }: { sponsor: SponsorShowcaseRow }) {
  if (sponsor.logo_path) {
    return (
      <div className="premium-card flex h-24 w-52 items-center justify-center bg-white p-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={sponsor.logo_path} alt={sponsor.name} className="h-full w-full object-contain" />
      </div>
    );
  }
  return (
    <div className="premium-card flex h-24 w-52 items-center justify-center px-6 text-center text-lg font-semibold text-white">
      {sponsor.name}
    </div>
  );
}
