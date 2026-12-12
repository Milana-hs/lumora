"use client";

import { useEffect, useRef } from "react";

interface Dot {
  cx: number;
  cy: number;
  xOffset: number;
  yOffset: number;
  vx: number;
  vy: number;
}

function hexToRgb(hex: string) {
  const m = hex.trim().match(/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i);
  if (!m) return { r: 255, g: 255, b: 255 };
  return { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) };
}

interface DotGridProps {
  className?: string;
  dotSize?: number;
  gap?: number;
  baseColor?: string;
  activeColor?: string;
  proximity?: number;
}

/** Interactive canvas dot grid: dots shift color and spring away near the cursor. */
export default function DotGrid({
  className,
  dotSize = 3.5,
  gap = 22,
  baseColor = "#71717a",
  activeColor = "#df2531",
  proximity = 140,
}: DotGridProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const baseRgb = hexToRgb(baseColor);
    const activeRgb = hexToRgb(activeColor);
    const proxSq = proximity * proximity;

    let dots: Dot[] = [];
    let w = 0;
    let h = 0;
    let dpr = 1;
    const pointer = { x: -9999, y: -9999 };

    const buildGrid = () => {
      const rect = wrap.getBoundingClientRect();
      dpr = Math.max(1, window.devicePixelRatio || 1);
      w = rect.width;
      h = rect.height;

      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);

      const cell = dotSize + gap;
      const cols = Math.max(1, Math.floor((w + gap) / cell));
      const rows = Math.max(1, Math.floor((h + gap) / cell));
      const gridW = cell * cols - gap;
      const gridH = cell * rows - gap;
      const startX = (w - gridW) / 2 + dotSize / 2;
      const startY = (h - gridH) / 2 + dotSize / 2;

      dots = [];
      for (let yy = 0; yy < rows; yy++) {
        for (let xx = 0; xx < cols; xx++) {
          dots.push({ cx: startX + xx * cell, cy: startY + yy * cell, xOffset: 0, yOffset: 0, vx: 0, vy: 0 });
        }
      }
    };

    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dtMs = Math.min(32, now - last);
      last = now;
      const dt = dtMs / 1000;

      ctx.clearRect(0, 0, w, h);

      const omega = 8 / 1.2;
      const k = omega * omega;
      const c = 2 * omega;
      const drag = Math.exp(-dtMs / 500);

      for (const dot of dots) {
        dot.vx += (-k * dot.xOffset - c * dot.vx) * dt;
        dot.vy += (-k * dot.yOffset - c * dot.vy) * dt;
        dot.vx *= drag;
        dot.vy *= drag;
        dot.xOffset += dot.vx * dt;
        dot.yOffset += dot.vy * dt;

        const dx = dot.cx - pointer.x;
        const dy = dot.cy - pointer.y;
        const dsq = dx * dx + dy * dy;

        let fill = baseColor;
        if (dsq <= proxSq) {
          const t = 1 - Math.sqrt(dsq) / proximity;
          const r = Math.round(baseRgb.r + (activeRgb.r - baseRgb.r) * t);
          const g = Math.round(baseRgb.g + (activeRgb.g - baseRgb.g) * t);
          const b = Math.round(baseRgb.b + (activeRgb.b - baseRgb.b) * t);
          fill = `rgb(${r},${g},${b})`;
        }

        ctx.beginPath();
        ctx.fillStyle = fill;
        ctx.arc(dot.cx + dot.xOffset, dot.cy + dot.yOffset, dotSize / 2, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      pointer.x = px;
      pointer.y = py;

      for (const dot of dots) {
        const dist = Math.hypot(dot.cx - px, dot.cy - py);
        if (dist < proximity && dist > 0.01) {
          const fall = 1 - dist / proximity;
          dot.vx += ((dot.cx - px) / dist) * fall * 60;
          dot.vy += ((dot.cy - py) / dist) * fall * 60;
        }
      }
    };

    const onLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };

    buildGrid();
    raf = requestAnimationFrame(tick);

    const resizeObserver = new ResizeObserver(buildGrid);
    resizeObserver.observe(wrap);
    wrap.addEventListener("mousemove", onMove);
    wrap.addEventListener("mouseleave", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      wrap.removeEventListener("mousemove", onMove);
      wrap.removeEventListener("mouseleave", onLeave);
    };
  }, [dotSize, gap, baseColor, activeColor, proximity]);

  return (
    <div ref={wrapRef} className={className}>
      <canvas ref={canvasRef} className="w-full h-full" />
    </div>
  );
}
