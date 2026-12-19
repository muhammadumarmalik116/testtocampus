import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function AdminHome() {
  const supabase = await createClient();
  const count = (table: string, build: (q: any) => any = (q) => q) => // eslint-disable-line @typescript-eslint/no-explicit-any
    build(supabase.from(table).select("*", { count: "exact", head: true })).then((r: { count: number | null }) => r.count ?? 0);
  const now = new Date().toISOString();
  const [pending, reports, messages, students, passes, questions] = await Promise.all([
    count("payments", (q) => q.eq("status", "pending")),
    count("question_reports", (q) => q.eq("status", "open")),
    count("contact_messages", (q) => q.eq("handled", false)),
    count("profiles"),
    count("entitlements", (q) => q.gt("ends_at", now)),
    count("questions", (q) => q.eq("published", true)),
  ]);
  const { data: revenue } = await supabase.from("payments").select("amount_pkr").eq("status", "approved");
  const total = (revenue ?? []).reduce((n, p) => n + p.amount_pkr, 0);
  const tiles: [number | string, string, string][] = [
    [pending, "payments waiting", "/admin/payments"], [reports, "open error reports", "/admin/reports"],
    [messages, "unread messages", "/admin/messages"], [students, "accounts", "/admin"],
    [passes, "active passes", "/admin/payments?status=approved"], [`Rs ${total.toLocaleString("en-PK")}`, "approved payments", "/admin/payments?status=approved"],
    [questions, "published questions", "/admin/questions"],
  ];
  return (
    <div className="dash-grid">
      {tiles.map(([n, label, href]) => (
        <Link key={label} href={href} className="card kpi" style={{ textDecoration: "none" }}><strong>{n}</strong><span>{label}</span></Link>
      ))}
    </div>
  );
}
