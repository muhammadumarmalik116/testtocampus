"use client";
import { useActionState, useState } from "react";
import type { StudyPlan } from "@/lib/types";
import { savePlan, type PlanState } from "./actions";

export default function PlanForm({ tests, plan, min, free }: {
  tests: { id: string; name: string; nextDate: string | null }[]; plan: StudyPlan | null; min: string; free: number;
}) {
  const [state, action, pending] = useActionState<PlanState, FormData>(savePlan, null);
  const [test, setTest] = useState(plan?.test_id ?? tests[0]?.id ?? "");
  const [date, setDate] = useState(plan?.exam_date ?? tests[0]?.nextDate ?? "");
  const known = tests.find((t) => t.id === test)?.nextDate;
  return (
    <form className="form card" action={action} style={{ maxWidth: 640 }}>
      <label htmlFor="test" style={{ marginTop: 0 }}>Which test are you preparing for?</label>
      <select id="test" name="test" value={test} onChange={(e) => { setTest(e.target.value); setDate(tests.find((t) => t.id === e.target.value)?.nextDate ?? ""); }}>
        {tests.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select>
      <div className="pair">
        <div>
          <label htmlFor="exam_date">When is it?</label>
          <input id="exam_date" name="exam_date" type="date" required min={min} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <label htmlFor="daily">Questions a day</label>
          <select id="daily" name="daily" defaultValue={String(plan?.daily_questions ?? 30)}>
            {[...new Set([10, 20, 30, 50, 80, 120, plan?.daily_questions ?? 30])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
      </div>
      <p className="hint">{known ? "We filled in the next date we know for this test. Change it if yours is different." : "No date is announced for this test yet, so use your best guess. You can change it later."} The free plan covers {free} practice questions a day.</p>
      {state && <p className="alert bad" role="alert">{state.message}</p>}
      <button className="btn" type="submit" disabled={pending}>{pending ? "Saving…" : plan ? "Update my plan" : "Make my plan"}</button>
    </form>
  );
}
