// Shown at once while a personal page is being prepared, in the shape of the page that follows.
// Do not give a loading.tsx to pages that update themselves in place (the quiz and the study plan):
// with one, Next.js keeps showing the old content after router.refresh() or a redirect to the same page.
export default function Skeleton({ title }: { title: string }) {
  return (
    <>
      <div className="page-head"><div className="container"><p className="skeleton-title">{title}</p><div className="bone bone-dark" /></div></div>
      <section className="container" role="status">
        <span className="sr-only">Loading</span>
        <div className="dash-grid" aria-hidden="true">{[1, 2, 3].map((i) => <div key={i} className="card"><div className="bone" /><div className="bone short" /></div>)}</div>
      </section>
    </>
  );
}
