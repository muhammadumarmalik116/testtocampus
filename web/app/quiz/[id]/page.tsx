import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getTest, getWeekly } from "@/lib/data";
import { addDays } from "@/lib/plan";
import { createClient } from "@/lib/supabase/server";
import QuizRunner from "./QuizRunner";
import Result from "./Result";

export const metadata: Metadata = { title: "Quiz", robots: { index: false } };

export default async function QuizPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser(`/quiz/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: attempt, error } = await supabase.rpc("get_attempt", { p_attempt: id });
  if (error || !attempt) notFound();
  const test = await getTest(attempt.test_id);
  const testName = test?.name ?? attempt.test_id;

  if (attempt.submitted) {
    const [{ data: result }, { data: access }, weekly] = await Promise.all([
      supabase.rpc("attempt_result", { p_attempt: id }),
      supabase.rpc("has_access", { p_test: attempt.test_id }),
      attempt.mode === "weekly" ? getWeekly() : null,
    ]);
    const answersOn = weekly?.window ? addDays(weekly.window.closes_on, 1) : undefined;
    return (
      <>
        <div className="page-head"><div className="container"><h1>Your result</h1><p>{testName}</p></div></div>
        <section className="container"><Result r={result} testName={testName} hasAccess={Boolean(access)} answersOn={answersOn} /></section>
      </>
    );
  }
  return (
    <section className="container">
      <h1 className="sr-only">{testName} quiz</h1>
      <QuizRunner attemptId={id} testName={testName} mode={attempt.mode} questions={attempt.questions}
        startedAt={attempt.started_at} serverNow={Date.now()} durationSec={attempt.duration_sec} checked={attempt.checked ?? {}} />
    </section>
  );
}
