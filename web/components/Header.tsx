import Link from "next/link";
import { getSession } from "@/lib/auth";
import NavLinks from "./NavLinks";
import ThemeToggle from "./ThemeToggle";

export default async function Header() {
  const session = await getSession().catch(() => null);
  return (
    <header className="navbar">
      <nav className="container nav-inner" aria-label="Main">
        <Link className="logo" href="/">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="logo-light" src="/images/logo-light-bg.svg" alt="Test to Campus" width={528} height={100} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="logo-dark" src="/images/logo-dark-bg.svg" alt="Test to Campus" width={528} height={100} />
        </Link>
        <NavLinks signedIn={Boolean(session)} isAdmin={session?.profile?.role === "admin"} />
        {session && session.premium && <span className="premium-pill" title="Premium is active">Premium</span>}
        <ThemeToggle />
      </nav>
    </header>
  );
}
