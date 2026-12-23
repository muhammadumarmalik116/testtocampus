import Link from "next/link";
import { getTests, testName } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";

export default async function AdminQuestions({ searchParams }: { searchParams: Promise<{ test?: string; q?: string; saved?: string; page?: string }> }) {
  const { test, q, saved, page } = await searchParams;
  const current = Math.max(1, Number(page) || 1);
  const supabase = await createClient();
  let query = supabase.from("questions").select("id, test_id, subject, topic, body, is_premium, published", { count: "exact" })
    .order("test_id").order("subject").order("created_at").range((current - 1) * 50, current * 50 - 1);
  if (test) query = query.eq("test_id", test);
  if (q) query = query.ilike("body", `%${q.replace(/[%_]/g, "")}%`);
  const [tests, { data: questions, count }] = await Promise.all([getTests(), query]);
  const pages = Math.ceil((count ?? 0) / 50);
  const link = (p: number) => `/admin/questions?${new URLSearchParams({ ...(test ? { test } : {}), ...(q ? { q } : {}), page: String(p) })}`;

  return (
    <>
      {saved && <p className="alert ok" role="status">Question saved.</p>}
      <form className="filters" method="get">
        <div><label htmlFor="ftest">Test</label>
          <select id="ftest" name="test" defaultValue={test ?? ""}><option value="">All tests</option>{tests.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
        <div><label htmlFor="fq">Search</label><input id="fq" name="q" defaultValue={q ?? ""} /></div>
        <button className="btn small" type="submit">Filter</button>
        <Link className="btn small outline" href="/admin/questions/new">Add a question</Link>
      </form>
      <p className="muted small">{count ?? 0} questions</p>
      <div className="table-wrap"><table className="admin-table">
        <thead><tr><th scope="col">Test</th><th scope="col">Subject</th><th scope="col">Question</th><th scope="col">Access</th><th scope="col"><span className="sr-only">Edit</span></th></tr></thead>
        <tbody>{(questions ?? []).map((x) => (
          <tr key={x.id}>
            <td>{testName(tests, x.test_id)}</td><td>{x.subject}{x.topic && <><br /><span className="small muted">{x.topic}</span></>}</td>
            <td>{x.body}</td>
            <td>{x.is_premium ? "Pass" : "Free"}{!x.published && <><br /><span className="small muted">Hidden</span></>}</td>
            <td><Link href={`/admin/questions/${x.id}`}>Edit</Link></td>
          </tr>
        ))}</tbody>
      </table></div>
      {pages > 1 && <p className="row">{current > 1 && <Link href={link(current - 1)}>Previous</Link>} <span>Page {current} of {pages}</span> {current < pages && <Link href={link(current + 1)}>Next</Link>}</p>}
    </>
  );
}
