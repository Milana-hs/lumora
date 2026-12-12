"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { CoordinatorRow } from "@/types/db";

const EMPTY_FORM = { name: "", role: "", department: "", phone: "", email: "" };

export default function CoordinatorsTab() {
  const [coordinators, setCoordinators] = useState<CoordinatorRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const load = () => {
    setLoading(true);
    fetch("/api/admin/coordinators")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setCoordinators(json.data as CoordinatorRow[]);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetch("/api/admin/coordinators")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setCoordinators(json.data as CoordinatorRow[]);
        setLoading(false);
      });
  }, []);

  const addCoordinator = async () => {
    if (!form.name.trim() || !form.role.trim()) return;
    const fd = new FormData();
    Object.entries(form).forEach(([key, value]) => fd.append(key, value.trim()));
    const res = await fetch("/api/admin/coordinators", { method: "POST", body: fd });
    const result = await res.json();
    if (result.success) {
      setForm(EMPTY_FORM);
      setShowAdd(false);
      load();
    } else {
      alert(result.error ?? "Could not add coordinator");
    }
  };

  const uploadPhoto = async (id: string, file: File) => {
    const fd = new FormData();
    fd.append("photo", file);
    await fetch(`/api/admin/coordinators/${id}`, { method: "PATCH", body: fd });
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this coordinator?")) return;
    await fetch(`/api/admin/coordinators/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-white">Team & Coordinators ({coordinators.length})</h2>
        <button onClick={() => setShowAdd((v) => !v)} className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:opacity-90">
          <Plus className="h-4 w-4" /> Add Coordinator
        </button>
      </div>

      {showAdd && (
        <div className="bg-zinc-950 rounded-lg border border-zinc-800 p-4 mb-6 grid md:grid-cols-2 gap-3">
          <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Name" className="px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500" />
          <input value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))} placeholder="Role (e.g. Faculty Coordinator)" className="px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500" />
          <input value={form.department} onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))} placeholder="Department (optional)" className="px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500" />
          <input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="Phone (optional)" className="px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500" />
          <input value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="Email (optional)" className="px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500" />
          <button onClick={addCoordinator} className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700">
            Save
          </button>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-zinc-500">Loading...</div>
      ) : coordinators.length === 0 ? (
        <div className="text-center py-12 bg-zinc-950 rounded-lg border border-zinc-800 text-zinc-500">No coordinators added yet.</div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {coordinators.map((c) => (
            <div key={c.id} className="bg-zinc-950 border border-zinc-800 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-white">{c.name}</p>
                  <p className="text-xs text-zinc-500">{c.role}</p>
                </div>
                <button onClick={() => remove(c.id)} className="text-red-400 hover:text-red-300">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              {c.department && <p className="text-xs text-zinc-500 mt-2">{c.department}</p>}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadPhoto(c.id, file);
                  e.target.value = "";
                }}
                className="mt-3 text-xs text-zinc-400"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
