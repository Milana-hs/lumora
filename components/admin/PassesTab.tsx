"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle, Download, ExternalLink, XCircle } from "lucide-react";
import type { PassRegistrationRow, PassTier } from "@/types/db";
import { exportToCSV } from "./csv";

const TIER_LABELS: Record<PassTier, string> = {
  loyola_student: "Loyola Student (Free)",
  other_student: "Other College Student",
  family_member: "Family Member",
  open: "Open",
  group_leader: "Group Booking (Leader)",
  group_member: "Group Booking (Member)",
};

const TIER_FILTERS: (PassTier | "all")[] = [
  "all",
  "loyola_student",
  "other_student",
  "family_member",
  "open",
  "group_leader",
  "group_member",
];

const STATUS_STYLES: Record<string, string> = {
  confirmed: "bg-green-900/30 text-green-400 border-green-500/30",
  pending: "bg-yellow-900/30 text-yellow-400 border-yellow-500/30",
  rejected: "bg-red-900/30 text-red-400 border-red-500/30",
};

export default function PassesTab() {
  const [passes, setPasses] = useState<PassRegistrationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<PassTier | "all">("all");

  const load = () => {
    setLoading(true);
    fetch("/api/admin/passes")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setPasses(json.data as PassRegistrationRow[]);
        setLoading(false);
      });
  };

  useEffect(load, []);

  const setStatus = async (id: string, status: "confirmed" | "rejected") => {
    await fetch(`/api/admin/passes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  };

  const filtered = filter === "all" ? passes : passes.filter((p) => p.tier === filter);

  // Group members are stored as their own rows, linked back to the leader via student_pass_id —
  // build lookup maps both ways so the export can show a leader's full roster in one cell, and a
  // member's row can point back to which leader/group they belong to.
  const passesById = useMemo(() => new Map(passes.map((p) => [p.id, p])), [passes]);
  const membersByLeaderId = useMemo(() => {
    const map = new Map<string, PassRegistrationRow[]>();
    for (const p of passes) {
      if (p.tier !== "group_member" || !p.student_pass_id) continue;
      (map.get(p.student_pass_id) ?? map.set(p.student_pass_id, []).get(p.student_pass_id)!).push(p);
    }
    return map;
  }, [passes]);

  const exportCSV = () => {
    exportToCSV(
      filtered.map((p) => ({
        full_name: p.full_name,
        tier: TIER_LABELS[p.tier],
        mobile_number: p.mobile_number,
        email: p.email ?? "",
        college_name: p.college_name ?? "",
        group_leader_name: p.tier === "group_member" && p.student_pass_id ? passesById.get(p.student_pass_id)?.full_name ?? "" : "",
        group_members:
          p.tier === "group_leader"
            ? (membersByLeaderId.get(p.id) ?? []).map((m) => `${m.full_name} (${m.mobile_number})`).join("; ")
            : "",
        amount: p.amount,
        transaction_id: p.transaction_id ?? "",
        status: p.status,
        created_at: p.created_at,
      })),
      "passes"
    );
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-white">Live Show Passes ({passes.length})</h2>
        <button onClick={exportCSV} className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 text-sm">
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {TIER_FILTERS.map((t) => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            className={`px-3 py-1.5 rounded-lg text-sm ${
              filter === t ? "bg-primary text-white" : "bg-zinc-900 text-zinc-400 hover:text-white"
            }`}
          >
            {t === "all" ? "All" : TIER_LABELS[t]}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-zinc-500">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 bg-zinc-950 rounded-lg border border-zinc-800 text-zinc-500">No passes yet.</div>
      ) : (
        <div className="bg-zinc-950 rounded-lg border border-zinc-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-zinc-800">
              <thead className="bg-zinc-900">
                <tr>
                  {["Name", "Tier", "Mobile", "Details", "Amount", "Status", "Actions"].map((h) => (
                    <th key={h} className="px-4 py-2 text-left text-xs font-medium text-zinc-400 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-zinc-900">
                    <td className="px-4 py-3 text-sm text-white">{p.full_name}</td>
                    <td className="px-4 py-3 text-sm text-zinc-400">{TIER_LABELS[p.tier]}</td>
                    <td className="px-4 py-3 text-sm text-zinc-400">{p.mobile_number}</td>
                    <td className="px-4 py-3 text-sm text-zinc-400">
                      {p.tier === "loyola_student" && p.register_number}
                      {p.tier === "family_member" && p.relation}
                      {p.tier === "group_leader" && (
                        (membersByLeaderId.get(p.id) ?? []).length > 0
                          ? `${(membersByLeaderId.get(p.id) ?? []).length} members: ${(membersByLeaderId.get(p.id) ?? []).map((m) => m.full_name).join(", ")}`
                          : <span className="text-yellow-400">no members added</span>
                      )}
                      {p.tier === "group_member" && p.student_pass_id && (
                        <span>Group leader: {passesById.get(p.student_pass_id)?.full_name ?? "—"}</span>
                      )}
                      {p.tier === "open" && p.id_proof_image_path && (
                        <a
                          href={`/api/admin/files/${p.id_proof_image_path}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 text-primary hover:opacity-80"
                        >
                          {p.id_proof_type?.toUpperCase()}: {p.id_proof_number} <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-zinc-400">₹{p.amount}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-xs border ${STATUS_STYLES[p.status]}`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 space-x-2 whitespace-nowrap">
                      {p.status !== "confirmed" && (
                        <button onClick={() => setStatus(p.id, "confirmed")} className="text-green-400 hover:text-green-300" title="Confirm">
                          <CheckCircle className="h-4 w-4" />
                        </button>
                      )}
                      {p.status !== "rejected" && (
                        <button onClick={() => setStatus(p.id, "rejected")} className="text-red-400 hover:text-red-300" title="Reject">
                          <XCircle className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
