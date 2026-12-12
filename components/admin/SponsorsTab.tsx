"use client";

import { useEffect, useState } from "react";
import { Download, Mail, Phone, RefreshCw, Trash2 } from "lucide-react";
import type { SponsorRow } from "@/types/db";
import { exportToCSV } from "./csv";

export default function SponsorsTab() {
  const [sponsors, setSponsors] = useState<SponsorRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    const res = await fetch("/api/admin/sponsors");
    const json = await res.json();
    if (json.success) setSponsors(json.data as SponsorRow[]);
    setLoading(false);
  };

  const load = () => {
    setLoading(true);
    fetchData();
  };

  useEffect(() => {
    fetch("/api/admin/sponsors")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setSponsors(json.data as SponsorRow[]);
        setLoading(false);
      });
  }, []);

  const remove = async (id: string) => {
    if (!confirm("Delete this sponsor inquiry?")) return;
    await fetch(`/api/admin/sponsors/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-white">Sponsorship Inquiries</h2>
        <div className="flex gap-2">
          <button onClick={load} className="bg-zinc-800 text-white px-4 py-2 rounded-lg hover:bg-zinc-700">
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            onClick={() => exportToCSV(sponsors, "sponsors")}
            className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
          >
            <Download className="h-4 w-4" /> Export CSV
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-zinc-400">Loading...</div>
      ) : sponsors.length === 0 ? (
        <div className="text-center py-12 bg-zinc-950 rounded-lg border border-zinc-800 text-zinc-400">
          No sponsorship inquiries found
        </div>
      ) : (
        <div className="bg-zinc-950 rounded-lg border border-zinc-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-zinc-800">
              <thead className="bg-zinc-900">
                <tr>
                  {["Company", "Contact", "Type", "Message", "Date", "Actions"].map((h) => (
                    <th key={h} className="px-6 py-3 text-left text-xs font-medium text-zinc-400 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-zinc-950 divide-y divide-zinc-800">
                {sponsors.map((sponsor) => (
                  <tr key={sponsor.id} className="hover:bg-zinc-900">
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-white">{sponsor.company_name}</div>
                      <div className="text-sm text-zinc-400">{sponsor.contact_person}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-white">
                      <div className="flex items-center gap-1"><Mail className="h-3 w-3 text-zinc-400" />{sponsor.email}</div>
                      <div className="flex items-center gap-1"><Phone className="h-3 w-3 text-zinc-400" />{sponsor.phone}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-primary/10 text-primary rounded text-xs border border-primary/30">
                        {sponsor.sponsorship_type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-white max-w-xs truncate">{sponsor.message || "No message"}</td>
                    <td className="px-6 py-4 text-sm text-zinc-400">{new Date(sponsor.created_at).toLocaleDateString()}</td>
                    <td className="px-6 py-4">
                      <button onClick={() => remove(sponsor.id)} className="text-red-400 hover:text-red-300">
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
    </div>
  );
}
