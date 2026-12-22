import { formatDate } from "@/lib/dates";
import { getTests, testName } from "@/lib/data";
import { getNews, NEWS_KINDS } from "@/lib/news";
import { addNews, deleteNews } from "../actions";

// Post date changes, syllabus updates and rumour checks for the public News page.
export default async function AdminNews() {
  const [tests, posts] = await Promise.all([getTests(), getNews(200)]);
  return (
    <>
      <form className="form card admin-form" action={addNews} style={{ maxWidth: 760 }}>
        <h2>Post news</h2>
        <div className="pair">
          <div><label htmlFor="kind">Label</label>
            <select id="kind" name="kind">{Object.entries(NEWS_KINDS).map(([k, v]) => <option key={k} value={k}>{v.label}: {v.hint}</option>)}</select></div>
          <div><label htmlFor="test_id">Test (optional)</label>
            <select id="test_id" name="test_id"><option value="">All tests</option>{tests.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
        </div>
        <label htmlFor="title">Headline</label><input id="title" name="title" required minLength={5} maxLength={200} placeholder="e.g. NUST NET-3 registration closes on 10 April" />
        <label htmlFor="body">Details</label><textarea id="body" name="body" rows={4} placeholder="What changed, who it affects, and what students should do." />
        <label htmlFor="source_url">Source link</label><input id="source_url" name="source_url" type="url" placeholder="https:// (official website where possible)" />
        <p className="hint">Use &quot;Verified&quot; only when the official website or notice says so. For anything else, use &quot;Update&quot; or &quot;Rumour check&quot;.</p>
        <button className="btn" type="submit">Publish</button>
      </form>

      <h2 style={{ marginTop: "2rem" }}>Published</h2>
      <div className="table-wrap"><table className="admin-table">
        <thead><tr><th scope="col">Date</th><th scope="col">Label</th><th scope="col">Headline</th><th scope="col"><span className="sr-only">Delete</span></th></tr></thead>
        <tbody>{posts.map((p) => (
          <tr key={p.id}><td>{formatDate(p.published_at.slice(0, 10))}</td><td>{NEWS_KINDS[p.kind].label}</td>
            <td>{p.title}{p.test_id ? <span className="small muted"> · {testName(tests, p.test_id)}</span> : null}</td>
            <td><form action={deleteNews}><input type="hidden" name="id" value={p.id} /><button className="btn small outline">Delete</button></form></td></tr>
        ))}</tbody>
      </table></div>
    </>
  );
}
