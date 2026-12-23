import Link from "next/link";

export default function NotFound() {
  return (
    <section className="container" style={{ textAlign: "center", padding: "4rem 0" }}>
      <p className="big-404" aria-hidden="true">4<span>0</span>4</p>
      <h1 style={{ fontSize: "2rem" }}>This page is not on the syllabus</h1>
      <p className="muted" style={{ margin: "1rem 0 1.5rem" }}>The link may be old or mistyped.</p>
      <p className="row" style={{ justifyContent: "center" }}><Link className="btn" href="/">Go home</Link><Link className="btn outline" href="/tests">Browse tests</Link></p>
    </section>
  );
}
