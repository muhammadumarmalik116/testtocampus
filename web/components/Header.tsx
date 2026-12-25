import Link from "next/link";
import NavLinks, { PremiumPill } from "./NavLinks";
import ThemeToggle from "./ThemeToggle";

// The same for every visitor, so pages can be cached; the personal links are filled in by NavLinks.
export default function Header() {
  return (
    <header className="navbar">
      <nav className="container nav-inner" aria-label="Main">
        <Link className="logo" href="/">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="logo-light" src="/images/logo-light-bg.svg" alt="Test to Campus" width={528} height={100} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="logo-dark" src="/images/logo-dark-bg.svg" alt="Test to Campus" width={528} height={100} />
        </Link>
        <NavLinks />
        <PremiumPill />
        <ThemeToggle />
      </nav>
    </header>
  );
}
