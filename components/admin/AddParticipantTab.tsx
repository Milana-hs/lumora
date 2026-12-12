"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, UserPlus } from "lucide-react";
import type { EventRow } from "@/types/db";
import { computeEventAmount } from "@/lib/pricing";

interface PersonInput {
  full_name: string;
  college_name: string;
  college_email: string;
  mobile_number: string;
}

const EMPTY_PERSON: PersonInput = { full_name: "", college_name: "", college_email: "", mobile_number: "" };

export default function AddParticipantTab() {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventId, setEventId] = useState("");
  const [leader, setLeader] = useState<PersonInput>({ ...EMPTY_PERSON });
  const [teamName, setTeamName] = useState("");
  const [teamMembers, setTeamMembers] = useState<PersonInput[]>([]);
  const [amountOverride, setAmountOverride] = useState("");
  const [status, setStatus] = useState<"confirmed" | "pending">("confirmed");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/admin/events")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setEvents(json.data as EventRow[]);
        setEventsLoading(false);
      });
  }, []);

  const eventsByDepartment = useMemo(() => {
    const map = new Map<string, EventRow[]>();
    for (const event of events) {
      (map.get(event.department) ?? map.set(event.department, []).get(event.department)!).push(event);
    }
    return map;
  }, [events]);

  const selectedEvent = events.find((e) => e.id === eventId) ?? null;
  const teamSize = 1 + teamMembers.length;
  const suggestedAmount = selectedEvent ? computeEventAmount(selectedEvent, teamSize) : 0;

  const addTeamMember = () => setTeamMembers((prev) => [...prev, { ...EMPTY_PERSON }]);
  const updateTeamMember = (idx: number, field: keyof PersonInput, value: string) =>
    setTeamMembers((prev) => prev.map((m, i) => (i === idx ? { ...m, [field]: value } : m)));
  const removeTeamMember = (idx: number) => setTeamMembers((prev) => prev.filter((_, i) => i !== idx));

  const resetForm = () => {
    setEventId("");
    setLeader({ ...EMPTY_PERSON });
    setTeamName("");
    setTeamMembers([]);
    setAmountOverride("");
    setStatus("confirmed");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!eventId) {
      setFeedback({ type: "error", text: "Select an event" });
      return;
    }
    if (!leader.full_name.trim() || !leader.college_name.trim() || !leader.mobile_number.trim()) {
      setFeedback({ type: "error", text: "Full name, college, and mobile number are required" });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/participants/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: leader.full_name,
          college_name: leader.college_name,
          college_email: leader.college_email || undefined,
          mobile_number: leader.mobile_number,
          event_id: eventId,
          team_name: teamName || undefined,
          team_members: teamMembers
            .filter((m) => m.full_name.trim() || m.college_name.trim() || m.mobile_number.trim())
            .map((m) => ({ ...m, college_email: m.college_email || undefined })),
          amount: amountOverride ? Number(amountOverride) : undefined,
          status,
        }),
      });
      const result = await res.json();
      if (!result.success) {
        setFeedback({ type: "error", text: result.error ?? "Could not add participant" });
        return;
      }
      setFeedback({ type: "success", text: `Added ${leader.full_name} to "${selectedEvent?.name}" successfully.` });
      resetForm();
    } catch {
      setFeedback({ type: "error", text: "Something went wrong. Please try again." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="flex items-center gap-2 mb-6">
        <UserPlus className="h-5 w-5 text-primary" />
        <h2 className="text-xl font-semibold text-white">Add Participant Manually</h2>
      </div>
      <p className="text-sm text-zinc-500 mb-6">
        For walk-ins, cash payments, or fixing a registration that never made it through the online flow. This
        records a confirmed (or pending) registration directly — no payment gateway involved.
      </p>

      <form onSubmit={submit} className="max-w-2xl space-y-6">
        {feedback && (
          <div
            className={`p-4 rounded-lg border text-sm ${
              feedback.type === "success"
                ? "bg-green-900/30 border-green-500/30 text-green-300"
                : "bg-red-900/30 border-red-500/30 text-red-300"
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="bg-zinc-950 rounded-lg border border-zinc-800 p-5 space-y-4">
          <h3 className="text-sm font-semibold text-white">Event</h3>
          <FormField label="Event *">
            <select
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
              disabled={eventsLoading}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white"
            >
              <option value="">{eventsLoading ? "Loading events..." : "Select an event"}</option>
              {[...eventsByDepartment.entries()].map(([department, deptEvents]) => (
                <optgroup key={department} label={department}>
                  {deptEvents.map((event) => (
                    <option key={event.id} value={event.id}>
                      {event.name}
                      {event.is_team_event ? ` (team, ${event.min_team_size ?? "?"}-${event.max_team_size ?? "?"})` : ""}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </FormField>
          {selectedEvent?.is_team_event && (
            <FormField label="Team Name *">
              <input
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white"
              />
            </FormField>
          )}
        </div>

        <div className="bg-zinc-950 rounded-lg border border-zinc-800 p-5 space-y-4">
          <h3 className="text-sm font-semibold text-white">
            {selectedEvent?.is_team_event ? "Team Leader" : "Participant"}
          </h3>
          <PersonFields value={leader} onChange={(field, value) => setLeader((prev) => ({ ...prev, [field]: value }))} />
        </div>

        {selectedEvent?.is_team_event && (
          <div className="bg-zinc-950 rounded-lg border border-zinc-800 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-white">Team Members ({teamMembers.length})</h3>
            {teamMembers.map((member, idx) => (
              <div key={idx} className="rounded-lg border border-zinc-800 bg-zinc-900 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-400">Member {idx + 2}</span>
                  <button type="button" onClick={() => removeTeamMember(idx)} className="text-red-400 hover:text-red-300">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <PersonFields value={member} onChange={(field, value) => updateTeamMember(idx, field, value)} compact />
              </div>
            ))}
            <button
              type="button"
              onClick={addTeamMember}
              className="text-sm text-primary hover:opacity-80 flex items-center gap-1"
            >
              <Plus className="h-3.5 w-3.5" /> Add team member
            </button>
          </div>
        )}

        <div className="bg-zinc-950 rounded-lg border border-zinc-800 p-5 space-y-4">
          <h3 className="text-sm font-semibold text-white">Payment & Status</h3>
          <div className="grid grid-cols-2 gap-3">
            <FormField label={`Amount (₹)${selectedEvent ? ` — suggested ${suggestedAmount}` : ""}`}>
              <input
                type="number"
                min="0"
                value={amountOverride}
                onChange={(e) => setAmountOverride(e.target.value)}
                placeholder={selectedEvent ? String(suggestedAmount) : "0"}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-600"
              />
            </FormField>
            <FormField label="Status">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "confirmed" | "pending")}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white"
              >
                <option value="confirmed">Confirmed</option>
                <option value="pending">Pending</option>
              </select>
            </FormField>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-primary text-white py-3 rounded-lg hover:opacity-90 disabled:opacity-50 font-medium"
        >
          {submitting ? "Adding..." : "Add Participant"}
        </button>
      </form>
    </div>
  );
}

function PersonFields({
  value,
  onChange,
  compact = false,
}: {
  value: PersonInput;
  onChange: (field: keyof PersonInput, value: string) => void;
  compact?: boolean;
}) {
  const inputClass = `w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-600 ${compact ? "text-sm" : ""}`;
  return (
    <div className="grid sm:grid-cols-2 gap-3">
      <FormField label="Full Name *" compact={compact}>
        <input value={value.full_name} onChange={(e) => onChange("full_name", e.target.value)} className={inputClass} />
      </FormField>
      <FormField label="College / Institution *" compact={compact}>
        <input value={value.college_name} onChange={(e) => onChange("college_name", e.target.value)} className={inputClass} />
      </FormField>
      <FormField label="Mobile Number *" compact={compact}>
        <input value={value.mobile_number} onChange={(e) => onChange("mobile_number", e.target.value)} className={inputClass} />
      </FormField>
      <FormField label="Email (optional)" compact={compact}>
        <input type="email" value={value.college_email} onChange={(e) => onChange("college_email", e.target.value)} className={inputClass} />
      </FormField>
    </div>
  );
}

function FormField({ label, children, compact = false }: { label: string; children: React.ReactNode; compact?: boolean }) {
  return (
    <div>
      <label className={`block font-medium text-zinc-400 mb-1 ${compact ? "text-[0.7rem]" : "text-xs"}`}>{label}</label>
      {children}
    </div>
  );
}
