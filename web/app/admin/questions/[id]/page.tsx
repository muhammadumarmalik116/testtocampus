import { notFound } from "next/navigation";
import { getTests } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { saveQuestion } from "../../actions";

const LETTERS = ["A", "B", "C", "D"];

export default async function EditQuestion({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ test?: string }> }) {
  const { id } = await params;
  const { test } = await searchParams;
  const supabase = await createClient();
  const tests = await getTests();
  const isNew = id === "new";
  const { data: q } = isNew ? { data: null } : await supabase.from("questions").select("*").eq("id", id).maybeSingle();
  if (!isNew && !q) notFound();
  const v = q ?? { test_id: test ?? tests[0]?.id, subject: "", topic: "", syllabus_version: "", source_type: "original", difficulty: null,
    body: "", options: ["", "", "", ""], correct: 0, explanation: "", is_premium: true, published: true };

  return (
    <form className="form admin-form card" action={saveQuestion} style={{ maxWidth: 760 }}>
      <h2>{isNew ? "Add a question" : "Edit question"}</h2>
      {!isNew && <input type="hidden" name="id" value={id} />}
      <div className="pair">
        <div><label htmlFor="test_id">Test</label>
          <select id="test_id" name="test_id" defaultValue={v.test_id}>{tests.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
        <div><label htmlFor="subject">Subject</label><input id="subject" name="subject" defaultValue={v.subject} required placeholder="e.g. Biology" /></div>
      </div>
      <div className="pair">
        <div><label htmlFor="topic">Topic</label><input id="topic" name="topic" defaultValue={v.topic} placeholder="e.g. Cell biology" /></div>
        <div><label htmlFor="syllabus_version">Syllabus version</label><input id="syllabus_version" name="syllabus_version" defaultValue={v.syllabus_version} placeholder="e.g. MDCAT 2026" /></div>
      </div>
      <div className="pair">
        <div><label htmlFor="source_type">Source</label>
          <select id="source_type" name="source_type" defaultValue={v.source_type}>
            <option value="original">Written by us</option><option value="past_recalled">Recalled from a past paper</option><option value="official_sample">Official sample</option>
          </select></div>
        <div><label htmlFor="difficulty">Difficulty</label>
          <select id="difficulty" name="difficulty" defaultValue={v.difficulty ?? ""}><option value="">Not set</option><option value="1">Easy</option><option value="2">Medium</option><option value="3">Hard</option></select></div>
      </div>
      <label htmlFor="body">Question</label>
      <textarea id="body" name="body" defaultValue={v.body} required />
      <fieldset>
        <legend>Options (tick the correct one)</legend>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="opt-row">
            <input type="radio" name="correct" value={i} defaultChecked={v.correct === i} aria-label={`Option ${LETTERS[i]} is correct`} />
            <input name={`option${i}`} defaultValue={v.options[i]} required aria-label={`Option ${LETTERS[i]}`} placeholder={`Option ${LETTERS[i]}`} />
          </div>
        ))}
      </fieldset>
      <label htmlFor="explanation">Explanation</label>
      <textarea id="explanation" name="explanation" defaultValue={v.explanation} />
      <p className="row">
        <label className="check"><input type="checkbox" name="is_premium" defaultChecked={v.is_premium} /> Pass holders only</label>
        <label className="check"><input type="checkbox" name="published" defaultChecked={v.published} /> Published</label>
      </p>
      <button className="btn" type="submit">Save question</button>
    </form>
  );
}
