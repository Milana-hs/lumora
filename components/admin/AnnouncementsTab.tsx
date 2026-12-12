"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { AnnouncementRow } from "@/types/db";

export default function AnnouncementsTab() {
  const [announcements, setAnnouncements] = useState<AnnouncementRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newAnnouncement, setNewAnnouncement] = useState({ title: "", body: "" });

  const load = () => {
    setLoading(true);
    fetch("/api/admin/announcements")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setAnnouncements(json.data as AnnouncementRow[]);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetch("/api/admin/announcements")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setAnnouncements(json.data as AnnouncementRow[]);
        setLoading(false);
      });
  }, []);

  const addAnnouncement = async () => {
    if (!newAnnouncement.title.trim() || !newAnnouncement.body.trim()) return;
    const res = await fetch("/api/admin/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newAnnouncement),
    });
    const result = await res.json();
    if (result.success) {
      setNewAnnouncement({ title: "", body: "" });
      setShowAdd(false);
      load();
    } else {
      alert(result.error ?? "Could not add announcement");
    }
  };

  const toggleActive = async (id: string, isActive: boolean) => {
    await fetch(`/api/admin/announcements/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !isActive }),
    });
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this announcement?")) return;
    await fetch(`/api/admin/announcements/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-white">Announcements ({announcements.length})</h2>
        <button onClick={() => setShowAdd((v) => !v)} className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:opacity-90">
          <Plus className="h-4 w-4" /> Add Announcement
        </button>
      </div>

      {showAdd && (
        <div className="bg-zinc-950 rounded-lg border border-zinc-800 p-4 mb-6 space-y-3">
          <input
            value={newAnnouncement.title}
            onChange={(e) => setNewAnnouncement((v) => ({ ...v, title: e.target.value }))}
            placeholder="Title"
            className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500"
          />
          <textarea
            value={newAnnouncement.body}
            onChange={(e) => setNewAnnouncement((v) => ({ ...v, body: e.target.value }))}
            placeholder="Message"
            rows={2}
            className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500"
          />
          <button onClick={addAnnouncement} className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700">
            Save
          </button>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-zinc-500">Loading...</div>
      ) : announcements.length === 0 ? (
        <div className="text-center py-12 bg-zinc-950 rounded-lg border border-zinc-800 text-zinc-500">No announcements yet.</div>
      ) : (
        <div className="space-y-3">
          {announcements.map((a) => (
            <div key={a.id} className="bg-zinc-950 border border-zinc-800 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-white">{a.title}</h3>
                <div className="flex items-center gap-3">
                  <span
                    className={`text-xs px-2 py-1 rounded-full border ${
                      a.is_active ? "bg-green-900 text-green-300 border-green-700" : "bg-zinc-800 text-zinc-400 border-zinc-700"
                    }`}
                  >
                    {a.is_active ? "Active" : "Inactive"}
                  </span>
                  <button onClick={() => toggleActive(a.id, Boolean(a.is_active))} className="text-yellow-400 hover:text-yellow-300 text-sm">
                    {a.is_active ? "Deactivate" : "Activate"}
                  </button>
                  <button onClick={() => remove(a.id)} className="text-red-400 hover:text-red-300">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <p className="text-sm text-zinc-400 mt-1">{a.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
