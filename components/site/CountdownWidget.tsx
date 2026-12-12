"use client";

import { useEffect, useState } from "react";
import { siteConfig } from "@/lib/site-config";

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function getTimeLeft(): TimeLeft | null {
  const diff = new Date(siteConfig.festStartDate).getTime() - Date.now();
  if (diff <= 0) return null;

  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

export default function CountdownWidget({ className = "" }: { className?: string }) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null | undefined>(undefined);

  useEffect(() => {
    const tick = () => setTimeLeft(getTimeLeft());
    const initial = setTimeout(tick, 0);
    const interval = setInterval(tick, 1000);
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
    };
  }, []);

  // undefined = not yet mounted (avoid SSR/client mismatch); render nothing that first tick.
  if (timeLeft === undefined) {
    return <div className={`h-20 ${className}`} aria-hidden />;
  }

  if (timeLeft === null) {
    return (
      <div className={`premium-card px-5 py-3 text-lg font-semibold text-primary ${className}`}>Lumora is live!</div>
    );
  }

  const units: [string, number][] = [
    ["Days", timeLeft.days],
    ["Hours", timeLeft.hours],
    ["Min", timeLeft.minutes],
    ["Sec", timeLeft.seconds],
  ];

  return (
    <div className={`premium-card flex gap-2 p-2 sm:gap-3 ${className}`}>
      {units.map(([label, value]) => (
        <div key={label} className="relative min-w-16 rounded-2xl border border-white/10 bg-black/45 px-3 py-3 text-center sm:min-w-22 sm:px-5">
          <div className="text-3xl sm:text-4xl font-black text-white tabular-nums">
            {String(value).padStart(2, "0")}
          </div>
          <div className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-zinc-400">{label}</div>
        </div>
      ))}
    </div>
  );
}
