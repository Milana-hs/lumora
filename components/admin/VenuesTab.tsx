"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { VenueRow } from "@/types/db";

export default function VenuesTab() {
  const [venues, setVenues] = useState<VenueRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newVenue, setNewVenue] = useState({ name: "", description: "" });

  const load = () => {
    setLoading(true);
    fetch("/api/admin/venues")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setVenues(json.data as VenueRow[]);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetch("/api/admin/venues")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setVenues(json.data as VenueRow[]);
        setLoading(false);
      });
  }, []);

  const addVenue = async () => {
    if (!newVenue.name.trim()) return;
    const fd = new FormData();
    fd.append("name", newVenue.name.trim());
    fd.append("description", newVenue.description.trim());
    const res = await fetch("/api/admin/venues", { method: "POST", body: fd });
    const result = await res.json();
    if (result.success) {
      setNewVenue({ name: "", description: "" });
      setShowAdd(false);
      load();
    } else {
      alert(result.error ?? "Could not add venue");
    }
  };

  const updateDescription = async (id: string, description: string) => {
    const fd = new FormData();
    fd.append("description", description);
    await fetch(`/api/admin/venues/${id}`, { method: "PATCH", body: fd });
  };

  const uploadImage = async (id: string, file: File) => {
    const fd = new FormData();
    fd.append("image", file);
    await fetch(`/api/admin/venues/${id}`, { method: "PATCH", body: fd });
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this venue?")) return;
    await fetch(`/api/admin/venues/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-white">Venues ({venues.length})</h2>
        <button onClick={() => setShowAdd((v) => !v)} className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:opacity-90">
          <Plus className="h-4 w-4" /> Add Venue
        </button>
      </div>

      {showAdd && (
        <div className="bg-zinc-950 rounded-lg border border-zinc-800 p-4 mb-6 space-y-3">
          <input
            value={newVenue.name}
            onChange={(e) => setNewVenue((v) => ({ ...v, name: e.target.value }))}
            placeholder="Venue name"
            className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500"
          />
          <textarea
            value={newVenue.description}
            onChange={(e) => setNewVenue((v) => ({ ...v, description: e.target.value }))}
            placeholder="Short description"
            rows={2}
            className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500"
          />
          <button onClick={addVenue} className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700">
            Save
          </button>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-zinc-500">Loading...</div>
      ) : (
        <div className="space-y-3">
          {venues.map((venue) => (
            <div key={venue.id} className="bg-zinc-950 border border-zinc-800 rounded-lg p-4 flex flex-col sm:flex-row gap-4">
              {venue.image_path && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={venue.image_path} alt={venue.name} className="w-full sm:w-32 h-20 object-cover rounded" />
              )}
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-white">{venue.name}</h3>
                  <button onClick={() => remove(venue.id)} className="text-red-400 hover:text-red-300">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <textarea
                  defaultValue={venue.description ?? ""}
                  onBlur={(e) => updateDescription(venue.id, e.target.value)}
                  rows={2}
                  className="w-full mt-2 px-2 py-1 bg-zinc-900 border border-zinc-700 rounded text-sm text-white"
                />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => e.target.files?.[0] && uploadImage(venue.id, e.target.files[0])}
                  className="mt-2 text-xs text-zinc-400"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
