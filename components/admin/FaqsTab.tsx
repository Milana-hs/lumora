"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { FaqRow } from "@/types/db";

export default function FaqsTab() {
  const [faqs, setFaqs] = useState<FaqRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newFaq, setNewFaq] = useState({ question: "", answer: "" });

  const load = () => {
    setLoading(true);
    fetch("/api/admin/faqs")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setFaqs(json.data as FaqRow[]);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetch("/api/admin/faqs")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setFaqs(json.data as FaqRow[]);
        setLoading(false);
      });
  }, []);

  const addFaq = async () => {
    if (!newFaq.question.trim() || !newFaq.answer.trim()) return;
    const res = await fetch("/api/admin/faqs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newFaq),
    });
    const result = await res.json();
    if (result.success) {
      setNewFaq({ question: "", answer: "" });
      setShowAdd(false);
      load();
    } else {
      alert(result.error ?? "Could not add FAQ");
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this FAQ?")) return;
    await fetch(`/api/admin/faqs/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-white">FAQs ({faqs.length})</h2>
        <button onClick={() => setShowAdd((v) => !v)} className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:opacity-90">
          <Plus className="h-4 w-4" /> Add FAQ
        </button>
      </div>

      {showAdd && (
        <div className="bg-zinc-950 rounded-lg border border-zinc-800 p-4 mb-6 space-y-3">
          <input
            value={newFaq.question}
            onChange={(e) => setNewFaq((v) => ({ ...v, question: e.target.value }))}
            placeholder="Question"
            className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500"
          />
          <textarea
            value={newFaq.answer}
            onChange={(e) => setNewFaq((v) => ({ ...v, answer: e.target.value }))}
            placeholder="Answer"
            rows={3}
            className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500"
          />
          <button onClick={addFaq} className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700">
            Save
          </button>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-zinc-500">Loading...</div>
      ) : faqs.length === 0 ? (
        <div className="text-center py-12 bg-zinc-950 rounded-lg border border-zinc-800 text-zinc-500">No FAQs yet.</div>
      ) : (
        <div className="space-y-3">
          {faqs.map((faq) => (
            <div key={faq.id} className="bg-zinc-950 border border-zinc-800 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-white">{faq.question}</h3>
                <button onClick={() => remove(faq.id)} className="text-red-400 hover:text-red-300">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <p className="text-sm text-zinc-400 mt-1">{faq.answer}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
