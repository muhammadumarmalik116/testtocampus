import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import DateRow from "@/components/DateRow";
import { getTest, getUpcomingEvents } from "@/lib/data";
import { FIELD_NAMES } from "@/lib/types";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const test = await getTest((await params).id);
  return test ? { title: test.name, description: `${test.name}: pattern, marking, eligibility, fee, how to apply, merit formula and dates.` } : {};
}

export default async function TestPage({ params }: Props) {
  const { id } = await params;
  const [test, events] = await Promise.all([getTest(id), getUpcomingEvents(id)]);
  if (!test) notFound();
  const facts: [string, string][] = [
    ["Dates", test.date_note], ["Pattern", test.pattern], ["Marking", test.marking], ["Eligibility", test.eligibility],
    ["Fee", test.fee], ["How to apply", test.apply], ["Merit formula", test.merit],
  ];
  return (
    <>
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
      <section className="container">
        <h2>Upcoming dates</h2>
        {events.length ? events.map((e) => <DateRow key={e.id} e={e} testName={test.name} />)
          : <p className="muted">No upcoming dates announced yet. Check the official website.</p>}
      </section>
    </>
  );
}
