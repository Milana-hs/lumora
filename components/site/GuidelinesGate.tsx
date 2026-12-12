"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck, X } from "lucide-react";
import { PARTICIPATION_GUIDELINES } from "@/lib/guidelines-content";

const SESSION_KEY = "lumora_guidelines_seen";
// A short excerpt, not the full 20-point list — this is a heads-up, not the whole document.
// The "Read full guidelines" link covers the rest.
const PREVIEW_COUNT = 6;

/**
 * Shown once per browser session on the homepage. Dismissible, not a hard wall — closing it
 * (or navigating straight to another page without ever seeing it) doesn't block browsing.
 */
export default function GuidelinesGate() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!window.sessionStorage.getItem(SESSION_KEY)) setOpen(true);
  }, []);

  const dismiss = () => {
    window.sessionStorage.setItem(SESSION_KEY, "1");
    setOpen(false);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xl">
      <div className="premium-card relative w-full max-w-lg max-h-[85vh] overflow-y-auto p-6">
        <button onClick={dismiss} aria-label="Close" className="absolute top-4 right-4 text-zinc-400 hover:text-white">
          <X className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2 mb-2">
          <ShieldCheck className="h-5 w-5 text-primary" />
          <h2 className="text-xl font-bold text-white">Before you dive in</h2>
        </div>
        <p className="text-zinc-400 text-sm mb-5">
          A quick summary of the LUMORA 2026 General Guidelines that apply to everyone.
        </p>

        <ol className="space-y-3 mb-5">
          {PARTICIPATION_GUIDELINES.slice(0, PREVIEW_COUNT).map((item, i) => (
            <li key={i} className="flex gap-3">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-[0.65rem] font-semibold text-zinc-300">
                {i + 1}
              </span>
              <p className="text-sm leading-6 text-zinc-300">{item}</p>
            </li>
          ))}
        </ol>

        <Link href="/guidelines" onClick={dismiss} className="text-sm text-primary hover:opacity-80 font-medium">
          Read the full guidelines &rarr;
        </Link>

        <button onClick={dismiss} className="premium-button w-full mt-5 py-2.5">
          Got it, continue
        </button>
      </div>
    </div>
  );
}
