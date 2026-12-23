import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Admin", robots: { index: false } };

const LINKS = [["/admin", "Overview"], ["/admin/payments", "Payments"], ["/admin/questions", "Questions"], ["/admin/import", "Import"], ["/review", "Check questions"], ["/admin/reports", "Error reports"],
  ["/admin/dates", "Dates"], ["/admin/news", "News"], ["/admin/settings", "Prices & settings"], ["/admin/codes", "Discount codes"], ["/admin/team", "Teachers"], ["/admin/messages", "Messages"]];

// Every admin page: signed-out visitors go to login, students get "not found".
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin("/admin");
  return (
    <>
      <div className="page-head"><div className="container"><h1>Admin</h1><p>Approve payments, keep questions correct and dates current.</p></div></div>
      <section className="container">
        <nav className="admin-nav chips" aria-label="Admin">
          {LINKS.map(([href, label]) => <Link key={href} className="chip" href={href}>{label}</Link>)}
        </nav>
        {children}
      </section>
    </>
  );
}
