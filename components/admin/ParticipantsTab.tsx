"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle, Download, Eye, RefreshCw, Search, Trash2, Users } from "lucide-react";
import type { RegistrationWithDetails } from "@/lib/queries";
import type { RegistrationStatus } from "@/types/db";
import { exportToCSV, exportToExcel } from "./csv";

interface TeamGroup {
  key: string;
  eventName: string;
  department: string;
  teamName: string | null;
  status: RegistrationStatus;
  members: { full_name: string; college_name: string; college_email: string | null; mobile_number: string; is_leader: boolean }[];
}

const STATUS_STYLES: Record<RegistrationStatus, string> = {
  confirmed: "bg-green-900 text-green-300 border-green-700",
  pending: "bg-yellow-900 text-yellow-300 border-yellow-700",
  rejected: "bg-red-900 text-red-300 border-red-700",
};

export default function ParticipantsTab() {
  const [registrations, setRegistrations] = useState<RegistrationWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selected, setSelected] = useState<RegistrationWithDetails | null>(null);
  const [showTeams, setShowTeams] = useState(false);

  const fetchData = async () => {
    const res = await fetch("/api/admin/participants");
    const json = await res.json();
    if (json.success) setRegistrations(json.data as RegistrationWithDetails[]);
    setLoading(false);
  };

  const load = () => {
    setLoading(true);
    fetchData();
  };

  useEffect(() => {
    fetch("/api/admin/participants")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setRegistrations(json.data as RegistrationWithDetails[]);
        setLoading(false);
      });
  }, []);

  const filtered = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return registrations.filter(({ participant, registration }) =>
      [
        participant.full_name,
        participant.college_email,
        participant.college_name,
        participant.mobile_number,
        registration.transaction_id,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [registrations, searchTerm]);

  // Every team-event registration, one row per team, so the admin can see full rosters at a
  // glance instead of opening each registration's detail modal one at a time.
  const teamGroups = useMemo<TeamGroup[]>(() => {
    const groups: TeamGroup[] = [];
    for (const { registration, events } of filtered) {
      for (const { registration_event, event, members } of events) {
        if (!event.is_team_event) continue;
        groups.push({
          key: registration_event.id,
          eventName: event.name,
          department: event.department,
          teamName: registration_event.team_name,
          status: registration.status,
          members: members
            .slice()
            .sort((a, b) => Number(b.is_leader) - Number(a.is_leader))
            .map((m) => ({
              full_name: m.participant.full_name,
              college_name: m.participant.college_name,
              college_email: m.participant.college_email,
              mobile_number: m.participant.mobile_number,
              is_leader: m.is_leader,
            })),
        });
      }
    }
    return groups.sort((a, b) => a.eventName.localeCompare(b.eventName) || (a.teamName ?? "").localeCompare(b.teamName ?? ""));
  }, [filtered]);

  const deleteRegistration = async (registrationId: string) => {
    if (!confirm("Delete this registration? This cannot be undone.")) return;
    await fetch(`/api/admin/participants/${registrationId}`, { method: "DELETE" });
    load();
  };

  // Easebuzz confirms payment automatically in the normal case — this is a manual override for
  // when someone's payment genuinely went through on Easebuzz's side but the verification
  // callback never reached us. Confirm before using it: it's meant for a checked exception, not
  // a routine shortcut.
  const markAsPaid = async (registrationId: string, name: string) => {
    if (
      !confirm(
        `Mark ${name}'s registration as paid/confirmed?\n\nOnly do this after verifying the payment actually went through (e.g. on the Easebuzz dashboard) — this does not check with the payment gateway itself.`
      )
    )
      return;
    await fetch(`/api/admin/participants/${registrationId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "confirmed" }),
    });
    load();
  };

  // One row per registration only ever exported the leader who paid — every team member they
  // brought along was invisible in the download even though they show up (as a count) on screen.
  // Flatten every registration into one row per PERSON instead: the leader, plus each distinct
  // team member across all of that registration's events, so the export is a complete roster.
  const exportCSV = () => {
    const rows: Record<string, string | number>[] = [];

    for (const { registration, participant, events } of filtered) {
      rows.push({
        full_name: participant.full_name,
        college_name: participant.college_name,
        college_email: participant.college_email ?? "",
        mobile_number: participant.mobile_number,
        role: "Leader",
        team_name: [...new Set(events.map((e) => e.registration_event.team_name).filter(Boolean))].join("; "),
        events: events.map((e) => e.event.name).join("; "),
        transaction_id: registration.transaction_id,
        amount: registration.amount ?? "",
        status: registration.status,
        created_at: registration.created_at,
      });

      const memberRows = new Map<string, { full_name: string; college_name: string; college_email: string | null; mobile_number: string; events: string[]; teams: Set<string> }>();
      for (const { event, registration_event, members } of events) {
        for (const { participant: member, is_leader } of members) {
          if (is_leader) continue;
          const existing = memberRows.get(member.id);
          if (existing) {
            existing.events.push(event.name);
            if (registration_event.team_name) existing.teams.add(registration_event.team_name);
          } else {
            memberRows.set(member.id, {
              full_name: member.full_name,
              college_name: member.college_name,
              college_email: member.college_email,
              mobile_number: member.mobile_number,
              events: [event.name],
              teams: new Set(registration_event.team_name ? [registration_event.team_name] : []),
            });
          }
        }
      }

      for (const m of memberRows.values()) {
        rows.push({
          full_name: m.full_name,
          college_name: m.college_name,
          college_email: m.college_email ?? "",
          mobile_number: m.mobile_number,
          role: "Team Member",
          team_name: [...m.teams].join("; "),
          events: m.events.join("; "),
          transaction_id: registration.transaction_id,
          amount: registration.amount ?? "",
          status: registration.status,
          created_at: registration.created_at,
        });
      }
    }

    exportToExcel(
      [
        { name: "Participants", rows },
        { name: "Team Details", rows: buildTeamRows() },
      ],
      "participants"
    );
  };

  // Shared by the main export's Sheet 2 and the standalone team-only CSV below — every member of
  // every team, one row each, tagged with which team/event/role they belong to.
  const buildTeamRows = (): Record<string, string | number>[] => {
    const rows: Record<string, string | number>[] = [];
    for (const team of teamGroups) {
      for (const member of team.members) {
        rows.push({
          event: team.eventName,
          department: team.department,
          team_name: team.teamName ?? "",
          role: member.is_leader ? "Leader" : "Team Member",
          full_name: member.full_name,
          college_name: member.college_name,
          college_email: member.college_email ?? "",
          mobile_number: member.mobile_number,
          status: team.status,
        });
      }
    }
    return rows;
  };

  // A dedicated download of just team rosters — every member of every team, one row each, without
  // the solo/individual registrations mixed in that the main export includes.
  const exportTeamsCSV = () => {
    exportToCSV(buildTeamRows(), "team-members");
  };

  return (
    <div>
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 h-5 w-5" />
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name, email, college, mobile, or transaction ID..."
            className="w-full pl-10 pr-4 py-3 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500"
          />
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="bg-zinc-900 text-white px-4 py-3 rounded-lg hover:bg-zinc-800 border border-zinc-700">
            <RefreshCw className="h-4 w-4" />
          </button>
          <button onClick={exportCSV} className="flex items-center gap-2 bg-green-600 text-white px-4 py-3 rounded-lg hover:bg-green-700">
            <Download className="h-4 w-4" /> Export Excel
          </button>
          <button
            onClick={() => setShowTeams(true)}
            className="flex items-center gap-2 bg-primary text-white px-4 py-3 rounded-lg hover:opacity-90"
          >
            <Users className="h-4 w-4" /> View Teams ({teamGroups.length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-zinc-400">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 bg-zinc-950 rounded-lg border border-zinc-800 text-zinc-400">
          No participants found
        </div>
      ) : (
        <div className="bg-zinc-950 rounded-lg border border-zinc-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-zinc-800">
              <thead className="bg-zinc-900">
                <tr>
                  {["Participant", "College & Contact", "Events", "Transaction ID", "Amount", "Status", "Actions"].map((h) => (
                    <th key={h} className="px-6 py-3 text-left text-xs font-medium text-zinc-400 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-zinc-950 divide-y divide-zinc-800">
                {filtered.map(({ registration, participant, events }) => (
                  <tr key={registration.id} className="hover:bg-zinc-900">
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-white">{participant.full_name}</div>
                      <div className="text-sm text-zinc-400">{participant.college_name}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-xs text-zinc-400">{participant.college_email ?? "—"}</div>
                      <div className="text-xs text-zinc-400">{participant.mobile_number}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        {events.slice(0, 2).map(({ registration_event, event, members }) => (
                          <span
                            key={registration_event.id}
                            title={registration_event.team_name ? `Team: ${registration_event.team_name}` : undefined}
                            className="px-2 py-1 bg-primary/10 text-primary rounded text-xs border border-primary/30"
                          >
                            {event.name}
                            {Boolean(event.is_team_event) && (
                              <span className={members.length > 1 ? "text-primary/70" : "text-yellow-400"}>
                                {" "}&middot; {members.length > 1 ? `${members.length} members` : "solo (no team added)"}
                              </span>
                            )}
                          </span>
                        ))}
                        {events.length > 2 && (
                          <span className="px-2 py-1 bg-zinc-900 text-zinc-400 rounded text-xs border border-zinc-700">
                            +{events.length - 2} more
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-mono text-white">{registration.transaction_id}</td>
                    <td className="px-6 py-4 text-sm text-white">
                      {registration.amount != null ? `₹${registration.amount}` : "—"}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full border capitalize ${STATUS_STYLES[registration.status]}`}
                        >
                          {registration.status}
                        </span>
                        {registration.status !== "confirmed" && (
                          <button
                            onClick={() => markAsPaid(registration.id, participant.full_name)}
                            title="Mark as paid — only after verifying the payment on Easebuzz"
                            className="text-green-400 hover:text-green-300"
                          >
                            <CheckCircle className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-medium space-x-2 whitespace-nowrap">
                      <button onClick={() => setSelected({ registration, participant, events })} className="text-blue-400 hover:text-blue-300">
                        <Eye className="h-4 w-4" />
                      </button>
                      <button onClick={() => deleteRegistration(registration.id)} className="text-red-400 hover:text-red-300">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50 p-4">
          <div className="bg-zinc-950 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-auto border border-zinc-800">
            <div className="flex justify-between items-center p-6 border-b border-zinc-800">
              <h3 className="text-xl font-semibold text-white">Registration Details</h3>
              <button onClick={() => setSelected(null)} className="text-zinc-400 hover:text-white">✕</button>
            </div>
            <div className="p-6 space-y-6">
              <Detail label="Full Name" value={selected.participant.full_name} />
              <div className="grid grid-cols-2 gap-4">
                <Detail label="College" value={selected.participant.college_name} />
                <Detail label="Email" value={selected.participant.college_email ?? "—"} />
                <Detail label="Mobile" value={selected.participant.mobile_number} />
                <Detail label="Transaction ID" value={selected.registration.transaction_id} />
                <Detail label="Amount" value={selected.registration.amount != null ? `₹${selected.registration.amount}` : "—"} />
                <Detail label="Payment Mode" value={selected.registration.payment_mode ?? "—"} />
                <Detail label="Gateway Payment ID" value={selected.registration.gateway_payment_id ?? "—"} />
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-400 mb-2">Registered Events</p>
                <div className="space-y-2">
                  {selected.events.map(({ registration_event, event, members }) => {
                    const teammates = members.filter((m) => !m.is_leader);
                    return (
                      <div key={registration_event.id} className="bg-zinc-900 rounded p-3 border border-zinc-800">
                        <p className="text-white font-medium">{event.name} <span className="text-xs text-zinc-400">({event.department})</span></p>
                        {registration_event.team_name && (
                          <p className="text-xs text-zinc-400">Team: {registration_event.team_name}</p>
                        )}
                        {teammates.length > 0 ? (
                          <div className="mt-2 space-y-1">
                            <p className="text-xs text-zinc-500">Team members:</p>
                            {teammates.map(({ participant }) => (
                              <p key={participant.id} className="text-xs text-zinc-400">
                                {participant.full_name} &middot; {participant.college_name} &middot; {participant.mobile_number}
                              </p>
                            ))}
                          </div>
                        ) : Boolean(event.is_team_event) && (
                          <p className="mt-2 text-xs text-yellow-500">
                            ⚠ No team members recorded — this person registered before the event was marked as a
                            team event, or submitted without adding teammates.
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`inline-flex px-3 py-1 rounded-full text-sm font-medium capitalize border ${STATUS_STYLES[selected.registration.status]}`}
                >
                  {selected.registration.status}
                </span>
                {selected.registration.status !== "confirmed" && (
                  <button
                    onClick={async () => {
                      await markAsPaid(selected.registration.id, selected.participant.full_name);
                      setSelected(null);
                    }}
                    className="flex items-center gap-1.5 bg-green-600 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-green-700"
                  >
                    <CheckCircle className="h-3.5 w-3.5" /> Mark as Paid
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {showTeams && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50 p-4">
          <div className="bg-zinc-950 rounded-lg max-w-3xl w-full max-h-[90vh] overflow-auto border border-zinc-800">
            <div className="flex justify-between items-center p-6 border-b border-zinc-800">
              <h3 className="text-xl font-semibold text-white">Team Rosters ({teamGroups.length})</h3>
              <div className="flex items-center gap-3">
                <button
                  onClick={exportTeamsCSV}
                  disabled={teamGroups.length === 0}
                  className="flex items-center gap-2 bg-green-600 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-green-700 disabled:opacity-40"
                >
                  <Download className="h-3.5 w-3.5" /> Export CSV
                </button>
                <button onClick={() => setShowTeams(false)} className="text-zinc-400 hover:text-white">✕</button>
              </div>
            </div>
            <div className="p-6 space-y-4">
              {teamGroups.length === 0 ? (
                <p className="text-center py-8 text-zinc-500">No team-event registrations found.</p>
              ) : (
                teamGroups.map((team) => (
                  <div key={team.key} className="bg-zinc-900 rounded-lg p-4 border border-zinc-800">
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div>
                        <p className="text-white font-medium">
                          {team.eventName} <span className="text-xs text-zinc-400">({team.department})</span>
                        </p>
                        <p className="text-sm text-primary">{team.teamName ?? <span className="text-yellow-500">No team name given</span>}</p>
                      </div>
                      <span
                        className={`shrink-0 inline-flex px-2 py-1 text-xs font-semibold rounded-full border capitalize ${STATUS_STYLES[team.status]}`}
                      >
                        {team.status}
                      </span>
                    </div>
                    <div className="mt-2 space-y-1">
                      {team.members.map((m, i) => (
                        <p key={i} className="text-xs text-zinc-300">
                          {m.is_leader && <span className="text-primary font-semibold">Leader · </span>}
                          {m.full_name} &middot; {m.college_name} &middot; {m.mobile_number}
                        </p>
                      ))}
                      {team.members.length <= 1 && (
                        <p className="text-xs text-yellow-500 mt-1">⚠ Only the leader — no team members added.</p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-sm font-medium text-zinc-400">{label}</p>
      <p className="text-white">{value}</p>
    </div>
  );
}
