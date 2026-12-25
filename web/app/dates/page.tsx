import type { Metadata } from "next";
import DateRow from "@/components/DateRow";
import KeepFresh from "@/components/KeepFresh";
import { getTests, getUpcomingEvents, testName } from "@/lib/data";

export const metadata: Metadata = { title: "Test Dates", description: "Upcoming entry test dates and application deadlines in Pakistan, nearest first." };

// Built once and kept in the cache for everyone; built again every 5 minutes and after admin changes.
export const revalidate = 300;

export default async function DatesPage() {
  const [tests, events] = await Promise.all([getTests(), getUpcomingEvents()]);
  return (
    <>
      <KeepFresh at={Date.now()} />
      <div className="page-head"><div className="container"><h1>Test Dates</h1><p>Sorted by nearest date. Dates marked &ldquo;reported&rdquo; come from news sites: always confirm on the official website.</p></div></div>
      <section className="container">
        <h2 className="sr-only">All upcoming dates</h2>
        <div id="date-list">
          {events.map((e) => <DateRow key={e.id} e={e} testName={testName(tests, e.test_id)} />)}
        </div>
        {events.length === 0 && <p className="card empty">No upcoming dates yet.</p>}
      </section>
    </>
  );
}
