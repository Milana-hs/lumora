"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle, Info, Loader2, Send, X, XCircle } from "lucide-react";
import DotGrid from "@/components/site/DotGrid";
import type { AttendeeType, EventRow } from "@/types/db";

interface PersonalDetails {
  full_name: string;
  college_name: string;
  college_email: string;
  mobile_number: string;
}

const EMPTY_DETAILS: PersonalDetails = {
  full_name: "",
  college_name: "",
  college_email: "",
  mobile_number: "",
};

export default function GeneralRegisterPage() {
  return (
    <Suspense fallback={null}>
      <GeneralRegisterForm />
    </Suspense>
  );
}

function GeneralRegisterForm() {
  const searchParams = useSearchParams();
  const preselectEventId = searchParams.get("event");

  const [events, setEvents] = useState<EventRow[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [fee, setFee] = useState(300);
  const [details, setDetails] = useState<PersonalDetails>(EMPTY_DETAILS);
  const [attendeeType, setAttendeeType] = useState<AttendeeType>("student");
  const [profession, setProfession] = useState("");
  const [organisation, setOrganisation] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [rulesEvent, setRulesEvent] = useState<EventRow | null>(null);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<"error" | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    fetch("/api/events")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) {
          const general = (json.data as EventRow[]).filter((e) => e.registration_track === "general");
          setEvents(general);
          if (preselectEventId && general.some((e) => e.id === preselectEventId)) {
            setSelectedIds((prev) => new Set(prev).add(preselectEventId));
          }
        }
        setEventsLoading(false);
      });
    fetch("/api/settings")
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data.general_registration_fee) {
          setFee(Number(json.data.general_registration_fee));
        }
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const eventsByDepartment = useMemo(() => {
    const map = new Map<string, EventRow[]>();
    for (const event of events) {
      const bucket = map.get(event.department);
      if (bucket) bucket.push(event);
      else map.set(event.department, [event]);
    }
    return map;
  }, [events]);

  const toggleEvent = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus(null);
    setErrorMessage("");

    try {
      const response = await fetch("/api/register-general", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...details,
          attendee_type: attendeeType,
          profession: attendeeType === "professional" ? profession : undefined,
          organisation: attendeeType === "professional" ? organisation : undefined,
          agree_terms: agreeTerms,
          event_ids: [...selectedIds],
        }),
      });
      const result = await response.json();

      if (result.success && result.data.payment_url) {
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
            <span className="section-kicker justify-center">General Registration</span>
            <h1 className="mx-auto mb-4 max-w-3xl text-5xl font-black leading-none text-white sm:text-6xl">
              Academic <span className="text-primary">Talks &amp; Panels</span>
            </h1>
            <p className="section-copy mx-auto">
              One flat fee of ₹{fee} covers as many academic talks and panel discussions as you like.
            </p>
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
              <h2 className="mb-6 border-b border-white/10 pb-3 text-2xl font-black text-white">Your Details</h2>
              <div className="grid md:grid-cols-2 gap-6">
                <Field label="Full Name *">
                  <input required value={details.full_name} onChange={(e) => setDetails((d) => ({ ...d, full_name: e.target.value }))} className="field-control" />
                </Field>
                <Field label="Institution / College Name *">
                  <input required value={details.college_name} onChange={(e) => setDetails((d) => ({ ...d, college_name: e.target.value }))} className="field-control" />
                </Field>
                <Field label="Your Email ID (optional)">
                  <input type="email" value={details.college_email} onChange={(e) => setDetails((d) => ({ ...d, college_email: e.target.value }))} className="field-control" />
                </Field>
                <Field label="Mobile Number *">
                  <input required value={details.mobile_number} onChange={(e) => setDetails((d) => ({ ...d, mobile_number: e.target.value }))} className="field-control" />
                </Field>
              </div>
            </section>

            <section>
              <h2 className="mb-6 border-b border-white/10 pb-3 text-2xl font-black text-white">You are a</h2>
              <div className="flex gap-3 mb-4">
                {(["student", "professional"] as AttendeeType[]).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setAttendeeType(type)}
                    className={`flex-1 rounded-2xl border px-4 py-3 text-sm font-medium capitalize transition-all ${
                      attendeeType === type
                        ? "border-primary bg-primary/12 text-white"
                        : "border-white/10 bg-black/35 text-zinc-400 hover:border-white/18"
                    }`}
                  >
                    {type === "student" ? "Student" : "Working Professional"}
                  </button>
                ))}
              </div>
              {attendeeType === "professional" && (
                <div className="grid md:grid-cols-2 gap-6">
                  <Field label="Profession">
                    <input value={profession} onChange={(e) => setProfession(e.target.value)} placeholder="e.g. Software Engineer" className="field-control" />
                  </Field>
                  <Field label="Organisation">
                    <input value={organisation} onChange={(e) => setOrganisation(e.target.value)} placeholder="e.g. Acme Corp" className="field-control" />
                  </Field>
                </div>
              )}
            </section>

            <section>
              <h2 className="mb-6 border-b border-white/10 pb-3 text-2xl font-black text-white">
                Select Talks &amp; Panels ({selectedIds.size} selected)
              </h2>

              {eventsLoading ? (
                <p className="text-zinc-400">Loading...</p>
              ) : events.length === 0 ? (
                <p className="text-zinc-500">No academic talks or panels are open for registration yet.</p>
              ) : (
                <div className="space-y-8">
                  {[...eventsByDepartment.entries()].map(([department, deptEvents]) => (
                    <div key={department}>
                      <h3 className="text-lg font-semibold text-primary mb-3">{department}</h3>
                      <div className="grid md:grid-cols-2 gap-4">
                        {deptEvents.map((event) => {
                          const isSelected = selectedIds.has(event.id);
                          return (
                            <div
                              key={event.id}
                              onClick={() => toggleEvent(event.id)}
                              className={`flex cursor-pointer items-start justify-between rounded-2xl border p-4 transition-all ${
                                isSelected ? "border-primary bg-primary/12 shadow-[0_0_32px_rgba(223,37,49,0.14)]" : "border-white/10 bg-black/35 hover:border-white/18"
                              }`}
                            >
                              <div>
                                <h4 className="font-semibold text-white">{event.name}</h4>
                                <p className="text-xs text-zinc-500 mt-1">
                                  {event.venue ? event.venue : "Venue TBA"}
                                  {event.duration ? ` • ${event.duration}` : ""}
                                </p>
                                {event.rules && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setRulesEvent(event);
                                    }}
                                    className="mt-2 flex items-center gap-1 text-xs text-primary hover:opacity-80"
                                  >
                                    <Info className="h-3.5 w-3.5" /> Guidelines
                                  </button>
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
                <span className="text-2xl font-black text-primary">₹{fee}</span>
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
              disabled={isSubmitting || !agreeTerms || selectedIds.size === 0}
              className="premium-button w-full py-4 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" /> Redirecting to payment...
                </>
              ) : (
                <>
                  <Send className="h-5 w-5 mr-2" /> Proceed to Pay ₹{fee}
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {rulesEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xl" onClick={() => setRulesEvent(null)}>
          <div className="premium-card relative w-full max-w-lg max-h-[80vh] overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setRulesEvent(null)} aria-label="Close" className="absolute top-4 right-4 text-zinc-400 hover:text-white">
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-lg font-bold text-white mb-3">{rulesEvent.name}</h3>
            <p className="text-sm leading-6 text-zinc-300 whitespace-pre-line">{rulesEvent.rules}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-zinc-300 mb-2">{label}</label>
      {children}
    </div>
  );
}
