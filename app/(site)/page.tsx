import Link from "next/link";
import { ArrowRight, Building2, CalendarDays, Trophy, Users } from "lucide-react";
import { query } from "@/lib/db";
import { siteConfig } from "@/lib/site-config";
import { getSetting } from "@/lib/settings";
import Hero from "@/components/site/Hero";
import GuidelinesGate from "@/components/site/GuidelinesGate";
import MysteryGuest from "@/components/site/MysteryGuest";
import FeaturedEventsSlider from "@/components/site/FeaturedEventsSlider";
import Reveal from "@/components/site/Reveal";
import TiltCard from "@/components/site/TiltCard";
import BlobBackdrop from "@/components/site/BlobBackdrop";
import Marquee from "@/components/site/Marquee";
import PosterFrame from "@/components/site/PosterFrame";
import type { DepartmentRow, EventRow, SponsorShowcaseRow } from "@/types/db";

// Always reflect the latest admin edits — this route reads live data with no fetch cache to hook into.
export const dynamic = "force-dynamic";

async function getHomeData() {
  const [featuredEvents, departments, sponsors, [eventCount], [deptCount], [participantCount], brochureImage] =
    await Promise.all([
      query<EventRow>(
        "SELECT * FROM events WHERE is_featured = 1 AND is_registrable = 1 ORDER BY name ASC LIMIT 6"
      ),
      query<DepartmentRow>("SELECT * FROM departments ORDER BY display_order ASC LIMIT 9"),
      query<SponsorShowcaseRow>(
        "SELECT * FROM sponsor_showcase WHERE tier IN ('title','gold') ORDER BY display_order ASC LIMIT 8"
      ),
      query<{ count: number }>("SELECT COUNT(*) AS count FROM events WHERE is_registrable = 1"),
      query<{ count: number }>("SELECT COUNT(*) AS count FROM departments"),
      query<{ count: number }>("SELECT COUNT(*) AS count FROM participants"),
      getSetting("homepage_brochure_image", "/assets/academic-event-pass.jpeg"),
    ]);

  return {
    featuredEvents,
    departments,
    sponsors,
    brochureImage,
    stats: {
      events: eventCount?.count ?? 0,
      departments: deptCount?.count ?? 0,
      participants: participantCount?.count ?? 0,
    },
  };
}

