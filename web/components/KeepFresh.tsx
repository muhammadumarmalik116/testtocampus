"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Cached pages open at once, but the first visitor after a quiet spell can get an old copy.
// That visit makes the server build a new one; this fetches it, so nobody keeps reading old dates.
export default function KeepFresh({ at }: { at: number }) {
  const router = useRouter();
  useEffect(() => {
    if (Date.now() - at < 10 * 60_000) return;
    const timer = setTimeout(() => router.refresh(), 2500);
    return () => clearTimeout(timer);
  }, [at, router]);
  return null;
}
