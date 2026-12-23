"use client";
import { useState } from "react";
import ActionForm from "@/components/ActionForm";
import { IMPORT_COLUMNS, readQuestions } from "@/lib/import";
import { importQuestions } from "../actions";

const EXAMPLE = `${IMPORT_COLUMNS.join(",")}\nmdcat,Biology,Cell biology,Which organelle makes ATP?,Mitochondrion,Ribosome,Lysosome,Golgi body,A,"Mitochondria release energy by respiration, storing it in ATP.",pass\n`;

export default function ImportForm({ testIds }: { testIds: string[] }) {
  const [csv, setCsv] = useState("");
  const [tooBig, setTooBig] = useState(false);
  const { rows, errors } = csv ? readQuestions(csv, testIds) : { rows: [], errors: [] };

  async function choose(file: File | undefined) {
    setTooBig(false); setCsv("");
    if (!file) return;
    if (file.size > 700_000) { setTooBig(true); return; }
    setCsv(await file.text());
  }

  return (
    <ActionForm action={importQuestions} submit={rows.length && !errors.length ? `Add ${rows.length} question${rows.length === 1 ? "" : "s"}` : "Add questions"}>
      <p>Fill in <a href={`data:text/csv;charset=utf-8,${encodeURIComponent(EXAMPLE)}`} download="questions-template.csv">the template</a> in Excel or Google Sheets, save it as CSV, then choose it here.</p>
      <p className="muted small">Tests: {testIds.join(", ")}. The answer is A, B, C or D. Access is free or pass.</p>
      <label htmlFor="file">CSV file</label>
      <input id="file" type="file" accept=".csv,text/csv" onChange={(e) => choose(e.target.files?.[0])} />
      <input type="hidden" name="csv" value={csv} />
      {tooBig && <p className="alert bad" role="alert">The file is too big. Split it into files of about 1,000 questions.</p>}
      {errors.length > 0 && <div className="alert bad" role="alert"><p><strong>Fix {errors.length} problem{errors.length === 1 ? "" : "s"} first:</strong></p><ul>{errors.slice(0, 10).map((e) => <li key={e}>{e}</li>)}</ul></div>}
      {rows.length > 0 && errors.length === 0 && <p className="alert info" role="status">{rows.length} question{rows.length === 1 ? "" : "s"} ready. First one: {rows[0].body}</p>}
      <label className="check"><input type="checkbox" name="published" defaultChecked /> Show them to students straight away</label>
    </ActionForm>
  );
}
