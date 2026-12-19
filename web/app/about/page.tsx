import type { Metadata } from "next";
import ContactForm from "./ContactForm";

export const metadata: Metadata = { title: "About & Contact", description: "Who runs Test to Campus, answers to common questions, and how to contact us." };

const TEAM = [
  ["MU", "Muhammad Umar Malik", "Founder and Lead Developer"],
  ["FM", "Farzeen Mumtaz", "Design"],
  ["TQ", "Talha Qureshi", "Content"],
  ["AK", "Areeba Khalid", "Documentation"],
  ["AM", "Aneeqa Munir", "Quiz Content and Quality"],
];

const FAQ: [string, string][] = [
  ["Is this an official website?", "No. Test to Campus is run by students. Always confirm dates and rules on the organiser's official website; every date shows its source."],
  ["Are the questions past papers?", "No. They are practice questions written for Test to Campus, matched to each test's published syllabus. If you spot a mistake, use \"Report an error\" under the question."],
  ["What is free?", "All test information, dates, the calculator and prep links, up to 25 practice questions a day with explanations, and one full mock per test."],
  ["What does a pass add?", "Unlimited practice, every timed mock in the real format, your rank and percentile, subject analytics and the full mistake notebook. Passes are paid once and do not renew automatically."],
  ["How do I pay?", "By Easypaisa, JazzCash, Raast or bank transfer. Send the amount, then enter the transaction ID on the checkout page. We check it and switch on your pass, usually within a few hours."],
  ["Can I get a refund?", "Yes: a full refund within 7 days of approval if you have attempted fewer than 2 full mocks. Contact us using the form below."],
  ["Where is my progress saved?", "In your account, so it follows you to any phone or computer you sign in on."],
];

export default function AboutPage() {
  return (
    <>
      <div className="page-head"><div className="container"><h1>About &amp; Contact</h1><p>Students must follow many tests on many websites. We bring them together so nobody misses a deadline, and help them practise for what is actually on the paper.</p></div></div>
      <section className="container">
        <h2>Our team</h2>
        <div className="grid">
          {TEAM.map(([initials, name, role]) => (
            <article key={name} className="card team-card"><span className="avatar" aria-hidden="true">{initials}</span><h3>{name}</h3><p className="muted">{role}</p></article>
          ))}
        </div>
      </section>
      <section className="container">
        <h2>FAQ</h2>
        {FAQ.map(([q, a]) => (
          <details key={q} className="acc"><summary className="acc-btn">{q}</summary><div className="acc-panel"><p>{a}</p></div></details>
        ))}
      </section>
      <section className="container">
        <h2>Contact us</h2>
        <ContactForm />
      </section>
    </>
  );
}
