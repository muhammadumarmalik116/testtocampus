import type { Metadata } from "next";
import Link from "next/link";
import StartButton from "@/components/StartButton";
import { requireUser } from "@/lib/auth";
import { getCounts, getTests, getUpcomingEvents, getWeekly } from "@/lib/data";
import { formatDate, formatDay, todayInPakistan } from "@/lib/dates";
import { addDays, buildWeek, daysBetween, estimateScore, rankTopics, type PlanDay, type TopicStat } from "@/lib/plan";
import { createClient } from "@/lib/supabase/server";
import type { StudyPlan } from "@/lib/types";
import { startTopic } from "../quizzes/actions";
import PlanForm from "./PlanForm";

export const metadata: Metadata = { title: "My study plan", robots: { index: false } };

// Counts down to the test and says what to practise each day, weakest and heaviest topics first.
// It is worked out fresh from the latest results every time the page opens.
export default async function PlanPage() {
  const session = await requireUser("/plan");
  const supabase = await createClient();
  const today = todayInPakistan();
  const [tests, counts, events, weekly, { data: saved }, { data: day }, { data: usage }] = await Promise.all([
    getTests(), getCounts(), getUpcomingEvents(), getWeekly(),
    supabase.from("study_plans").select("test_id, exam_date, daily_questions").maybeSingle<StudyPlan>(),
    supabase.rpc("my_today"), supabase.rpc("my_daily_usage"),
  ]);
  const targets = session.profile?.target_tests ?? [];
  const options = tests.filter((t) => counts.some((c) => c.test_id === t.id))
    .map((t) => ({ id: t.id, name: t.name, nextDate: events.find((e) => e.test_id === t.id && e.type === "Test" && e.date > today)?.date ?? null }))
    .sort((a, b) => Number(targets.includes(b.id)) - Number(targets.includes(a.id)));
  const form = <PlanForm tests={options} plan={saved} min={addDays(today, 1)} free={usage?.limit ?? 25} />;
  const test = tests.find((t) => t.id === saved?.test_id);
  const left = saved ? daysBetween(today, saved.exam_date) : 0;

  if (!saved || !test || left < 1) {
    return (
      <>
        <div className="page-head"><div className="container"><h1>My study plan</h1><p>Tell us your test and its date. You get a plan for every day, built around the topics that will gain you the most marks.</p></div></div>
        <section className="container">
          <h2>{saved && left < 1 ? "Your test date has passed. What is next?" : "Make your plan"}</h2>
          {form}
        </section>
      </>
    );
  }

  const [{ data: topicRows }, { data: pass }] = await Promise.all([supabase.rpc("my_topics", { p_test: test.id }), supabase.rpc("has_access", { p_test: test.id })]);
  const access = Boolean(pass) || session.profile?.role === "admin";
  const topics = (topicRows ?? []) as TopicStat[];
  const sections = test.mock_format?.sections ?? null;
  const focus = rankTopics(access ? topics : topics.filter((t) => t.free > 0).map((t) => ({ ...t, questions: t.free })), sections);
  const week = buildWeek({ today, examDate: saved.exam_date, daily: saved.daily_questions, focus, weekend: weekly.tests.some((t) => t.test_id === test.id) });
  const answered = (day as { answered: number } | null)?.answered ?? 0;
  const estimate = estimateScore(topics, sections);
  const done = Math.min(100, Math.round((answered / saved.daily_questions) * 100));

  return (
    <>
      <div className="page-head"><div className="container"><h1>My study plan</h1><p>{test.name} on {formatDate(saved.exam_date)}. The plan updates itself after every quiz.</p></div></div>

      <section className="container plan-top">
        <div className="card plan-count"><strong>{left}</strong><span>day{left === 1 ? "" : "s"} to {test.name}</span></div>
        <div className="card today-card">
          <div className="goal-ring" style={{ ["--p" as string]: done }}><span><strong>{answered}</strong>/{saved.daily_questions}</span></div>
          <div><h2 className="card-title">Today&apos;s questions</h2><p className="muted small">{answered >= saved.daily_questions ? "Done for today. Rest, or get ahead." : `${saved.daily_questions - answered} to go today.`}</p></div>
        </div>
        <div className="card">
          <h2 className="card-title">Score so far</h2>
          {estimate ? <p className="muted small"><strong className="big-num">{estimate.score}</strong> of {estimate.total}. What your answers so far would earn on a full {test.name} paper, before any negative marking. It is a guide, not a prediction.</p>
            : <p className="muted small">Answer at least 10 questions in every {test.name} subject and we will estimate your score on a full paper.</p>}
        </div>
      </section>

      <section className="container">
        <h2>Your next {week.length} day{week.length === 1 ? "" : "s"}</h2>
        <ol className="plan-days">
          {week.map((d, i) => (
            <li key={d.date} className={`card${i === 0 ? " now" : ""}`}>
              <h3>{i === 0 ? "Today" : formatDay(d.date)}</h3>
              <ul>{d.tasks.map((t, k) => <li key={k}><Task t={t} test={test.id} live={i === 0} /></li>)}</ul>
              {d.tasks.length === 1 && <p className="muted small">Light day before the test. Sleep well.</p>}
            </li>
          ))}
        </ol>
        {!access && <p className="alert info">Your plan uses the free questions only. A pass adds {topics.reduce((n, t) => n + t.questions - t.free, 0)} more {test.name} questions and unlimited mocks. <Link href="/pricing">See passes</Link></p>}
      </section>

      {focus.length > 0 && (
        <section className="container">
          <h2>Where your next marks are</h2>
          <p className="muted">Topics that carry more of the paper and still go wrong come first. <Link href={`/topics?test=${test.id}`}>See all topics</Link></p>
          <ol className="focus-list card">
            {focus.slice(0, 6).map((f) => (
              <li key={`${f.subject}-${f.topic}`}>
                <span><strong>{f.topic}</strong><br /><span className="muted small">{f.subject} · {f.accuracy === null ? "not tried yet" : `${f.accuracy}% right of ${f.answered}`}</span></span>
                <StartButton action={startTopic} fields={{ test: test.id, subject: f.subject, topic: f.topic }} label="Practise" name={`Practise ${f.topic}`} small outline />
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="container"><h2>Change my plan</h2>{form}</section>
    </>
  );
}

function Task({ t, test, live }: { t: PlanDay["tasks"][number]; test: string; live: boolean }) {
  const label = <span>{t.label}{t.count ? <span className="muted small"> · {t.count} question{t.count === 1 ? "" : "s"}</span> : null}</span>;
  if (!live) return label;
  return (
    <>
      {label}
      {t.kind === "topic" ? <StartButton action={startTopic} fields={{ test, subject: t.subject!, topic: t.topic!, count: t.count! }} label="Start" name={`Start ${t.topic}`} small />
        : <Link className="btn small outline" href={t.kind === "revise" ? "/revise" : t.kind === "weekend" ? `/mock?test=${test}` : `/quizzes?test=${test}&mode=mock`}>Open</Link>}
    </>
  );
}
