"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { Ticket } from "lucide-react";

export interface MenuLink {
  href: string;
  label: string;
}

interface MobileMenuOverlayProps {
  open: boolean;
  onClose: () => void;
  links: MenuLink[];
  /** Secondary links (the desktop nav's "More" dropdown) — rendered smaller, below a divider. */
  moreLinks?: MenuLink[];
}

export default function MobileMenuOverlay({ open, onClose, links, moreLinks = [] }: MobileMenuOverlayProps) {
  const bgRefs = useRef<(HTMLDivElement | null)[]>([]);
  const linksRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    const bgs = bgRefs.current.filter(Boolean);
    const linkEls = linksRef.current ? Array.from(linksRef.current.querySelectorAll(".overlay-link")) : [];

    // Establish the closed state synchronously via a standalone gsap.set() — not by relying on
    // a paused timeline's queued .set() calls, which only render once the timeline actually
    // plays forward past them. Since the [open] effect below calls .reverse() unconditionally
    // (including on first mount, when the menu was never opened), reverse() on a timeline that
    // has never played forward is a no-op: it leaves every element at its default CSS state —
    // fully opaque, unscaled — rendered right on top of the page underneath, just not clickable.
    // That's the "menu content visible when it should be closed" bug. Setting the hidden state
    // directly here guarantees it's correct regardless of what the timeline itself does.
    gsap.set(bgs, { scaleY: 0 });
    gsap.set(linkEls, { opacity: 0, y: 24 });

    const tl = gsap.timeline({ paused: true });
    tl.to(bgs, { scaleY: 1, duration: 0.6, stagger: 0.08, ease: "power3.inOut" });
    tl.to(linkEls, { opacity: 1, y: 0, duration: 0.5, stagger: 0.05, ease: "power3.out" }, "-=0.25");
    tlRef.current = tl;

    return () => {
      tl.kill();
    };
  }, [links.length, moreLinks.length]);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
      tlRef.current?.play();
    } else {
      document.body.style.overflow = "";
      tlRef.current?.reverse();
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div
      className={`fixed inset-0 z-50 lg:hidden ${open ? "pointer-events-auto" : "pointer-events-none"}`}
      aria-hidden={!open}
    >
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          ref={(el) => {
            bgRefs.current[i] = el;
          }}
          className="absolute inset-0 origin-top"
          style={{
            backgroundColor: i === 0 ? "#000000" : i === 1 ? "#3a0d10" : "#df2531",
            zIndex: i,
          }}
        />
      ))}

      {/* justify-start (not center) is deliberate: with this many links, content can be taller
          than the viewport on short phone screens. Centered flex content that overflows a
          scroll container gets clipped at the start edge with no way to scroll to it in most
          browsers — starting from the top instead guarantees every link stays reachable. */}
      <div
        ref={linksRef}
        className="relative z-10 flex h-full flex-col justify-start gap-1.5 overflow-y-auto px-8 pt-24 pb-10 sm:gap-2"
      >
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            onClick={onClose}
            className="overlay-link w-fit text-3xl font-black leading-tight text-white transition-colors hover:text-black sm:text-4xl"
          >
            {link.label}
          </Link>
        ))}

        {moreLinks.length > 0 && (
          <div className="overlay-link mt-4 flex flex-col gap-3 border-t border-white/20 pt-4">
            {moreLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={onClose}
                className="w-fit text-lg font-semibold text-white/70 transition-colors hover:text-black"
              >
                {link.label}
              </Link>
            ))}
          </div>
        )}

        <div className="overlay-link flex flex-col gap-3 mt-6 shrink-0">
          <Link
            href="/ticket"
            onClick={onClose}
            className="flex items-center gap-2 text-white/80 hover:text-white text-lg"
          >
            <Ticket className="h-5 w-5" /> My Ticket
          </Link>
          <Link
            href="/register"
            onClick={onClose}
            className="inline-flex w-fit rounded-full bg-black px-6 py-3 font-semibold text-white transition-opacity hover:opacity-80"
          >
            Register Now
          </Link>
        </div>
      </div>
    </div>
  );
}
