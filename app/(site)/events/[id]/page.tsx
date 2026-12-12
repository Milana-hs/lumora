import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, Clock, Mail, MapPin, Phone, Trophy, Users } from "lucide-react";
import { query, queryOne } from "@/lib/db";
import Reveal from "@/components/site/Reveal";
import TiltCard from "@/components/site/TiltCard";
import PosterFrame from "@/components/site/PosterFrame";
import { EVENT_TYPE_ICONS } from "@/lib/event-visuals";
import type { EventRow, EventSpeakerRow } from "@/types/db";

// Always reflect the latest admin edits — this route reads live data with no fetch cache to hook into.
export const dynamic = "force-dynamic";

async function getEvent(id: string) {
  const event = await queryOne<EventRow>("SELECT * FROM events WHERE id = ?", [id]);
  if (!event) return null;

  const [related, speakers] = await Promise.all([
    query<EventRow>(
      "SELECT * FROM events WHERE department = ? AND id != ? AND is_registrable = 1 ORDER BY name ASC LIMIT 4",
      [event.department, event.id]
    ),
    query<EventSpeakerRow>(
      "SELECT * FROM event_speakers WHERE event_id = ? ORDER BY display_order ASC, created_at ASC",
      [event.id]
    ),
  ]);

  return { event, related, speakers };
}

export default async function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getEvent(id);
  if (!data) notFound();
  const { event, related, speakers } = data;

  const teamSizeLabel = event.is_team_event
    ? event.min_team_size && event.max_team_size
      ? `${event.min_team_size}-${event.max_team_size} members`
      : event.min_team_size
        ? `${event.min_team_size}+ members`
        : "Team event"
    : "Individual";

  return (
    <div className="min-h-screen pb-20 pt-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link href="/events" className="secondary-button">
          &larr; All Events
        </Link>

        <PosterFrame
          src={event.image_path}
          alt={event.name}
          seed={event.id}
          category={event.department}
          icon={EVENT_TYPE_ICONS[event.event_type]}
          className="mt-6 aspect-21/9 w-full rounded-3xl border border-white/10"
          iconClassName="h-14 w-14"
        />

        <div className="mt-6 flex items-center gap-3">
          <span className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-primary">
            {event.department}
          </span>
          <span className="text-xs text-zinc-500 capitalize">{event.event_type}</span>
        </div>
        <h1 className="section-title mt-4">{event.name}</h1>

        <Reveal stagger className="grid sm:grid-cols-2 gap-4 mt-8">
          {event.event_date && <InfoRow icon={Calendar} label="Date" value={event.event_date} />}
          {event.duration && <InfoRow icon={Clock} label="Duration" value={event.duration} />}
          {event.venue && <InfoRow icon={MapPin} label="Venue" value={event.venue} />}
          <InfoRow icon={Users} label="Team Size" value={teamSizeLabel} />
        </Reveal>

        {event.description && (
          <section className="mt-10">
            <h2 className="text-2xl font-black text-white mb-3">About</h2>
            <p className="section-copy whitespace-pre-line">{event.description}</p>
          </section>
        )}

        {speakers.length > 0 && (
          <section className="mt-10">
            <h2 className="text-2xl font-black text-white mb-4">
              {speakers.length > 1 ? "Resource Persons" : "Resource Person"}
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {speakers.map((speaker) => (
                <div key={speaker.id} className="premium-card flex items-start gap-4 p-5">
                  {speaker.photo_path ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={speaker.photo_path}
                      alt={speaker.name}
                      className="h-16 w-16 rounded-full object-cover shrink-0 border border-white/10"
                    />
                  ) : (
                    <div className="h-16 w-16 rounded-full bg-white/6 shrink-0 flex items-center justify-center text-zinc-500 text-xl font-bold">
                      {speaker.name.charAt(0)}
                    </div>
                  )}
                  <div>
                    <p className="text-white font-semibold">{speaker.name}</p>
                    {speaker.bio && <p className="text-sm text-zinc-400 mt-1 leading-6">{speaker.bio}</p>}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {event.rules && (
          <section className="mt-10">
            <h2 className="text-2xl font-black text-white mb-3">Rules & Rounds</h2>
            <p className="section-copy whitespace-pre-line">{event.rules}</p>
          </section>
        )}

        {event.prizes && (
          <section className="mt-10">
            <h2 className="text-2xl font-black text-white mb-3 flex items-center gap-2">
              <Trophy className="h-5 w-5 text-primary" /> Prizes
            </h2>
            <p className="section-copy whitespace-pre-line">{event.prizes}</p>
          </section>
        )}

        {(event.contact_name || event.contact_phone || event.contact_email) && (
          <section className="mt-10">
            <h2 className="text-2xl font-black text-white mb-3">Event Contact</h2>
            <div className="space-y-1 text-zinc-400">
              {event.contact_name && <p>{event.contact_name}</p>}
              {event.contact_phone && (
                <p className="flex items-center gap-2">
                  <Phone className="h-4 w-4" /> {event.contact_phone}
                </p>
              )}
              {event.contact_email && (
                <p className="flex items-center gap-2">
                  <Mail className="h-4 w-4" /> {event.contact_email}
                </p>
              )}
            </div>
          </section>
        )}

        {Boolean(event.is_registrable) && (
          <div className="mt-10">
            <Link
              href={
                event.registration_track === "general"
                  ? `/register/general?event=${event.id}`
                  : `/register?event=${event.id}`
              }
              className="premium-button px-8 py-3"
            >
              Register for this Event
            </Link>
          </div>
        )}

        {related.length > 0 && (
          <section className="mt-16 border-t border-white/10 pt-8">
            <h2 className="text-2xl font-black text-white mb-4">More from {event.department}</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {related.map((r) => (
                <TiltCard key={r.id}>
                  <Link
                    href={`/events/${r.id}`}
                    className="premium-card block p-5 transition-all hover:border-primary/60"
                  >
                    <p className="text-white font-medium">{r.name}</p>
                  </Link>
                </TiltCard>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }: { icon: typeof Calendar; label: string; value: string }) {
  return (
    <div className="premium-card flex items-start gap-3 p-4">
      <Icon className="h-5 w-5 text-primary shrink-0 mt-0.5" />
      <div className="relative">
        <p className="text-xs text-zinc-500">{label}</p>
        <p className="text-white">{value}</p>
      </div>
    </div>
  );
}
