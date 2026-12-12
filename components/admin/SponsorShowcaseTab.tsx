"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { SponsorShowcaseRow, SponsorTier } from "@/types/db";

const TIERS: SponsorTier[] = ["title", "gold", "silver", "partner"];
const EMPTY_FORM = { name: "", tier: "partner" as SponsorTier, website_url: "" };

export default function SponsorShowcaseTab() {
  const [sponsors, setSponsors] = useState<SponsorShowcaseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const load = () => {
    setLoading(true);
    fetch("/api/admin/sponsor-showcase")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setSponsors(json.data as SponsorShowcaseRow[]);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetch("/api/admin/sponsor-showcase")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setSponsors(json.data as SponsorShowcaseRow[]);
        setLoading(false);
      });
  }, []);

  const addSponsor = async () => {
    if (!form.name.trim()) return;
    const fd = new FormData();
    fd.append("name", form.name.trim());
    fd.append("tier", form.tier);
    fd.append("website_url", form.website_url.trim());
    const res = await fetch("/api/admin/sponsor-showcase", { method: "POST", body: fd });
    const result = await res.json();
    if (result.success) {
      setForm(EMPTY_FORM);
      setShowAdd(false);
      load();
    } else {
      alert(result.error ?? "Could not add sponsor");
    }
  };

  const uploadLogo = async (id: string, file: File) => {
    const fd = new FormData();
    fd.append("logo", file);
    await fetch(`/api/admin/sponsor-showcase/${id}`, { method: "PATCH", body: fd });
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this sponsor?")) return;
    await fetch(`/api/admin/sponsor-showcase/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-white">Sponsor Showcase ({sponsors.length})</h2>
        <button onClick={() => setShowAdd((v) => !v)} className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:opacity-90">
          <Plus className="h-4 w-4" /> Add Sponsor
        </button>
      </div>

      {showAdd && (
        <div className="bg-zinc-950 rounded-lg border border-zinc-800 p-4 mb-6 grid md:grid-cols-3 gap-3">
          <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Sponsor name" className="px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500" />
          <select value={form.tier} onChange={(e) => setForm((f) => ({ ...f, tier: e.target.value as SponsorTier }))} className="px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white">
            {TIERS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <input value={form.website_url} onChange={(e) => setForm((f) => ({ ...f, website_url: e.target.value }))} placeholder="Website URL (optional)" className="px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500" />
          <button onClick={addSponsor} className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 md:col-span-3">
            Save
          </button>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-zinc-500">Loading...</div>
      ) : sponsors.length === 0 ? (
        <div className="text-center py-12 bg-zinc-950 rounded-lg border border-zinc-800 text-zinc-500">No sponsors added yet.</div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sponsors.map((s) => (
            <div key={s.id} className="bg-zinc-950 border border-zinc-800 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-white">{s.name}</p>
                  <p className="text-xs text-zinc-500 capitalize">{s.tier}</p>
                </div>
                <button onClick={() => remove(s.id)} className="text-red-400 hover:text-red-300">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              {s.logo_path && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.logo_path} alt={s.name} className="h-12 object-contain mt-3" />
              )}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => e.target.files?.[0] && uploadLogo(s.id, e.target.files[0])}
                className="mt-3 text-xs text-zinc-400"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
