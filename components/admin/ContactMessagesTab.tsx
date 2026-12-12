"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import type { ContactMessageRow } from "@/types/db";

export default function ContactMessagesTab() {
  const [messages, setMessages] = useState<ContactMessageRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    fetch("/api/admin/contact-messages")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setMessages(json.data as ContactMessageRow[]);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetch("/api/admin/contact-messages")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setMessages(json.data as ContactMessageRow[]);
        setLoading(false);
      });
  }, []);

  const remove = async (id: string) => {
    if (!confirm("Delete this message?")) return;
    await fetch(`/api/admin/contact-messages/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div>
      <h2 className="text-xl font-semibold text-white mb-6">Contact Messages ({messages.length})</h2>

      {loading ? (
        <div className="text-center py-12 text-zinc-500">Loading...</div>
      ) : messages.length === 0 ? (
        <div className="text-center py-12 bg-zinc-950 rounded-lg border border-zinc-800 text-zinc-500">No messages yet.</div>
      ) : (
        <div className="space-y-3">
          {messages.map((m) => (
            <div key={m.id} className="bg-zinc-950 border border-zinc-800 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-white">{m.name}</p>
                  <p className="text-xs text-zinc-500">{m.email}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-zinc-500">{new Date(m.created_at).toLocaleString()}</span>
                  <button onClick={() => remove(m.id)} className="text-red-400 hover:text-red-300">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <p className="text-sm text-zinc-400 mt-2">{m.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
