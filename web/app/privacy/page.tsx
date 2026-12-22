import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <>
      <div className="page-head"><div className="container"><h1>Privacy policy</h1><p>What we keep about you and why. Last updated December 2026.</p></div></div>
      <section className="container" style={{ maxWidth: 760 }}>
        <h2>What we keep</h2>
        <ul>
          <li>Your email address and, if you add them, your name, city and the tests you are preparing for.</li>
          <li>Your quiz answers and scores, to show your progress, mistakes and rank.</li>
          <li>Payment details you give us: transaction ID, the number or account you paid from, and an optional screenshot. Screenshots are stored privately and only our admins can open them.</li>
          <li>Messages you send through the contact form.</li>
        </ul>
        <h2 style={{ marginTop: "1.5rem" }}>What we do not do</h2>
        <p>We do not sell your data and we do not show ads inside quizzes. Mock test ranks show positions only. The Daily Challenge leaderboard shows your first name, the first letter of your last name and your city, if you added them, and never your email. Leave your name blank on My account to appear as &quot;Student&quot;.</p>
        <h2 style={{ marginTop: "1.5rem" }}>Where it is stored</h2>
        <p>Your data is stored with our database provider, Supabase. Sign-in is handled by Supabase Auth, or by Google if you choose Google sign-in.</p>
        <h2 style={{ marginTop: "1.5rem" }}>Your choices</h2>
        <p>You can change your profile at any time on the My account page. To delete your account and data, contact us through the About page.</p>
      </section>
    </>
  );
}
