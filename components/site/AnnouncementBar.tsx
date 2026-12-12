"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { AnnouncementRow } from "@/types/db";

export default function AnnouncementBar() {
  const [announcements, setAnnouncements] = useState<AnnouncementRow[]>([]);
  const [index, setIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    fetch("/api/announcements")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setAnnouncements(json.data as AnnouncementRow[]);
      });
  }, []);

  useEffect(() => {
    if (announcements.length < 2) return;
    const interval = setInterval(() => setIndex((i) => (i + 1) % announcements.length), 6000);
    return () => clearInterval(interval);
  }, [announcements.length]);

  if (dismissed || announcements.length === 0) return null;

  const current = announcements[index];

  return (
    <div className="bg-white text-sm text-black">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2 sm:px-6 lg:px-8">
        <p className="truncate">
          <span className="font-black text-primary">{current.title}:</span> {current.body}
        </p>
        <button onClick={() => setDismissed(true)} aria-label="Dismiss announcement" className="shrink-0 rounded-full p-1 hover:bg-black/5">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
