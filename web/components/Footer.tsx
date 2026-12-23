import Link from "next/link";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <Link href="/"><img src="/images/logo-dark-bg.svg" alt="Test to Campus" width={528} height={100} /></Link>
          <p>Pakistan&apos;s university entry tests in one place: dates, practice quizzes, study material and a merit calculator.</p>
        </div>
        <nav aria-label="Footer: explore">
          <h2>Explore</h2>
          <ul>
            <li><Link href="/tests">Entry Tests</Link></li>
            <li><Link href="/dates">Test Dates</Link></li>
            <li><Link href="/news">Verified News</Link></li>
            <li><Link href="/pricing">Pricing</Link></li>
            <li><Link href="/corrections">Corrections</Link></li>
            <li><Link href="/about">About &amp; Contact</Link></li>
          </ul>
        </nav>
        <nav aria-label="Footer: prepare">
          <h2>Prepare</h2>
          <ul>
            <li><Link href="/quizzes">Practice Quizzes</Link></li>
            <li><Link href="/daily">Daily Challenge</Link></li>
            <li><Link href="/mock">Weekend National Mock</Link></li>
            <li><Link href="/mcqs">Sample MCQs</Link></li>
            <li><Link href="/plan">Study Plan</Link></li>
            <li><Link href="/prep">Books &amp; PDFs</Link></li>
            <li><Link href="/calculator">Merit Calculator</Link></li>
            <li><Link href="/dashboard">My Dashboard</Link></li>
          </ul>
        </nav>
        <nav aria-label="Footer: official sources">
          <h2>Official sources</h2>
          <ul>
            <li><a href="https://pmdc.pk" target="_blank" rel="noopener">PMDC (MDCAT)</a></li>
            <li><a href="https://ecat.uet.edu.pk/General/Ecat" target="_blank" rel="noopener">UET (ECAT)</a></li>
            <li><a href="https://ugadmissions.nust.edu.pk" target="_blank" rel="noopener">NUST (NET)</a></li>
            <li><a href="https://nu.edu.pk/Admissions/Schedule" target="_blank" rel="noopener">FAST-NUCES</a></li>
          </ul>
        </nav>
      </div>
      <div className="footer-bottom">
        <div className="container">
          <p>&copy; {new Date().getFullYear()} Test to Campus &middot; <Link href="/terms">Terms</Link> &middot; <Link href="/privacy">Privacy</Link></p>
          <p>Not an official website of any university or testing body. Always confirm dates and rules on the official source.</p>
        </div>
      </div>
    </footer>
  );
}
