"use client";
import { useEffect, useState } from "react";

// Live countdown to midnight (Pakistan time) at the start of `date` ("YYYY-MM-DD").
export default function Countdown({ date }: { date: string }) {
  const target = new Date(`${date}T00:00:00+05:00`).getTime();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (now !== null && target - now <= 0) return <div className="countdown"><div className="today">Today</div></div>;
  const left = now === null ? null : Math.max(0, target - now);
  const parts = left === null ? ["–", "–", "–", "–"] : [
    Math.floor(left / 86_400_000), Math.floor(left / 3_600_000) % 24, Math.floor(left / 60_000) % 60, Math.floor(left / 1000) % 60,
  ].map(String);
  return (
    <div className="countdown">
      {["days", "hours", "mins", "secs"].map((label, i) => (
        <div key={label}><strong>{parts[i]}</strong><span>{label}</span></div>
      ))}
    </div>
  );
}
