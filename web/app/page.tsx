import Link from "next/link";
import Art, { type ArtName } from "@/components/Art";
import CampusPath from "@/components/CampusPath";
import Countdown from "@/components/Countdown";
import DateRow from "@/components/DateRow";
import KeepFresh from "@/components/KeepFresh";
import NewsCard from "@/components/NewsCard";
import QuestionOfTheDay from "@/components/QuestionOfTheDay";
import { getStats, getTests, getUpcomingEvents, getWeeklyCached, testName } from "@/lib/data";
import { formatDate, formatDay } from "@/lib/dates";
import { getNews } from "@/lib/news";
import { must, publicClient } from "@/lib/supabase/public";

// Built once and kept in the cache for everyone; built again every 5 minutes and after admin changes.
export const revalidate = 300;

const FEATURES: { art: ArtName; title: string; text: string; href: string; link: string }[] = [
  { art: "practice", title: "Free daily practice", text: "Up to 25 explained MCQs a day and one timed mock per test, free with an account.", href: "/quizzes", link: "Start practising" },
  { art: "plan", title: "A plan for every day", text: "Give us your test date. We count down and pick the topics that will gain you the most marks.", href: "/plan", link: "Make a plan" },
  { art: "revise", title: "Smart revision", text: "Every question you get wrong comes back after 1, 3, 7 and 14 days until you have mastered it.", href: "/revise", link: "How it works" },
  { art: "merit", title: "Merit calculator", text: "Work out your aggregate with NUST, FAST and MDCAT formulas.", href: "/calculator", link: "Calculate" },
];

export default async function Home() {
  const supabase = publicClient();
  const [tests, events, stats, qotd, news, players, weekly] = await Promise.all([
    getTests(),
    getUpcomingEvents(),
    getStats(),
    supabase.rpc("question_of_the_day").then(must),
    getNews(3),
    supabase.rpc("daily_counts").then((r) => ((must(r) ?? []) as { players: number }[]).reduce((n, x) => n + x.players, 0)),
    getWeeklyCached(),
  ]);
  const next = events[0];

  return (
    <>
      <KeepFresh at={Date.now()} />
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-text">
            <p className="eyebrow">MDCAT · ECAT · NUST NET · FAST · and more</p>
            <h1>Every entry test.<br /><span>One clear path to campus.</span></h1>
            <p>Track every test date, practise with explained MCQs, sit timed mocks in the real format and see where you rank.</p>
            <form className="search-form" action="/tests">
              <input type="search" name="q" placeholder="Search a test, e.g. NUST" aria-label="Search entry tests" />
              <button className="btn" type="submit">Search</button>
            </form>
            <p className="hero-links"><Link href="/quizzes">Start practising free</Link><Link href="/plan">Make my study plan</Link></p>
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
        <CampusPath />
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

      {weekly.window && weekly.tests.length > 0 && (
        <section className="container">
          <div className="weekend-banner">
            <div>
              <p className="kicker">{weekly.window.is_open ? <><span className="live-dot" aria-hidden="true" />Open until {formatDay(weekly.window.closes_on)}</> : `Opens ${formatDay(weekly.window.next_opens_on)}`}</p>
              <h2>Weekend National Mock</h2>
              <p>One 40-question paper for every student in Pakistan, timed like the real test. {weekly.tests.map((t) => testName(tests, t.test_id)).join(", ")}. Free.</p>
            </div>
            <Link className="btn" href="/mock">{weekly.window.is_open ? "Take the mock" : "See how it works"}</Link>
          </div>
        </section>
      )}

      <section className="container">
        <div className="card daily-banner">
          <div>
            <p className="kicker">Daily Challenge</p>
            <h2>10 questions. Same for everyone. One try.</h2>
            <p className="muted">New every midnight for MDCAT, ECAT, NUST NET and more. Beat your friends on today&apos;s leaderboard{players ? `: ${players} student${players === 1 ? " has" : "s have"} played today` : ""}.</p>
          </div>
          <Link className="btn" href="/daily">Play today&apos;s challenge</Link>
        </div>
      </section>

      {news.length > 0 && (
        <section className="container">
          <h2>Verified news</h2>
          <div className="news-list">{news.map((p) => <NewsCard key={p.id} post={p} testName={p.test_id ? testName(tests, p.test_id) : undefined} />)}</div>
          <Link className="btn outline" href="/news">All news and rumour checks</Link>
        </section>
      )}

      {qotd && (
        <section className="container">
          <h2>Question of the day</h2>
          <QuestionOfTheDay key={qotd.id} q={{ ...qotd, test_name: testName(tests, qotd.test_id) }} />
        </section>
      )}

      <section className="container">
        <h2>Start preparing</h2>
        <div className="grid feature-grid">
          {FEATURES.map((f) => (
            <Link key={f.href} className="card feature" href={f.href}>
              <Art name={f.art} /><h3>{f.title}</h3><p>{f.text}</p><span className="feature-link">{f.link}</span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
