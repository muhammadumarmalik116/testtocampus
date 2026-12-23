"use client";
import { useState } from "react";

// Shares a short message with a link: the phone's share sheet where there is one,
// otherwise WhatsApp (where most Pakistani students share), plus copy-to-clipboard.
export default function ShareButton({ text, url, label = "Share" }: { text: string; url: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const full = `${text} ${url}`;

  async function share() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try { await navigator.share({ text, url }); return; } catch { /* closed by the user */ return; }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(full)}`, "_blank", "noopener");
  }
  async function copy() {
    try { await navigator.clipboard.writeText(full); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ }
  }

  return (
    <span className="share-row">
      <button type="button" className="btn whatsapp" onClick={share}>{label}</button>
      <button type="button" className="btn outline" onClick={copy} aria-live="polite">{copied ? "Copied!" : "Copy link"}</button>
    </span>
  );
}
