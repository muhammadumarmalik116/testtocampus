import type { LeaderRow } from "@/lib/types";

const time = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`);

export default function Leaderboard({ rows, empty }: { rows: LeaderRow[]; empty: string }) {
  if (rows.length === 0) return <p className="muted">{empty}</p>;
  return (
    <div className="table-wrap"><table className="leaderboard">
      <thead><tr><th scope="col">#</th><th scope="col">Student</th><th scope="col">Score</th><th scope="col">Time</th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={`${r.place}-${r.name}-${r.seconds}`} className={r.is_me ? "me" : undefined}>
            <td>{r.place}</td>
            <td>{r.name}{r.is_me && " (you)"}{r.city && <span className="muted small"> · {r.city}</span>}</td>
            <td>{r.score}/{r.total}</td>
            <td>{time(r.seconds)}</td>
          </tr>
        ))}
      </tbody>
    </table></div>
  );
}
