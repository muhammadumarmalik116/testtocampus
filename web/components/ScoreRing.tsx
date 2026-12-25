"use client";
import { useEffect, useRef } from "react";

const COLOURS = ["#0D9488", "#5EEAD4", "#F59E0B", "#38BDF8"];

// The score fills up like a bubble on the answer sheet. A score of 80% or more also gets confetti.
export default function ScoreRing({ pct }: { pct: number }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (pct < 80 || !box.current?.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const host = box.current;
    const pieces = Array.from({ length: 28 }, (_, i) => {
      const el = document.createElement("i");
      el.className = "burst";
      el.style.background = COLOURS[i % COLOURS.length];
      host.append(el);
      const angle = (i / 28) * Math.PI * 2;
      const far = 90 + (i % 4) * 28;
      const at = `translate(${Math.cos(angle) * far}px, ${Math.sin(angle) * far}px)`;
      el.animate([{ transform: "none", opacity: 1 }, { transform: at, opacity: 1, offset: 0.6 }, { transform: `${at} translateY(70px)`, opacity: 0 }],
        { duration: 1300 + (i % 5) * 120, delay: 900, easing: "cubic-bezier(.2,.8,.4,1)", fill: "both" });
      return el;
    });
    const timer = setTimeout(() => pieces.forEach((p) => p.remove()), 3200);
    return () => { clearTimeout(timer); pieces.forEach((p) => p.remove()); };
  }, [pct]);
  return (
    <div className="score-wrap" ref={box}>
      <svg className="score" viewBox="0 0 140 140" width="140" height="140" aria-hidden="true">
        <circle className="score-track" cx="70" cy="70" r="62" />
        <circle className="score-arc" cx="70" cy="70" r="62" pathLength={100} strokeDasharray={`${pct} 100`} />
      </svg>
      <strong>{pct}%</strong>
    </div>
  );
}