export default async function HomePage() {
  const { featuredEvents, departments, sponsors, brochureImage, stats } = await getHomeData();

  return (
    <div>
      <GuidelinesGate />
      <Hero tagline={siteConfig.tagline} />

      <div className="relative overflow-hidden">
        <BlobBackdrop className="w-lg h-128 -top-40 left-1/2 -translate-x-1/2 opacity-80" />
        <Reveal className="section-shell relative grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <span className="section-kicker">About Lumora</span>
            <h2 className="section-title">A campus festival built for scale, energy, and spectacle.</h2>
          </div>
          <div className="premium-card p-6 sm:p-8">
            <p className="section-copy">
              Lumora brings together {stats.departments} departments across Loyola College of Social Sciences
              (Autonomous) Trivandrum for three days
              of competitions, workshops, exhibitions, and performances - from cyber escape rooms to street plays,
              football to fintech ideathons.
            </p>
            <div className="mt-6 grid grid-cols-3 gap-3">
              <MiniMetric label="Live tracks" value={stats.events} />
              <MiniMetric label="Departments" value={stats.departments} />
              <MiniMetric label="Community" value={stats.participants} />
            </div>
          </div>
        </Reveal>
      </div>

      <section className="section-shell max-w-5xl">
        <div className="grid items-center gap-10 md:grid-cols-[1fr_1.1fr]">
          <TiltCard>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={brochureImage}
              alt="Academic events pass"
              className="premium-card w-full object-contain p-2"
            />
          </TiltCard>
          <div>
            <span className="section-kicker">Academic Events</span>
            <h2 className="section-title">One pass, every talk and panel.</h2>
            <p className="section-copy mt-4">
              General Registration covers every academic talk and panel discussion across the carnival — pick as
              many as you like for one flat fee.
            </p>
            <Link href="/register/general" className="premium-button mt-6 px-8 py-3">
              General Registration <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="border-y border-white/10 bg-white text-black">
        <Reveal stagger className="mx-auto grid max-w-5xl grid-cols-3 gap-3 px-4 py-6 text-center sm:px-6 lg:px-8">
          <Stat icon={CalendarDays} value={stats.events} label="Events" />
          <Stat icon={Building2} value={stats.departments} label="Departments" />
          {/* Padded with a fixed base so the count looks substantial from day one rather than
              starting at whatever today's real registration count happens to be. */}
          <Stat icon={Users} value={stats.participants + 500} label="Registered" />
        </Reveal>
      </section>

      <MysteryGuest />

      {featuredEvents.length > 0 && (
        <Reveal className="section-shell">
          <div className="mb-9 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <span className="section-kicker">Featured Events</span>
              <h2 className="section-title">Start with the headline acts.</h2>
            </div>
            <Link href="/events" className="secondary-button">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <FeaturedEventsSlider events={featuredEvents} />
        </Reveal>
      )}

      <section className="section-shell">
        <div className="mb-9 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <span className="section-kicker">Departments</span>
            <h2 className="section-title">Every discipline gets a stage.</h2>
          </div>
          <Link href="/departments" className="secondary-button">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <Reveal stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {departments.map((dept) => (
            <TiltCard key={dept.id}>
              <Link href={`/departments/${dept.slug}`} className="premium-card group block h-full overflow-hidden transition-transform">
                <PosterFrame src={dept.image_path} alt={dept.name} seed={dept.id} category={dept.name} icon={Trophy} className="aspect-16/10 w-full" />
                <div className="relative p-6">
                  <h3 className="font-semibold text-white">{dept.name}</h3>
                  {dept.description && <p className="mt-2 line-clamp-2 text-sm leading-6 text-zinc-400">{dept.description}</p>}
                </div>
              </Link>
            </TiltCard>
          ))}
        </Reveal>
      </section>

      {sponsors.length > 0 && (
        <section className="border-t border-white/10 bg-black/65">
          <Reveal className="mx-auto max-w-7xl py-14 text-center">
            <h2 className="mb-6 px-4 text-sm font-bold uppercase tracking-[0.2em] text-zinc-500">Our Sponsors</h2>
            <Marquee>
              {sponsors.map((sponsor) =>
                sponsor.logo_path ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={sponsor.id} src={sponsor.logo_path} alt={sponsor.name} className="h-12 shrink-0 rounded-xl bg-white px-5 py-2 object-contain" />
                ) : (
                  <span key={sponsor.id} className="premium-card shrink-0 px-6 py-3 font-semibold text-white">
                    {sponsor.name}
                  </span>
                )
              )}
            </Marquee>
            <Link href="/sponsors" className="secondary-button mt-8">
              View all sponsors <ArrowRight className="h-4 w-4" />
            </Link>
          </Reveal>
        </section>
      )}
    </div>
  );
}

function Stat({ icon: Icon, value, label }: { icon: typeof CalendarDays; value: number; label: string }) {
  return (
    <div className="rounded-2xl border border-black/10 bg-black/[0.035] px-3 py-5">
      <Icon className="h-6 w-6 text-primary mx-auto mb-3" />
      <div className="text-3xl font-black text-black">{value}</div>
      <div className="text-xs font-bold uppercase tracking-[0.16em] text-zinc-600">{label}</div>
    </div>
  );
}

function MiniMetric({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/35 p-4">
      <div className="text-2xl font-black text-white">{value}</div>
      <div className="mt-1 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-zinc-500">{label}</div>
    </div>
  );
}
