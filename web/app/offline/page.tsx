import type { Metadata } from "next";

export const metadata: Metadata = { title: "You're offline", robots: { index: false } };

export default function OfflinePage() {
  return (
    <>
      <div className="page-head"><div className="container"><h1>You&apos;re offline</h1><p>Test to Campus needs the internet to load questions and save your progress.</p></div></div>
      <section className="container" style={{ maxWidth: 760 }}>
        <p>Check your connection, then try again.</p>
        <a className="btn" href="/dashboard">Try again</a>
      </section>
    </>
  );
}
