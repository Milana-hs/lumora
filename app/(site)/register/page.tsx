"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle, Loader2, Plus, Send, Trash2, XCircle } from "lucide-react";
import DotGrid from "@/components/site/DotGrid";
import { computeEventAmount } from "@/lib/pricing";
import type { EventRow } from "@/types/db";

interface PersonalDetails {
  full_name: string;
  college_name: string;
  college_email: string;
  mobile_number: string;
}

// Every team member gets the same four fields as the leader — each of them is a real person who
// can look themselves up on the ticket page afterwards, not just a name on a roster.
type TeamMemberInput = PersonalDetails;

interface EventSelection {
  event_id: string;
  team_name: string;
  team_members: TeamMemberInput[];
  instrument_type: string;
}

type EventWithCount = EventRow & { confirmed_count: number };

function isEventFull(event: EventWithCount): boolean {
  return event.capacity != null && event.confirmed_count >= event.capacity;
}

const EMPTY_DETAILS: PersonalDetails = {
  full_name: "",
  college_name: "",
  college_email: "",
  mobile_number: "",
};

const EMPTY_MEMBER: TeamMemberInput = { ...EMPTY_DETAILS };

/** A member row the user hasn't touched yet shouldn't be sent to the server or counted toward team size. */
function isFilledMember(member: TeamMemberInput): boolean {
  return Boolean(
    member.full_name.trim() || member.college_name.trim() || member.college_email.trim() || member.mobile_number.trim()
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegisterForm />
    </Suspense>
  );
}

