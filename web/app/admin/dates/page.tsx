import { formatDate } from "@/lib/dates";
import { getTests, testName } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { addEvent, deleteEvent, saveTestNote } from "../actions";

export default async function AdminDates() {
  const supabase = await createClient();
  const [tests, { data: events }] = await Promise.all([getTests(), supabase.from("test_events").select("*").order("date")]);
  return (
    <>
      <form className="form card admin-form" action={addEvent} style={{ maxWidth: 760 }}>
        <h2>Add a date</h2>
        <div className="pair three">
          <div><label htmlFor="test_id">Test</label><select id="test_id" name="test_id">{tests.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
          <div><label htmlFor="date">Date</label><input id="date" name="date" type="date" required /></div>
          <div><label htmlFor="type">Type</label><select id="type" name="type"><option>Test</option><option>Deadline</option></select></div>
        </div>
        <label htmlFor="title">Title</label><input id="title" name="title" required placeholder="e.g. NUST NET-3 (Islamabad)" />
        <label htmlFor="source">Source link</label><input id="source" name="source" type="url" placeholder="https://" />
        <p className="row"><label className="check"><input type="checkbox" name="official" /> Taken from the official website</label></p>
        <button className="btn" type="submit">Add date</button>
      </form>

      <h2 style={{ marginTop: "2rem" }}>All dates</h2>
      <div className="table-wrap"><table className="admin-table">
        <thead><tr><th scope="col">Date</th><th scope="col">Test</th><th scope="col">Title</th><th scope="col"><span className="sr-only">Delete</span></th></tr></thead>
        <tbody>{(events ?? []).map((e) => (
          <tr key={e.id}><td>{formatDate(e.date)}<br /><span className="small">{e.type}</span></td><td>{testName(tests, e.test_id)}</td>
            <td>{e.title}{e.official ? " (official)" : ""}</td>
            <td><form action={deleteEvent}><input type="hidden" name="id" value={e.id} /><button className="btn small outline">Delete</button></form></td></tr>
        ))}</tbody>
      </table></div>

      <h2 style={{ marginTop: "2rem" }}>Date notes on each test page</h2>
      {tests.map((t) => (
        <form key={t.id} action={saveTestNote} className="filters">
          <input type="hidden" name="id" value={t.id} />
          <div style={{ flex: 1 }}><label htmlFor={`note-${t.id}`}>{t.name}</label><input id={`note-${t.id}`} name="date_note" defaultValue={t.date_note} /></div>
          <button className="btn small" type="submit">Save</button>
        </form>
      ))}
    </>
  );
}
