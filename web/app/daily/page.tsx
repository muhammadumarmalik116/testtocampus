import type { Metadata } from "next";
import Link from "next/link";
import ShareButton from "@/components/ShareButton";
import { getSession } from "@/lib/auth";
import { getTests } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { LeaderRow } from "@/lib/types";
import StartDaily from "./StartDaily";

export const metadata: Metadata = {
  title: "Daily Challenge",
  description: "10 free questions a day for MDCAT, ECAT, NUST NET and more, the same for every student. Take today's challenge and see where you rank.",
};
export const dynamic = "force-dynamic";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://testtocampus.netlify.app";
const time = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`);

// Today's challenge: one test at a time, 10 free questions, one try, ranked by score then time.
export default async function Daily({ searchParams }: { searchParams: Promise<{ test?: string }> }) {
  const { test: asked } = await searchParams;
  const supabase = await createClient();
  const [session, tests, counts, players] = await Promise.all([
    getSession(), getTests(),
    supabase.rpc("question_counts").then((r) => (r.data ?? []) as { test_id: string; free: number }[]),
    supabase.rpc("daily_counts").then((r) => (r.data ?? []) as { test_id: string; players: number }[]),
  ]);
  const free = new Map<string, number>();
  for (const c of counts) free.set(c.test_id, (free.get(c.test_id) ?? 0) + c.free);
  const ready = tests.filter((t) => (free.get(t.id) ?? 0) >= 5);
  const fallback = session?.profile?.target_tests.find((id) => ready.some((t) => t.id === id)) ?? ready[0]?.id;
  const test = ready.find((t) => t.id === asked) ?? ready.find((t) => t.id === fallback);

  const [board, today] = test ? await Promise.all([
    supabase.rpc("daily_leaderboard", { p_test: test.id }).then((r) => (r.data ?? []) as LeaderRow[]),
    session ? supabase.rpc("my_today").then((r) => r.data as { daily_done: string[] }) : Promise.resolve(null),
  ]) : [[], null];
  const done = Boolean(test && today?.daily_done.includes(test.id));
  const count = (id: string) => players.find((p) => p.test_id === id)?.players ?? 0;

  return (
    <>
      <div className="page-head"><div className="container">
        <h1>Daily Challenge</h1>
        <p>10 questions, the same for every student, new every day at midnight (Pakistan time). One try. Free for everyone, and it does not use your daily questions.</p>
      </div></div>

      <section className="container">
        <nav className="chips" aria-label="Choose a test">
          {ready.map((t) => (
            <Link key={t.id} className="chip" href={`/daily?test=${t.id}`} aria-current={t.id === test?.id ? "page" : undefined}>
              {t.name}{count(t.id) ? ` · ${count(t.id)} played` : ""}
            </Link>
          ))}
        </nav>

        {test && (
          <div className="dash-grid daily-grid" style={{ alignItems: "start", marginTop: "1rem" }}>
            <div className="card daily-card">
              <p className="kicker">Today · {test.name}</p>
              <h2>{done ? "You have played today" : "Ready for today's 10?"}</h2>
              <p className="muted">{done ? "Open your result to see every answer explained. New questions tomorrow." : "Answer all 10, then submit. Ties are broken by time, so be quick and careful."}</p>
              {session ? <StartDaily test={test.id} label={done ? "See my result" : "Start the challenge"} />
                : <Link className="btn" href={`/login?next=${encodeURIComponent(`/daily?test=${test.id}`)}`}>Sign in free to play</Link>}
              <p className="small muted" style={{ marginTop: "1rem" }}>Invite friends preparing for {test.name}:</p>
              <ShareButton label="Share on WhatsApp" url={`${SITE}/daily?test=${test.id}`}
                text={`Today's ${test.name} Daily Challenge on Test to Campus: 10 questions, free. Can you top the leaderboard?`} />
            </div>

            <div className="card">
              <h2>Today&apos;s leaderboard</h2>
              {board.length === 0 ? <p className="muted">No one has played yet today. Be the first!</p> : (
                <div className="table-wrap"><table className="leaderboard">
                  <thead><tr><th scope="col">#</th><th scope="col">Student</th><th scope="col">Score</th><th scope="col">Time</th></tr></thead>
                  <tbody>
                    {board.map((r) => (
                      <tr key={`${r.place}-${r.name}-${r.seconds}`} className={r.is_me ? "me" : undefined}>
                        <td>{r.place}</td>
                        <td>{r.name}{r.is_me && " (you)"}{r.city && <span className="muted small"> · {r.city}</span>}</td>
                        <td>{r.score}/{r.total}</td>
                        <td>{time(r.seconds)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table></div>
              )}
            </div>
          </div>
        )}
        {!test && <p className="card empty">The challenge starts once the question bank is ready.</p>}
      </section>
    </>
  );
}
