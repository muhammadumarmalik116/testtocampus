"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const LINKS = [
  ["/", "Home"], ["/tests", "Entry Tests"], ["/dates", "Test Dates"], ["/quizzes", "Quizzes"],
  ["/prep", "Prep Material"], ["/calculator", "Calculator"], ["/pricing", "Pricing"],
] as const;

// Main menu: marks the current page and opens as a drop-down on phones.
export default function NavLinks({ signedIn, isAdmin }: { signedIn: boolean; isAdmin: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const current = (href: string) => (href === "/" ? path === "/" : path.startsWith(href)) ? "page" : undefined;

  return (
    <>
      <ul className={`nav-links${open ? " open" : ""}`} id="nav-links">
        {LINKS.map(([href, label]) => (
          <li key={href}><Link href={href} aria-current={current(href)}>{label}</Link></li>
        ))}
        {signedIn ? (
          <>
            <li><Link href="/dashboard" aria-current={current("/dashboard")}>Dashboard</Link></li>
            {isAdmin && <li><Link href="/admin" aria-current={current("/admin")}>Admin</Link></li>}
          </>
        ) : (
          <li className="nav-signin"><Link href="/login" aria-current={current("/login")}>Sign in</Link></li>
        )}
      </ul>
      <button className="icon-btn menu-btn" type="button" aria-expanded={open} aria-controls="nav-links"
        aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
        <svg className="icon-menu" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        <svg className="icon-close" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </>
  );
}
