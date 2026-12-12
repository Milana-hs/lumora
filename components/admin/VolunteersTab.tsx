"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";

interface VolunteerListItem {
  id: string;
  name: string;
  is_active: 0 | 1;
  created_at: string;
}

export default function VolunteersTab() {
  const [volunteers, setVolunteers] = useState<VolunteerListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newVolunteer, setNewVolunteer] = useState({ name: "", password: "" });

  const fetchData = async () => {
    const res = await fetch("/api/admin/volunteers");
    const json = await res.json();
    if (json.success) setVolunteers(json.data as VolunteerListItem[]);
    setLoading(false);
  };

  const load = () => {
    setLoading(true);
    fetchData();
  };

  useEffect(() => {
    fetch("/api/admin/volunteers")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setVolunteers(json.data as VolunteerListItem[]);
        setLoading(false);
      });
  }, []);

  const addVolunteer = async () => {
    if (!newVolunteer.name.trim() || !newVolunteer.password.trim()) return;
    const res = await fetch("/api/admin/volunteers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newVolunteer),
    });
    const result = await res.json();
    if (result.success) {
      setNewVolunteer({ name: "", password: "" });
      load();
    } else {
      alert(result.error ?? "Could not add volunteer");
    }
  };

  const toggleActive = async (id: string, isActive: boolean) => {
    await fetch(`/api/admin/volunteers/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !isActive }),
    });
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this volunteer?")) return;
    await fetch(`/api/admin/volunteers/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div>
      <h2 className="text-xl font-semibold text-white mb-6">Manage Volunteers</h2>

      <div className="bg-zinc-950 rounded-lg border border-zinc-800 p-6 mb-6">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
          <Plus className="h-5 w-5 mr-2 text-green-400" /> Add New Volunteer
        </h3>
        <div className="grid md:grid-cols-3 gap-4">
          <input
            value={newVolunteer.name}
            onChange={(e) => setNewVolunteer((v) => ({ ...v, name: e.target.value }))}
            placeholder="Volunteer name"
            className="px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500"
          />
          <input
            value={newVolunteer.password}
            onChange={(e) => setNewVolunteer((v) => ({ ...v, password: e.target.value }))}
            placeholder="Password"
            className="px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500"
          />
          <button
            onClick={addVolunteer}
            disabled={!newVolunteer.name.trim() || !newVolunteer.password.trim()}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Plus className="h-4 w-4" /> Add Volunteer
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-zinc-400">Loading...</div>
      ) : (
        <div className="bg-zinc-950 rounded-lg border border-zinc-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-zinc-800">
              <thead className="bg-zinc-900">
                <tr>
                  {["Volunteer", "Status", "Created", "Actions"].map((h) => (
                    <th key={h} className="px-6 py-3 text-left text-xs font-medium text-zinc-400 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-zinc-950 divide-y divide-zinc-800">
                {volunteers.map((v) => (
                  <tr key={v.id} className="hover:bg-zinc-900">
                    <td className="px-6 py-4 text-white">{v.name}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full border ${
                          v.is_active
                            ? "bg-green-900 text-green-300 border-green-700"
                            : "bg-red-900 text-red-300 border-red-700"
                        }`}
                      >
                        {v.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-zinc-400">{new Date(v.created_at).toLocaleDateString()}</td>
                    <td className="px-6 py-4 space-x-3">
                      <button onClick={() => toggleActive(v.id, Boolean(v.is_active))} className="text-yellow-400 hover:text-yellow-300 text-sm">
                        {v.is_active ? "Deactivate" : "Activate"}
                      </button>
                      <button onClick={() => remove(v.id)} className="text-red-400 hover:text-red-300">
                        <Trash2 className="h-4 w-4 inline" />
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
