import { createClient } from "@/lib/supabase/server";

// "Add to calendar": a one-day calendar event (.ics) for a test date or deadline.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return new Response("Not found", { status: 404 });
  const supabase = await createClient();
  const { data: e } = await supabase.from("test_events").select("*").eq("id", Number(id)).maybeSingle();
  if (!e) return new Response("Not found", { status: 404 });

  const day = e.date.replaceAll("-", "");
  const next = new Date(`${e.date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  const end = next.toISOString().slice(0, 10).replaceAll("-", "");
  const escape = (s: string) => s.replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Test to Campus//EN", "BEGIN:VEVENT",
    `UID:${e.id}-${day}@testtocampus`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART;VALUE=DATE:${day}`, `DTEND;VALUE=DATE:${end}`, `SUMMARY:${escape(e.title)}`,
    `DESCRIPTION:${escape(`${e.type}. Confirm on the official website: ${e.source || ""}`)}`,
    "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
  return new Response(ics, {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="test-date-${e.id}.ics"` },
  });
}
