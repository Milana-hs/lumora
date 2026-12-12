"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";

export default function PageTransition() {
  const pathname = usePathname();
  const overlayRef = useRef<HTMLDivElement>(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const el = overlayRef.current;
    if (!el) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    gsap
      .timeline()
      .set(el, { scaleY: 1 })
      .to(el, { scaleY: 0, duration: 0.5, ease: "power3.inOut", transformOrigin: "top" });
  }, [pathname]);

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-200 bg-primary origin-bottom scale-y-0 pointer-events-none"
      aria-hidden
    />
  );
}
