"use client";

import { useEffect, useState } from "react";
import { CircleQuestionMark, Sparkles, Sparkle } from "lucide-react";
import TiltCard from "./TiltCard";

const GUEST_NAME = "Job Kurian";

/**
 * Teaser card for the headline guest. Renders a silhouette/spotlight placeholder that
 * degrades gracefully if `/public/assets/mystery.jpg` hasn't been added yet — the photo is
 * layered on with a CSS background-image (which just silently no-ops on a 404) rather than
 * an <img>, so there's never a broken-image icon, only ever the placeholder glow underneath.
 *
 * Hovering the card surfaces a "Reveal" button; clicking it swaps to the real guest photo
 * (admin-uploaded via Settings → "Live Show Guest — Revealed Photo") and names them. Purely
 * client-side and per-viewer — reloading resets it, so the mystery stays intact for the next
 * visitor. Until a real photo is uploaded, the reveal just drops the grayscale/blur treatment
 * on the same silhouette graphic — not a real face, so the setting should be filled in before
 * this goes fully public.
 */
export default function MysteryGuest() {
  const [hovering, setHovering] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [guestPhoto, setGuestPhoto] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/settings")
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data.live_show_guest_photo) {
          setGuestPhoto(json.data.live_show_guest_photo as string);
        }
      })
      .catch(() => {});
  }, []);

  const revealedImage = guestPhoto ?? "/assets/mystery.jpg";

  return (
    <section className="section-shell">
      <div className="grid items-center gap-10 lg:grid-cols-[1fr_1fr]">
        <TiltCard>
          <div
            className="premium-card group relative aspect-4/5 w-full max-w-md mx-auto overflow-hidden lg:mx-0"
            onMouseEnter={() => setHovering(true)}
            onMouseLeave={() => setHovering(false)}
          >
            {/* Fallback gradient shows whenever the active image is missing or hasn't been added yet. */}
            <div className="absolute inset-0 bg-linear-to-br from-zinc-900 via-black to-zinc-900" />
            <div
              className={`absolute inset-0 bg-cover bg-center transition-all duration-700 ease-out group-hover:scale-105 ${
                revealed ? "opacity-100 grayscale-0 contrast-100" : "opacity-80 grayscale contrast-125"
              }`}
              style={{ backgroundImage: `url(${revealed ? revealedImage : "/assets/mystery.jpg"})` }}
            />
            <div
              className={`absolute inset-0 bg-linear-to-t transition-opacity duration-700 ${
                revealed ? "from-black/70 via-black/10 to-transparent" : "from-black/90 via-black/40 to-black/10"
              }`}
            />

            {!revealed && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-center">
                <div className="relative flex h-24 w-24 items-center justify-center">
                  <span className="absolute inset-0 rounded-full bg-primary/25 blur-2xl animate-mystery-glow" />
                  <CircleQuestionMark className="relative h-16 w-16 text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.6)]" strokeWidth={1.5} />
                </div>

                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className={`premium-button px-6 py-2.5 transition-all duration-300 ${
                    hovering ? "opacity-100 translate-y-0" : "opacity-80 translate-y-0 sm:opacity-0 sm:translate-y-2"
                  }`}
                >
                  Reveal
                </button>

                <span
                  className={`rounded-full border border-white/15 bg-black/50 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-white backdrop-blur-sm transition-opacity duration-300 ${
                    hovering ? "opacity-0" : "opacity-100"
                  }`}
                >
                  Reveal coming soon
                </span>
              </div>
            )}

            {revealed && (
              <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-1.5 p-6 text-center">
                <Sparkle className="h-5 w-5 text-primary" />
                <span className="text-2xl font-black text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.6)]">{GUEST_NAME}</span>
              </div>
            )}
          </div>
        </TiltCard>

        <div>
          <span className="section-kicker inline-flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5" /> Special Guest
          </span>
          {revealed ? (
            <>
              <h2 className="section-title">{GUEST_NAME} is joining Lumora 2026.</h2>
              <p className="section-copy mt-4">Catch a live performance from {GUEST_NAME} — details coming soon.</p>
            </>
          ) : (
            <>
              <h2 className="section-title">Somebody big is joining Lumora 2026.</h2>
              <p className="section-copy mt-4">
                We're keeping this one under wraps for now. Hover the card and hit reveal to find out.
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
