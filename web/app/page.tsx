import Link from "next/link";
import Countdown from "@/components/Countdown";
import DateRow from "@/components/DateRow";
import QuestionOfTheDay from "@/components/QuestionOfTheDay";
import { getTests, getUpcomingEvents, testName } from "@/lib/data";
import { formatDate } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createClient();
  const [tests, events, stats, qotd] = await Promise.all([
    getTests(),
    getUpcomingEvents(),
    supabase.rpc("site_stats").then((r) => r.data as { tests: number; questions: number; upcoming: number } | null),
    supabase.rpc("question_of_the_day").then((r) => r.data),
  ]);
  const next = events[0];

  return (
    <>
      <section className="hero">
        <div className="blob blob-1" aria-hidden="true" />
        <div className="blob blob-2" aria-hidden="true" />
        <div className="container hero-inner">
          <div className="hero-text">
            <p className="eyebrow">MDCAT · ECAT · NUST NET · FAST · and more</p>
            <h1>Every entry test.<br /><span>One clear path to campus.</span></h1>
            <p>Track every test date, practise with explained MCQs, sit timed mocks in the real format and see where you rank.</p>
            <form className="search-form" action="/tests">
              <input type="search" name="q" placeholder="Search a test, e.g. NUST" aria-label="Search entry tests" />
              <button className="btn" type="submit">Search</button>
            </form>
          </div>
          <aside className="next-card" aria-live="polite">
            <p className="muted">Next on the calendar</p>
            {next ? (
              <>
                <Countdown date={next.date} />
                <h2>{next.title}</h2>
                <p className="muted">{formatDate(next.date)} · {testName(tests, next.test_id)}</p>
              </>
            ) : <h2>No upcoming dates yet</h2>}
          </aside>
        </div>
      </section>

      <section className="container stats">
        <h2 className="sr-only">Test to Campus in numbers</h2>
        <div className="stat"><strong>{stats?.tests ?? tests.length}</strong><span>entry tests covered</span></div>
        <div className="stat"><strong>{stats?.questions ?? 0}</strong><span>practice questions</span></div>
        <div className="stat"><strong>{stats?.upcoming ?? events.length}</strong><span>upcoming dates</span></div>
        <div className="stat"><strong>4</strong><span>fields of study</span></div>
      </section>

      <section className="container">
        <h2>Coming up</h2>
        {events.slice(0, 4).map((e) => <DateRow key={e.id} e={e} testName={testName(tests, e.test_id)} />)}
        <Link className="btn outline" href="/dates">See all dates</Link>
      </section>

      {qotd && (
        <section className="container">
          <h2>Question of the day</h2>
          <QuestionOfTheDay q={{ ...qotd, test_name: testName(tests, qotd.test_id) }} />
        </section>
      )}

      <section className="container">
        <h2>Start preparing</h2>
        <div className="grid">
          <article className="card"><h3>Free daily practice</h3><p>Up to 25 explained MCQs a day and one full mock per test, free with an account.</p><p><Link href="/quizzes">Start practising</Link></p></article>
          <article className="card"><h3>Timed mocks with rank</h3><p>Real paper formats, a timer, your percentile and your rank among students.</p><p><Link href="/pricing">See passes</Link></p></article>
          <article className="card"><h3>Merit calculator</h3><p>Work out your aggregate with NUST, FAST and MDCAT formulas.</p><p><Link href="/calculator">Calculate</Link></p></article>
        </div>
      </section>
    </>
  );
}
