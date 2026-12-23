import { daysLabel, daysLeft, formatDate } from "@/lib/dates";
import type { TestEvent } from "@/lib/types";

// One row of the dates timeline. Rows within 14 days get the "soon" highlight.
export default function DateRow({ e, testName }: { e: TestEvent; testName: string }) {
  const n = daysLeft(e.date);
  return (
    <div className={`date-row${n <= 14 ? " soon" : ""}`}>
      <div><strong>{formatDate(e.date)}</strong><br /><span className="tag">{e.type}</span></div>
      <div>
        <strong>{e.title}</strong>
        <p className="muted small">
          {testName} · {e.official ? "From the official website" : "Reported date, confirm officially"}
          {e.source && <> · <a href={e.source} target="_blank" rel="noopener">Source</a></>}
        </p>
      </div>
      <div className="days">{daysLabel(n)}<br /><a className="icon-btn" href={`/dates/${e.id}/ics`}>Add to calendar</a></div>
    </div>
  );
}
