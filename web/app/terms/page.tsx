import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms" };

export default function Terms() {
  return (
    <>
      <div className="page-head"><div className="container"><h1>Terms of use</h1><p>Plain-language terms for using Test to Campus. Last updated December 2026.</p></div></div>
      <section className="container" style={{ maxWidth: 760 }}>
        <h2>The service</h2>
        <p>Test to Campus gives information about university entry tests in Pakistan, practice questions, mock tests and related tools. We are not connected to any university or testing body. Dates and rules change: always confirm them on the official website.</p>
        <h2 style={{ marginTop: "1.5rem" }}>Accounts</h2>
        <p>Keep your sign-in email secure. One account is for one student. Do not share passes, copy our question bank, or use bots to access the site.</p>
        <h2 style={{ marginTop: "1.5rem" }}>Passes and payments</h2>
        <p>Passes are paid once and are not renewed automatically. A pass starts when we approve your payment and ends on the date shown on the pricing page. Send the exact amount and a real transaction ID; false payment details lead to the account being closed.</p>
        <h2 style={{ marginTop: "1.5rem" }}>Refunds</h2>
        <p>You can ask for a full refund within 7 days of approval if you have attempted fewer than 2 full mocks with that pass. Use the contact form on the About page.</p>
        <h2 style={{ marginTop: "1.5rem" }}>Our questions</h2>
        <p>Practice questions are written for practice and are not past papers unless marked. We correct reported mistakes as fast as we can. Scores, ranks and aggregates are estimates and do not promise admission.</p>
      </section>
    </>
  );
}
