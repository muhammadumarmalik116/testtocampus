"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useMe } from "@/components/Session";
import { FIELD_NAMES, type Test } from "@/lib/types";

const COMPARE_ROWS: [string, keyof Test][] = [
  ["Organiser", "organiser"], ["Dates", "date_note"], ["Pattern", "pattern"], ["Marking", "marking"],
  ["Eligibility", "eligibility"], ["Fee", "fee"], ["Merit", "merit"],
];

// Entry Tests: search, field filter, "my tests" and compare up to three.
export default function TestFinder({ tests }: { tests: Test[] }) {
  const me = useMe();
  const myTests = me?.signedIn ? me.tests : null;
  const [query, setQuery] = useState("");
  // The search box on the home page opens /tests?q=...
  useEffect(() => { const q = new URLSearchParams(window.location.search).get("q"); if (q) setQuery(q); }, []);
  const [field, setField] = useState("all");
  const [compare, setCompare] = useState<string[]>([]);
  const [note, setNote] = useState("");

  const shown = useMemo(() => tests.filter((t) => {
    const text = [t.name, t.organiser, t.pattern, ...t.fields.map((f) => FIELD_NAMES[f])].join(" ").toLowerCase();
    const fieldOk = field === "all" || (field === "mine" ? myTests?.includes(t.id) : t.fields.includes(field));
    return text.includes(query.trim().toLowerCase()) && fieldOk;
  }), [tests, query, field, myTests]);

  function toggleCompare(id: string, on: boolean) {
    if (on && compare.length === 3) { setNote("You can compare up to three tests."); return; }
    setNote("");
    setCompare(on ? [...compare, id] : compare.filter((x) => x !== id));
  }
  const chosen = compare.map((id) => tests.find((t) => t.id === id)!).filter(Boolean);

  return (
    <>
      <label className="sr-only" htmlFor="search">Search tests</label>
      <input id="search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, organiser or subject" />
      <div className="chips" role="group" aria-label="Filter by field">
        {[["all", "All"], ...Object.entries(FIELD_NAMES), ...(myTests ? [["mine", "★ My tests"]] : [])].map(([key, label]) => (
          <button key={key} type="button" className={`chip${field === key ? " active" : ""}`} aria-pressed={field === key} onClick={() => setField(key)}>{label}</button>
        ))}
      </div>
      <p className="muted small" aria-live="polite">Showing {shown.length} of {tests.length} tests{note && ` · ${note}`}</p>
      <div className="grid" id="test-grid">
        {shown.map((t) => (
          <article key={t.id} className="card test-card">
            {t.fields.map((f) => <span key={f} className="tag">{FIELD_NAMES[f]}</span>)}
            <h2>{t.name}</h2>
            <dl>
              <dt>Organiser</dt><dd>{t.organiser}</dd>
              <dt>Dates</dt><dd>{t.date_note}</dd>
              <dt>Syllabus overview</dt><dd>{t.pattern}</dd>
            </dl>
            <p><Link href={`/tests/${t.id}`}>Full details</Link> · <a href={t.link} target="_blank" rel="noopener">Official website</a></p>
            <p className="row">
              <label className="check"><input type="checkbox" checked={compare.includes(t.id)} onChange={(e) => toggleCompare(t.id, e.target.checked)} /> Compare</label>
            </p>
          </article>
        ))}
      </div>
      {shown.length === 0 && <p className="card empty">No test matches. Try another word or field.</p>}
      {chosen.length === 1 && <p className="card" style={{ marginTop: "1rem" }}>Tick one more test to compare.</p>}
      {chosen.length >= 2 && (
        <div id="compare">
          <h2 style={{ marginTop: "2rem" }}>Comparison</h2>
          <div className="table-wrap"><table>
            <thead><tr><th scope="col"><span className="sr-only">Detail</span></th>{chosen.map((t) => <th key={t.id} scope="col">{t.name}</th>)}</tr></thead>
            <tbody>{COMPARE_ROWS.map(([label, key]) => (
              <tr key={key}><th scope="row">{label}</th>{chosen.map((t) => <td key={t.id}>{String(t[key])}</td>)}</tr>
            ))}</tbody>
          </table></div>
        </div>
      )}
    </>
  );
}
