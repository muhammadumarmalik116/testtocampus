import type { Metadata } from "next";
import Link from "next/link";
import Leaderboard from "@/components/Leaderboard";
import ShareButton from "@/components/ShareButton";
import StartButton from "@/components/StartButton";
import { getSession } from "@/lib/auth";
import { getTests, getWeekly } from "@/lib/data";
import { daysLabel, daysLeft, formatDay } from "@/lib/dates";
import { addDays } from "@/lib/plan";
import { createClient } from "@/lib/supabase/server";
import type { LeaderRow } from "@/lib/types";
import { startWeekly } from "../quizzes/actions";

export const metadata: Metadata = {
  title: "Weekend National Mock",
  description: "A free timed mock every weekend for MDCAT, ECAT and NUST NET. One paper for every student in Pakistan, with a leaderboard.",
};
export const dynamic = "force-dynamic";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://testtocampus.netlify.app";

// The weekend mock: one 40-question paper per test, the same for everyone, ranked by score then time.
export default async function WeekendMock({ searchParams }: { searchParams: Promise<{ test?: string }> }) {
  const { test: asked } = await searchParams;
  const supabase = await createClient();
  const [session, tests, weekly] = await Promise.all([getSession(), getTests(), getWeekly()]);
  const w = weekly.window;
  const ready = tests.filter((t) => weekly.tests.some((x) => x.test_id === t.id));
  const test = ready.find((t) => t.id === asked) ?? ready.find((t) => session?.profile?.target_tests.includes(t.id)) ?? ready[0];
  const [board, mine] = test && w ? await Promise.all([
    supabase.rpc("weekly_leaderboard", { p_test: test.id }).then((r) => (r.data ?? []) as LeaderRow[]),
    session ? supabase.from("quiz_attempts").select("id, submitted_at").eq("user_id", session.user.id).eq("mode", "weekly").eq("test_id", test.id)
      .eq("challenge_date", w.opens_on).maybeSingle().then((r) => r.data) : null,
  ]) : [[], null];
  const fmt = test?.mock_format;
  const full = fmt?.sections.reduce((n, s) => n + s.count, 0) ?? 0;
  const minutes = fmt ? Math.ceil((fmt.duration_min * 40) / full) : null;

  return (
    <>
      <div className="page-head"><div className="container">
        <h1>Weekend National Mock</h1>
        <p>One paper, the same for every student in Pakistan. 40 questions with the clock running, then your rank. Free for everyone.</p>
      </div></div>

      <section className="container">
        {!test || !w ? <p className="card empty">The weekend mock starts once the question bank is ready.</p> : (
          <>
            <nav className="chips" aria-label="Choose a test">
              {ready.map((t) => {
                const n = weekly.tests.find((x) => x.test_id === t.id)?.players ?? 0;
                return <Link key={t.id} className="chip" href={`/mock?test=${t.id}`} aria-current={t.id === test.id ? "page" : undefined}>{t.name}{n ? ` · ${n} played` : ""}</Link>;
              })}
            </nav>

            <div className="dash-grid daily-grid" style={{ alignItems: "start", marginTop: "1rem" }}>
              <div className="card daily-card">
                <p className="kicker">{w.is_open ? <><span className="live-dot" aria-hidden="true" />Open now · closes {formatDay(w.closes_on)} at midnight</> : `Opens ${formatDay(w.next_opens_on)} · ${daysLabel(daysLeft(w.next_opens_on))}`}</p>
                <h2>{test.name} weekend mock</h2>
                <ul className="fact-list">
                  <li><strong>40</strong> questions, split like the real paper</li>
                  {minutes && <li><strong>{minutes}</strong> minutes, at the real paper&apos;s speed</li>}
                  <li><strong>1</strong> try, so sit it when you have quiet time</li>
                </ul>
                {mine?.submitted_at ? <Link className="btn" href={`/quiz/${mine.id}`}>See my result</Link>
                  : mine && w.is_open ? <Link className="btn" href={`/quiz/${mine.id}`}>Continue my mock</Link>
                  : !w.is_open ? <p className="alert info">This week&apos;s paper opens on {formatDay(w.next_opens_on)}. Until then, <Link href={`/daily?test=${test.id}`}>play the Daily Challenge</Link>.</p>
                  : session ? <StartButton action={startWeekly} fields={{ test: test.id }} label="Start the mock" />
                  : <Link className="btn" href={`/login?next=${encodeURIComponent(`/mock?test=${test.id}`)}`}>Sign in free to start</Link>}
                <p className="small muted" style={{ marginTop: "1rem" }}>
                  {w.is_open ? `Answers and explanations open on ${formatDay(addDays(w.closes_on, 1))}, when nobody is still taking the paper.` : "Bring your friends: a leaderboard is better with rivals."}
                </p>
                <ShareButton label="Invite friends" url={`${SITE}/mock?test=${test.id}`}
                  text={`Free ${test.name} national mock this weekend on Test to Campus: 40 questions, one paper for everyone, live ranks.`} />
              </div>
              <div className="card">
                <h2>{w.is_open ? "Live leaderboard" : `Results from ${formatDay(w.opens_on)}`}</h2>
                {board.length > 0 && <p className="muted small">{board[0].players} student{board[0].players === 1 ? "" : "s"} ranked. Equal scores are split by time.</p>}
                <Leaderboard rows={board} empty={w.is_open ? "No one has finished yet. Be the first!" : "Nobody took this paper."} />
              </div>
            </div>
          </>
        )}
      </section>
    </>
  );
}
