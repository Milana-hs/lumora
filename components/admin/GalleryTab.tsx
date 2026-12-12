"use client";

import { useEffect, useState } from "react";
import { RefreshCw, Trash2 } from "lucide-react";
import type { GallerySubmissionRow } from "@/types/db";

export default function GalleryTab() {
  const [submissions, setSubmissions] = useState<GallerySubmissionRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    const res = await fetch("/api/gallery");
    const json = await res.json();
    if (json.success) setSubmissions(json.data as GallerySubmissionRow[]);
    setLoading(false);
  };

  const load = () => {
    setLoading(true);
    fetchData();
  };

  useEffect(() => {
    fetch("/api/gallery")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setSubmissions(json.data as GallerySubmissionRow[]);
        setLoading(false);
      });
  }, []);

  const setStatus = async (id: string, status: "pending" | "approved" | "rejected") => {
    await fetch(`/api/gallery/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this submission?")) return;
    await fetch(`/api/gallery/${id}`, { method: "DELETE" });
    load();
  };

  const pending = submissions.filter((s) => s.status === "pending");
  const approved = submissions.filter((s) => s.status === "approved");
  const rejected = submissions.filter((s) => s.status === "rejected");

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-white">Image Gallery Submissions</h2>
        <button onClick={load} className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:opacity-90">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Stat label="Pending Review" count={pending.length} color="text-orange-500" />
        <Stat label="Approved" count={approved.length} color="text-green-500" />
        <Stat label="Rejected" count={rejected.length} color="text-red-500" />
      </div>

      {loading ? (
        <div className="text-center py-12 text-zinc-400">Loading...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div>
            <h3 className="text-lg font-semibold mb-4 text-orange-400">Pending Review ({pending.length})</h3>
            {pending.length === 0 ? (
              <EmptyCard text="No pending submissions" />
            ) : (
              <div className="space-y-4">
                {pending.map((s) => (
                  <div key={s.id} className="border border-zinc-800 rounded-lg p-4 bg-zinc-950">
                    <img src={`/api/gallery/image/${s.id}`} alt={s.alt_text} className="w-full h-48 object-cover rounded-md mb-3" />
                    <p className="text-sm text-zinc-300 mb-3">{s.alt_text}</p>
                    <div className="flex gap-2">
                      <button onClick={() => setStatus(s.id, "approved")} className="flex-1 bg-green-600 text-white py-2 px-3 rounded text-sm hover:bg-green-700">
                        Approve
                      </button>
                      <button onClick={() => setStatus(s.id, "rejected")} className="flex-1 bg-red-600 text-white py-2 px-3 rounded text-sm hover:bg-red-700">
                        Reject
                      </button>
                      <button onClick={() => remove(s.id)} className="bg-zinc-700 text-white py-2 px-3 rounded text-sm hover:bg-zinc-800">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-8">
            <div>
              <h3 className="text-lg font-semibold mb-4 text-green-400">Approved ({approved.length})</h3>
              {approved.length === 0 ? (
                <EmptyCard text="No approved images yet" />
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  {approved.map((s) => (
                    <ThumbCard key={s.id} submission={s} onRevoke={() => setStatus(s.id, "pending")} onDelete={() => remove(s.id)} revokeLabel="Revoke" />
                  ))}
                </div>
              )}
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4 text-red-400">Rejected ({rejected.length})</h3>
              {rejected.length === 0 ? (
                <EmptyCard text="No rejected images" />
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  {rejected.map((s) => (
                    <ThumbCard key={s.id} submission={s} onRevoke={() => setStatus(s.id, "pending")} onDelete={() => remove(s.id)} revokeLabel="Restore" />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ label, count, color }: { label: string; count: number; color: string }) {
  return (
    <div className="bg-zinc-900 p-4 rounded-lg text-center">
      <div className={`text-2xl font-bold ${color}`}>{count}</div>
      <div className="text-zinc-400">{label}</div>
    </div>
  );
}

function EmptyCard({ text }: { text: string }) {
  return (
    <div className="bg-zinc-900 rounded-lg p-6 text-center">
      <p className="text-zinc-400">{text}</p>
    </div>
  );
}

function ThumbCard({
  submission,
  onRevoke,
  onDelete,
  revokeLabel,
}: {
  submission: GallerySubmissionRow;
  onRevoke: () => void;
  onDelete: () => void;
  revokeLabel: string;
}) {
  return (
    <div className="border border-zinc-800 rounded-lg p-3 bg-zinc-950">
      <img src={`/api/gallery/image/${submission.id}`} alt={submission.alt_text} className="w-full h-32 object-cover rounded-md mb-2" />
      <p className="text-xs text-zinc-300 truncate mb-2">{submission.alt_text}</p>
      <div className="flex gap-2">
        <button onClick={onRevoke} className="flex-1 bg-yellow-600 text-white py-1 px-2 rounded text-xs hover:bg-yellow-700">
          {revokeLabel}
        </button>
        <button onClick={onDelete} className="bg-zinc-700 text-white py-1 px-2 rounded text-xs hover:bg-zinc-800">
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
