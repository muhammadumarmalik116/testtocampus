"use client";
import { useState } from "react";
import { aggregate, FORMULAS } from "@/lib/merit";

const num = (v: string) => (v === "" ? NaN : Number(v));

export default function Calculator() {
  const [formula, setFormula] = useState(0);
  const f = FORMULAS[formula];
  const [weights, setWeights] = useState<string[]>(f.w!.map(String));
  const [marks, setMarks] = useState({ testGot: "", testTotal: String(f.total), hsscGot: "", hsscTotal: "1100", sscGot: "", sscTotal: "1100" });
  const [result, setResult] = useState<ReturnType<typeof aggregate> | null>(null);
  const custom = f.w === null;

  function pick(i: number) {
    setFormula(i);
    const next = FORMULAS[i];
    setWeights(next.w ? next.w.map(String) : ["", "", ""]);
    setMarks({ ...marks, testGot: "", testTotal: next.total ? String(next.total) : "" });
    setResult(null);
  }
  function change(key: keyof typeof marks, value: string) { setMarks({ ...marks, [key]: value }); setResult(null); }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    setResult(aggregate(weights.map(num) as [number, number, number],
      [[num(marks.testGot), num(marks.testTotal)], [num(marks.hsscGot), num(marks.hsscTotal)], [num(marks.sscGot), num(marks.sscTotal)]]));
  }
  const field = (id: keyof typeof marks, label: string) => (
    <div><label htmlFor={id}>{label}</label><input type="number" id={id} min="0" step="any" inputMode="decimal" value={marks[id]} onChange={(e) => change(id, e.target.value)} /></div>
  );

  return (
    <form className="form" id="calc" noValidate onSubmit={submit}>
      <label htmlFor="formula">Formula</label>
      <select id="formula" value={formula} onChange={(e) => pick(Number(e.target.value))}>
        {FORMULAS.map((x, i) => <option key={x.name} value={i}>{x.name}</option>)}
      </select>
      <p className="small muted">{f.note}{f.source ? <>. <a href={f.source} target="_blank" rel="noopener">View source</a></> : "."}</p>
      <h3>Weightage (%)</h3>
      <div className="pair three">
        {["Test", "HSSC", "Matric"].map((label, i) => (
          <div key={label}><label htmlFor={`w-${i}`}>{label}</label>
            <input type="number" id={`w-${i}`} min="0" step="any" inputMode="decimal" readOnly={!custom} value={weights[i]}
              onChange={(e) => { const w = [...weights]; w[i] = e.target.value; setWeights(w); setResult(null); }} /></div>
        ))}
      </div>
      <h3>Your marks</h3>
      <div className="pair">{field("testGot", "Entry test: obtained")}{field("testTotal", "Entry test: total")}</div>
      <div className="pair">{field("hsscGot", "Intermediate: obtained")}{field("hsscTotal", "Intermediate: total")}</div>
      <div className="pair">{field("sscGot", "Matric: obtained")}{field("sscTotal", "Matric: total")}</div>
      <p className="error" role="alert">{result && "error" in result ? result.error : ""}</p>
      <button className="btn" type="submit">Calculate</button>
      <div role="status">
        {result && "points" in result && (
          <div className="card" style={{ marginTop: "1rem" }}>
            <p className="muted">Your estimated aggregate</p>
            <div className="big-number">{result.total.toFixed(2)}%</div>
            <div className="agg-bar" aria-hidden="true">
              {["part-test", "part-hssc", "part-ssc"].map((c, i) => <span key={c} className={c} style={{ ["--w" as string]: `${result.points[i]}%` }} />)}
            </div>
            <p><span className="key part-test" />Test {result.points[0].toFixed(2)} + <span className="key part-hssc" />Intermediate {result.points[1].toFixed(2)} + <span className="key part-ssc" />Matric {result.points[2].toFixed(2)}</p>
          </div>
        )}
      </div>
    </form>
  );
}
