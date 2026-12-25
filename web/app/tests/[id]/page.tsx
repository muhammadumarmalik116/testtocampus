import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import DateRow from "@/components/DateRow";
import KeepFresh from "@/components/KeepFresh";
import { getCounts, getTest, getTests, getUpcomingEvents, getWeeklyCached } from "@/lib/data";
import { slug } from "@/lib/slug";
import { FIELD_NAMES } from "@/lib/types";

type Props = { params: Promise<{ id: string }> };

// Built once and kept in the cache for everyone; built again every 5 minutes and after admin changes.
export const revalidate = 300;
export const generateStaticParams = async () => (await getTests()).map(({ id }) => ({ id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const test = await getTest((await params).id);
  return test ? { title: test.name, description: `${test.name}: pattern, marking, eligibility, fee, how to apply, merit formula and dates.` } : {};
}

export default async function TestPage({ params }: Props) {
  const { id } = await params;
  const [test, events, counts, weekly] = await Promise.all([getTest(id), getUpcomingEvents(id), getCounts(), getWeeklyCached()]);
  if (!test) notFound();
  const subjects = counts.filter((c) => c.test_id === id && c.free > 0);
  const facts: [string, string][] = [
    ["Dates", test.date_note], ["Pattern", test.pattern], ["Marking", test.marking], ["Eligibility", test.eligibility],
    ["Fee", test.fee], ["How to apply", test.apply], ["Merit formula", test.merit],
  ];
  return (
    <>
      <KeepFresh at={Date.now()} />
      <div className="page-head"><div className="container"><h1>{test.name}</h1><p>{test.organiser}</p></div></div>
      <section className="container">
        <h2 className="sr-only">Test details</h2>
        <div className="card">
          {test.fields.map((f) => <span key={f} className="tag">{FIELD_NAMES[f]}</span>)}
          <dl>{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          <p className="row">
            <a className="btn" href={test.link} target="_blank" rel="noopener">Official website</a>
            <Link className="btn outline" href={`/quizzes?test=${test.id}`}>Practise {test.name}</Link>
          </p>
          {test.source && <p className="muted small">Source: <a href={test.source} target="_blank" rel="noopener">{test.source}</a></p>}
        </div>
      </section>
      {subjects.length > 0 && (
        <section className="container">
          <h2>Prepare for {test.name}</h2>
          <p className="muted">Free sample MCQs with answers, by subject:</p>
          <p className="chips">{subjects.map((c) => <Link key={c.subject} className="chip" href={`/mcqs/${test.id}/${slug(c.subject)}`}>{c.subject}</Link>)}</p>
          <p className="row"><Link className="btn outline" href="/plan">Make a study plan</Link>{weekly.tests.some((t) => t.test_id === id) && <Link className="btn outline" href={`/mock?test=${id}`}>Free weekend mock</Link>}</p>
        </section>
      )}
      <section className="container">
        <h2>Upcoming dates</h2>
        {events.length ? events.map((e) => <DateRow key={e.id} e={e} testName={test.name} />)
          : <p className="muted">No upcoming dates announced yet. Check the official website.</p>}
      </section>
    </>
  );
}