function RegisterForm() {
  const searchParams = useSearchParams();
  const preselectEventId = searchParams.get("event");

  const [events, setEvents] = useState<EventWithCount[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [details, setDetails] = useState<PersonalDetails>(EMPTY_DETAILS);
  const [selections, setSelections] = useState<Record<string, EventSelection>>({});
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<"error" | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    fetch("/api/events")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) {
          // Academic talks/panels are bundled into General Registration's flat fee elsewhere —
          // this flow only ever shows individually-priced competitions and workshops.
          const loadedEvents = (json.data as EventWithCount[]).filter((e) => e.registration_track === "competition");
          setEvents(loadedEvents);
          if (preselectEventId && loadedEvents.some((e) => e.id === preselectEventId)) {
            setSelections((prev) =>
              prev[preselectEventId]
                ? prev
                : {
                    ...prev,
                    [preselectEventId]: { event_id: preselectEventId, team_name: "", team_members: [], instrument_type: "" },
                  }
            );
          }
        }
        setEventsLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const eventsByDepartment = useMemo(() => {
    const map = new Map<string, EventWithCount[]>();
    for (const event of events) {
      const bucket = map.get(event.department);
      if (bucket) bucket.push(event);
      else map.set(event.department, [event]);
    }
    return map;
  }, [events]);

  const eventsById = useMemo(() => new Map(events.map((e) => [e.id, e])), [events]);

  // Team formation lives in its own section below, not buried inside the selection grid — keeps
  // browsing/selecting events lightweight while filling in a team gets proper room.
  const teamEventSelections = useMemo(() => {
    return Object.values(selections)
      .map((selection) => ({ selection, event: eventsById.get(selection.event_id) }))
      .filter((entry): entry is { selection: EventSelection; event: EventWithCount } => Boolean(entry.event?.is_team_event));
  }, [selections, eventsById]);

  const toggleEvent = (event: EventWithCount) => {
    if (isEventFull(event) && !selections[event.id]) return;
    setSelections((prev) => {
      const next = { ...prev };
      if (next[event.id]) {
        delete next[event.id];
      } else {
        next[event.id] = { event_id: event.id, team_name: "", team_members: [], instrument_type: "" };
      }
      return next;
    });
  };

  const updateSelection = (eventId: string, patch: Partial<EventSelection>) => {
    setSelections((prev) => ({ ...prev, [eventId]: { ...prev[eventId], ...patch } }));
  };

  const addTeamMember = (eventId: string) => {
    setSelections((prev) => ({
      ...prev,
      [eventId]: { ...prev[eventId], team_members: [...prev[eventId].team_members, { ...EMPTY_MEMBER }] },
    }));
  };

  const updateTeamMember = (eventId: string, index: number, field: keyof TeamMemberInput, value: string) => {
    setSelections((prev) => {
      const members = [...prev[eventId].team_members];
      members[index] = { ...members[index], [field]: value };
      return { ...prev, [eventId]: { ...prev[eventId], team_members: members } };
    });
  };

  const removeTeamMember = (eventId: string, index: number) => {
    setSelections((prev) => {
      const members = prev[eventId].team_members.filter((_, i) => i !== index);
      return { ...prev, [eventId]: { ...prev[eventId], team_members: members } };
    });
  };

  const handleDetailChange = (field: keyof PersonalDetails, value: string) => {
    setDetails((prev) => ({ ...prev, [field]: value }));
  };

  const selectedCount = Object.keys(selections).length;

  // Client-side estimate only — the server recomputes this from the DB before charging anything.
  const totalAmount = useMemo(() => {
    return Object.values(selections).reduce((sum, selection) => {
      const event = eventsById.get(selection.event_id);
      if (!event) return sum;
      const teamSize = 1 + selection.team_members.filter(isFilledMember).length;
      return sum + computeEventAmount(event, teamSize);
    }, 0);
  }, [selections, eventsById]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus(null);
    setErrorMessage("");

    try {
      const eventsPayload = Object.values(selections).map((selection) => {
        const filledMembers = selection.team_members.filter(isFilledMember);
        return {
          event_id: selection.event_id,
          team_name: selection.team_name || undefined,
          team_members: filledMembers.length ? filledMembers : undefined,
          instrument_type: selection.instrument_type || undefined,
        };
      });

      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...details,
          agree_terms: agreeTerms,
          events: eventsPayload,
        }),
      });
      const result = await response.json();

      if (result.success && result.data.payment_url) {
        // Hand off to Easebuzz's hosted checkout — the registration is saved as "pending" and
        // only becomes confirmed once payment-success verifies it with Easebuzz.
        window.location.href = result.data.payment_url;
        return;
      }

      setSubmitStatus("error");
      setErrorMessage(result.error ?? "Registration failed. Please try again.");
    } catch {
      setSubmitStatus("error");
      setErrorMessage("Registration failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen pb-20 pt-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative text-center mb-8 py-8 -mx-4 sm:-mx-6 lg:-mx-8">
          <DotGrid className="absolute inset-0" proximity={110} />
          <div className="relative">
            <span className="section-kicker justify-center">Registration</span>
            <h1 className="mx-auto mb-4 max-w-3xl text-5xl font-black leading-none text-white sm:text-6xl">
              Register for <span className="text-primary">Lumora</span>
            </h1>
            <p className="section-copy mx-auto">Pick your events from any department and pay securely online.</p>
          </div>
        </div>

        <div className="premium-card p-5 sm:p-8">
          {submitStatus === "error" && (
            <div className="mb-6 p-4 bg-red-900/30 border border-red-500/30 rounded-lg flex items-center">
              <XCircle className="h-5 w-5 text-red-400 mr-2" />
              <span className="text-red-300">{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">
            <section>
              <h2 className="mb-6 border-b border-white/10 pb-3 text-2xl font-black text-white">
                Your Details
              </h2>
              <div className="grid md:grid-cols-2 gap-6">
                <Field label="Full Name *">
                  <input required value={details.full_name} onChange={(e) => handleDetailChange("full_name", e.target.value)} className={inputClass} />
                </Field>
                <Field label="Institution / College Name *">
                  <input required value={details.college_name} onChange={(e) => handleDetailChange("college_name", e.target.value)} className={inputClass} />
                </Field>
                <Field label="Your Email ID (optional)">
                  <input type="email" value={details.college_email} onChange={(e) => handleDetailChange("college_email", e.target.value)} className={inputClass} />
                </Field>
                <Field label="Mobile Number *">
                  <input required value={details.mobile_number} onChange={(e) => handleDetailChange("mobile_number", e.target.value)} className={inputClass} />
                </Field>
              </div>
              <p className="mt-3 text-xs text-zinc-500">
                Your ticket is generated from your name and mobile number, so double-check them before paying.
              </p>
            </section>

            {teamEventSelections.length > 0 && (
              <section>
                <h2 className="mb-6 border-b border-white/10 pb-3 text-2xl font-black text-white">
                  Team Details
                </h2>
                <div className="space-y-6">
                  {teamEventSelections.map(({ event, selection }) => (
                    <div key={event.id} className="rounded-2xl border border-primary/30 bg-primary/6 p-5">
                      <h3 className="text-lg font-semibold text-white">{event.name}</h3>
                      <p className="text-xs text-zinc-500 mb-4">
                        {event.min_team_size || event.max_team_size
                          ? `Team size ${event.min_team_size ?? "?"}-${event.max_team_size ?? "?"} (including you)`
                          : "Team event"}
                      </p>

                      <Field label="Team Name *">
                        <input
                          required
                          placeholder="e.g. The Innovators"
                          value={selection.team_name}
                          onChange={(e) => updateSelection(event.id, { team_name: e.target.value })}
                          className={inputClass}
                        />
                      </Field>

                      <div className="mt-4 space-y-3">
                        {selection.team_members.map((member, idx) => (
                          <div key={idx} className="rounded-xl border border-white/10 bg-black/25 p-3">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs font-medium text-zinc-400">Team member {idx + 2}</span>
                              <button type="button" onClick={() => removeTeamMember(event.id, idx)} className="text-red-400 hover:text-red-300 px-1">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                            <div className="grid sm:grid-cols-2 gap-2">
                              <input
                                placeholder="Full name"
                                value={member.full_name}
                                onChange={(e) => updateTeamMember(event.id, idx, "full_name", e.target.value)}
                                className={inputClass}
                              />
                              <input
                                placeholder="Institution / College name"
                                value={member.college_name}
                                onChange={(e) => updateTeamMember(event.id, idx, "college_name", e.target.value)}
                                className={inputClass}
                              />
                              <input
                                type="email"
                                placeholder="Email ID (optional)"
                                value={member.college_email}
                                onChange={(e) => updateTeamMember(event.id, idx, "college_email", e.target.value)}
                                className={inputClass}
                              />
                              <input
                                placeholder="Mobile number"
                                value={member.mobile_number}
                                onChange={(e) => updateTeamMember(event.id, idx, "mobile_number", e.target.value)}
                                className={inputClass}
                              />
                            </div>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => addTeamMember(event.id)}
                          className="text-sm text-primary hover:opacity-80 flex items-center gap-1"
                        >
                          <Plus className="h-3 w-3" /> Add team member
                        </button>
                        <p className="text-xs text-zinc-500">
                          Each member gets their own ticket, so their details need to be accurate too.
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section>
              <h2 className="mb-6 border-b border-white/10 pb-3 text-2xl font-black text-white">
                Select Events ({selectedCount} selected)
              </h2>

              {eventsLoading ? (
                <p className="text-zinc-400">Loading events...</p>
              ) : (
                <div className="space-y-8">
                  {[...eventsByDepartment.entries()].map(([department, deptEvents]) => (
                    <div key={department}>
                      <h3 className="text-lg font-semibold text-primary mb-3">{department}</h3>
                      <div className="grid md:grid-cols-2 gap-4">
                        {deptEvents.map((event) => {
                          const selection = selections[event.id];
                          const isSelected = Boolean(selection);
                          const teamSize = isSelected ? 1 + selection.team_members.filter(isFilledMember).length : 1;
                          const eventAmount = computeEventAmount(event, teamSize);
                          const full = isEventFull(event) && !isSelected;
                          return (
                            <div
                              key={event.id}
                              onClick={() => toggleEvent(event)}
                              aria-disabled={full}
                              className={`flex items-start justify-between rounded-2xl border p-4 transition-all ${
                                full
                                  ? "cursor-not-allowed border-white/5 bg-black/20 opacity-60"
                                  : "cursor-pointer " +
                                    (isSelected
                                      ? "border-primary bg-primary/12 shadow-[0_0_32px_rgba(223,37,49,0.14)]"
                                      : "border-white/10 bg-black/35 hover:border-white/18")
                              }`}
                            >
                              <div>
                                <h4 className="font-semibold text-white flex items-center gap-2">
                                  {event.name}
                                  {full && (
                                    <span className="rounded-full border border-red-500/30 bg-red-900/30 px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wide text-red-300">
                                      Full
                                    </span>
                                  )}
                                </h4>
                                <p className="text-xs text-zinc-500 mt-1">
                                  {event.event_type}
                                  {Boolean(event.is_team_event) && " • team event"}
                                  {event.min_team_size || event.max_team_size
                                    ? ` • team size ${event.min_team_size ?? "?"}-${event.max_team_size ?? "?"}`
                                    : ""}
                                  {event.venue ? ` • ${event.venue}` : ""}
                                </p>
                                {event.registration_fee != null && (
                                  <p className="text-xs text-primary mt-1 font-medium">
                                    ₹{event.registration_fee}
                                    {event.fee_type === "per_person" ? " / person" : event.is_team_event ? " / team" : ""}
                                    {isSelected && event.is_team_event && event.fee_type === "per_person"
                                      ? ` • ₹${eventAmount} for ${teamSize} member${teamSize === 1 ? "" : "s"}`
                                      : ""}
                                  </p>
                                )}
                                {isSelected && Boolean(event.is_team_event) && (
                                  <p className="text-xs text-zinc-400 mt-2">
                                    ↑ Add your team name and members in Team Details above
                                  </p>
                                )}
                              </div>
                              <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 ${isSelected ? "bg-primary border-primary" : "border-zinc-600"}`}>
                                {isSelected && <CheckCircle className="h-3 w-3 text-white" />}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section>
              <div className="flex items-center justify-between rounded-2xl border border-primary/30 bg-primary/10 px-6 py-4">
                <span className="text-white font-semibold">Total payable</span>
                <span className="text-2xl font-black text-primary">₹{totalAmount}</span>
              </div>
            </section>

            <section>
              <h2 className="mb-6 border-b border-white/10 pb-3 text-2xl font-black text-white">Declaration</h2>
              <label className="flex items-start space-x-3 text-sm text-zinc-300">
                <input type="checkbox" checked={agreeTerms} onChange={(e) => setAgreeTerms(e.target.checked)} className="mt-1" />
                <span>
                  I confirm that all details above are accurate, and I agree to the event terms and conditions,
                  including photography/video consent and event decorum.
                </span>
              </label>
            </section>

            <button
              type="submit"
              disabled={isSubmitting || !agreeTerms || selectedCount === 0 || totalAmount <= 0}
              className="premium-button w-full py-4 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" /> Redirecting to payment...
                </>
              ) : (
                <>
                  <Send className="h-5 w-5 mr-2" /> Proceed to Pay ₹{totalAmount}
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

const inputClass =
  "field-control";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-zinc-300 mb-2">{label}</label>
      {children}
    </div>
  );
}
