import { formatDateTime } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { markMessage } from "../actions";

export default async function AdminMessages() {
  const supabase = await createClient();
  const { data: messages } = await supabase.from("contact_messages").select("*").order("handled").order("created_at", { ascending: false }).limit(200);
  if (!messages?.length) return <p className="card empty">No messages yet.</p>;
  return (
    <ul className="list-plain">
      {messages.map((m) => (
        <li key={m.id} className="card" style={{ display: "block", marginBottom: ".8rem", opacity: m.handled ? 0.6 : 1 }}>
          <p><strong>{m.name}</strong> · <a href={`mailto:${m.email}`}>{m.email}</a> · <span className="muted small">{formatDateTime(m.created_at)}</span></p>
          <p style={{ whiteSpace: "pre-wrap", margin: ".5rem 0" }}>{m.message}</p>
          <form action={markMessage}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="handled" value={String(!m.handled)} />
            <button className="btn small outline">{m.handled ? "Mark as not done" : "Mark as done"}</button></form>
        </li>
      ))}
    </ul>
  );
}
