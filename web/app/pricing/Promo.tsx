"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

// A shared link such as /pricing?code=ALI20 carries a discount code on to the checkout.
function useCode() {
  const [code, setCode] = useState("");
  useEffect(() => setCode((new URLSearchParams(window.location.search).get("code") ?? "").replace(/[^a-z0-9]/gi, "").slice(0, 20).toUpperCase()), []);
  return code;
}

export function PromoNote() {
  const code = useCode();
  return code ? <p className="alert info">Discount code <strong>{code}</strong> will be applied at checkout.</p> : null;
}

export function PassLink({ plan, name, featured }: { plan: string; name: string; featured: boolean }) {
  const code = useCode();
  return <Link className={`btn block${featured ? "" : " outline"}`} prefetch={false} href={`/checkout/${plan}${code ? `?code=${code}` : ""}`}>Get {name}</Link>;
}
