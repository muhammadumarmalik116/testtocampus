# Test to Campus as a paid product: design

Date: 19 December 2026. Approved by Malik in the project thread ("ok") on the design posted there.

## Intent and why

The semester viva is done. Malik wants Test to Campus (the entry-test site for Pakistani students) to become a product that earns money: students make accounts, their progress is saved, and they pay for premium practice. The semester rule of plain HTML, CSS and JavaScript with no server no longer applies.

## Goals

- Real accounts (Google sign-in and email with password), with a profile holding the student's target tests.
- All content (tests, dates, quiz questions) moves from hard-coded JS lists into a database, editable from an admin page without touching code.
- Quiz attempts and answers are saved per student, so the dashboard can show progress, weak subjects and a mistake notebook.
- A free tier and a premium tier. Premium is unlocked by a paid plan with an end date.
- Payments that work in Pakistan today: manual Easypaisa, JazzCash or bank transfer, with the student entering the transaction ID and Malik approving it in the admin page.
- Keep the look, accessibility and SEO quality of the current site (Lighthouse 100 for accessibility, best practices and SEO).

## Non-goals (for this first version)

- Automatic card or wallet payments (Safepay, PayFast, JazzCash API). They need a registered business. The payment step is built so a gateway can be added later.
- Email or SMS reminders (needs an email provider; phase 2).
- AI features (deferred since 30 November; phase 2 or later).
- A mobile app.

## Anti-goals

- Answer keys for premium questions must never reach a browser that has not paid. Grading happens in the database, not in the browser.
- No pirated material (the Prep page rule stays).
- Nothing goes live publicly, and no paid account is created, without Malik's OK.

## Constraints

- Stripe does not support Pakistani merchants. Local gateways need business registration.
- Free plans only for now: Supabase free plan (his organisation already has one active project, "cafeq"), Netlify free plan.
- The team are not programmers, so the admin page must cover everyday edits (dates, questions, payments).

## Approaches considered

1. **Keep the static site and bolt on Supabase from the browser.** Least change, but every page stays a hand-written HTML file, admin edits would not reach the static pages, and server-side checks are awkward. Rejected.
2. **Next.js (React, TypeScript) on Netlify with Supabase.** Pages are rendered on the server from the database (good for SEO), login and premium checks run on the server, and Netlify runs Next.js on its free plan. **Chosen** (Malik approved).
3. **Build it in Lovable.** Fast, but the code lives in Lovable, costs credits for every change, and is harder to own and explain. Rejected.

## Design

### Stack

- Next.js (App Router, TypeScript), styled with the existing `style.css` ported as the global stylesheet so the brand (teal #0D9488, deep navy #0B1B33, light and dark themes) stays.
- Supabase: Auth, Postgres with row-level security (RLS), database functions for quiz serving and grading.
- Netlify for hosting. GitHub Pages cannot run a server, so the live site moves to Netlify when Malik approves going live.

### Data model (Postgres)

- `profiles`: one per user. Name, city, target tests, `role` (`student` or `admin`).
- `tests`: the 10 entry tests and their details (pattern, marking, eligibility, fee, merit formula, links).
- `test_events`: dates and deadlines per test, with an `official` flag and source link.
- `questions`: test, subject, question text, four options, correct option, explanation, `is_premium`, `published`.
- `quiz_attempts` and `attempt_answers`: every attempt and every answer a student gives.
- `plans`: name, price in PKR, length in days, active flag.
- `payments`: who, which plan, method (Easypaisa, JazzCash, bank), transaction ID, amount, status (`pending`, `approved`, `rejected`), who reviewed it and when.
- `subscriptions`: user, plan, start and end, the payment that created it.

### Rules (enforced in the database)

- Anyone can read tests, events and published free questions' text. Nobody reads `correct option` directly from the browser.
- `start_quiz` (database function) returns questions without answers. Free users get a daily limit of questions and only free questions; premium users get the whole bank and mock tests.
- `submit_attempt` grades the answers, saves them, and returns the correct options and explanations for that attempt only.
- A user is premium while they have a subscription whose end date is in the future.
- Only admins can change content, see all payments, and approve or reject them. Approving a payment creates the subscription in the same step.

### Pages

- Public, as today: Home, Entry Tests, Test details, Dates, Prep, Calculator, About, 404. Now read from the database.
- New: Sign in / Sign up, Dashboard (target tests, next dates, scores over time, weak subjects, mistake notebook), Quizzes (practice and timed mock, saved), Pricing, Checkout (payment instructions and transaction ID form), Account.
- Admin: payments queue, questions (add, edit, publish, mark premium), tests and dates.

### Migration of current content

A seed script turns `js/data.js` and `js/questions.js` into SQL inserts, so every existing test, date and question is in the database from day one.

## Left to the builder

- Exact free daily limit and plan prices: placeholders (20 questions a day; prices from the market research thread) kept in the `plans` table so they change without code.
- Component structure, file layout, and test tooling.

## Phase 2 (after this version)

Market research recommendations, email reminders before deadlines, an automatic payment gateway once a business is registered, AI explanations.

## Changes after the market research (19 Dec 2026)

The market research ([report](https://claude.ai/artifact/2xrDj4LCGFhpcQ9sdJ15Hm)) changed these parts of the design. The code follows this section where it differs from the text above.

- **Passes instead of subscriptions.** Pakistani students pay once per test season and there is no reliable auto-renew with manual payments. The `subscriptions` table became `entitlements`: a prepaid pass for some tests (or all), ending on a fixed date or after a number of days.
- **Plans and prices (editable in admin):** All-tests season pass Rs 2,499 until 31 Oct 2027 (featured); MDCAT pass Rs 1,499 until 31 Oct 2027; single-test pass Rs 999 for 180 days (any test except MDCAT).
- **Free tier:** 25 practice questions a day (Pakistan time), one free full mock per test, and the latest 10 mistakes in the notebook.
- **Mocks follow each test's real format** (subjects, counts and time, scaled down when the bank is smaller), and results show rank and percentile among students who took that test's mock.
- **Error reports** on every question, reviewed in admin, because answer-key mistakes were the top complaint about competitors.
- **Payment methods:** Easypaisa, JazzCash, Raast and bank transfer. Each payment has a reference code (TTC-XXXXX), the transaction ID must be unique, and an optional screenshot is kept in private storage.
- **Hosting:** the research recommends Supabase Pro ($25/month) before real students pay, because free projects pause after a week without visits.
