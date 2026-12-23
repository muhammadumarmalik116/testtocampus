# Test to Campus paid product: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Next.js + Supabase version of Test to Campus with accounts, saved quiz progress, a free and a premium tier, manual payments and an admin page.

**Architecture:** The new app lives in `web/` so the current static site at the repo root keeps serving GitHub Pages until Malik switches. All business rules (premium check, daily limit, grading, payment approval) live in Postgres functions and row-level security; the Next.js app only renders and calls them. Content is seeded from the existing `js/data.js` and `js/questions.js`.

**Tech Stack:** Next.js 15 (App Router, TypeScript), `@supabase/ssr` + `@supabase/supabase-js`, Postgres 16 locally for database tests, Vitest for TypeScript units, Playwright for smoke tests, Netlify (`@netlify/plugin-nextjs`).

**Spec:** `docs/superpowers/specs/2026-12-19-paid-product-design.md`

## Global Constraints

- Brand: teal `#0D9488`, deep navy `#0B1B33`, light blue `#BAE6FD`, off-white `#F9FAFB`; light and dark themes; reuse the current `css/style.css` look.
- Premium answer keys never reach a non-premium browser: `questions.correct` is never selectable by `anon` or non-admin `authenticated`.
- Days for the free limit are counted in `Asia/Karachi`.
- Free daily limit default 20 questions, stored in `app_settings`, not code.
- Plan prices are rows in `plans`, in whole PKR.
- Payment methods: `easypaisa`, `jazzcash`, `bank`.
- No pirated material; keep the disclaimer "Not an official website of any university or testing body."
- Accessibility: labels on every input, skip link, keyboard friendly, `prefers-reduced-motion` respected.
- Nothing is deployed publicly and no paid account is created in this plan.

## Review Focus

1. A free user who reloads or starts several quizzes in one day must not get past the daily limit (counted across attempts). Test in Task 1.
2. A user submitting answers twice for the same attempt, or for someone else's attempt, must be refused. Test in Task 1.
3. A subscription that has ended must stop premium access the next moment; a new approval while one is active extends from the current end date. Test in Task 1.
4. Approving an already approved or rejected payment must fail, not create a second subscription. Test in Task 1.
5. A signed-out visitor opening `/dashboard`, `/quiz`, `/checkout` or `/admin` is sent to `/login?next=...`; a non-admin opening `/admin` gets 404. Test in Task 9.

---

### Task 1: Database schema, rules and functions

**Files:**
- Create: `web/supabase/migrations/20261219000000_init.sql`
- Create: `web/supabase/tests/local_auth_stub.sql` (local-only `auth` schema: `auth.users`, `auth.uid()` from `request.jwt.claim.sub`, roles `anon`, `authenticated`, `service_role`)
- Create: `web/supabase/tests/rules_test.sql` (plain `DO` blocks that `RAISE EXCEPTION` on failure)
- Create: `web/scripts/test-db.sh` (creates a throwaway database, loads stub, migration, seed if present, runs tests)

**Interfaces (Produces):**
- Tables: `profiles(id uuid pk → auth.users, full_name text, city text, target_tests text[], role text check in ('student','admin') default 'student', created_at)`, `tests(id text pk, name, fields text[], organiser, date_note, pattern, marking, eligibility, fee, apply, merit, link, source, sort int)`, `test_events(id bigserial, test_id → tests, date date, type text check in ('Test','Deadline'), title, official bool, source)`, `questions(id uuid, test_id, subject, body, options text[4], correct smallint 0..3, explanation, is_premium bool, published bool)`, `quiz_attempts(id uuid, user_id, test_id, mode text check in ('practice','mock'), question_ids uuid[], started_at, submitted_at, score int, total int)`, `attempt_answers(attempt_id, question_id, chosen smallint null, is_correct bool, pk(attempt_id, question_id))`, `plans(id text pk, name, price_pkr int, days int, active bool)`, `payments(id uuid, user_id, plan_id, method, txn_ref text unique, amount_pkr int, status text check in ('pending','approved','rejected') default 'pending', note, created_at, reviewed_by, reviewed_at)`, `subscriptions(id uuid, user_id, plan_id, starts_at timestamptz, ends_at timestamptz, payment_id unique)`, `app_settings(key text pk, value jsonb)`.
- Trigger: new `auth.users` row → `profiles` row.
- `is_admin() returns boolean`, `is_premium() returns boolean`
- `start_quiz(p_test text, p_mode text, p_count int, p_subject text default null) returns jsonb` → `{attempt_id, questions:[{id,subject,body,options}], remaining_today}`; options shuffled per attempt is NOT required (client shows as stored). Errors: `not_signed_in`, `premium_required` (mock mode or no free questions), `daily_limit`. Free users: only `is_premium=false`, capped by remaining. `p_count` clamped 1..200.
- `submit_attempt(p_attempt uuid, p_answers jsonb) returns jsonb` → `{score,total,results:[{question_id,chosen,correct,is_correct,explanation}]}`. Errors: `not_found` (not yours), `already_submitted`.
- `my_mistakes(p_limit int default 50) returns table(question_id uuid, test_id text, subject text, body text, options text[], chosen smallint, correct smallint, explanation text, answered_at timestamptz)`
- `my_subject_stats() returns table(test_id text, subject text, answered int, correct int)`
- `question_of_the_day() returns jsonb` (one free published question chosen by date, answer included).
- `submit_payment(p_plan text, p_method text, p_txn text) returns uuid` (amount taken from the plan). Errors: `not_signed_in`, `bad_plan`, `bad_method`, `duplicate_txn`.
- `review_payment(p_payment uuid, p_approve boolean, p_note text default null) returns void`. Admin only (`forbidden`); only from `pending` (`not_pending`). Approval inserts a subscription starting at `greatest(now(), current latest ends_at)` for `plan.days`.
- RLS: `tests`, `test_events`, `plans` (active) readable by everyone, writable by admin. `questions`: admin only (all access through functions). `profiles`: own row read/update (not `role`); admin all. `quiz_attempts`, `attempt_answers`, `payments`, `subscriptions`: own rows read, admin all; writes only through functions.

- [ ] **Step 1:** Write `rules_test.sql` covering: anon cannot select `questions`; free user `start_quiz` returns only free questions and `remaining_today` drops; 21st question in one day raises `daily_limit` across two attempts; `mock` raises `premium_required` for free user; `submit_attempt` on another user's attempt raises `not_found`, second submit raises `already_submitted`; score equals number correct; `submit_payment` duplicate txn raises `duplicate_txn`; non-admin `review_payment` raises `forbidden`; approve creates subscription and `is_premium()` true; approving again raises `not_pending`; second approval while active extends from previous `ends_at`; expired subscription → `is_premium()` false; user cannot update own `role`.
- [ ] **Step 2:** Run `bash web/scripts/test-db.sh` — expect failure (migration missing).
- [ ] **Step 3:** Write the migration (functions `security definer`, `set search_path = public`).
- [ ] **Step 4:** Run `bash web/scripts/test-db.sh` — expect `ALL DB TESTS PASSED`.
- [ ] **Step 5:** Commit.

### Task 2: Seed from the current site

**Files:**
- Create: `web/scripts/build-seed.mjs` (loads `../js/data.js` and `../js/questions.js` in `node:vm`, writes `web/supabase/seed.sql`)
- Create: `web/supabase/seed.sql` (generated, committed)
- Test: `web/scripts/build-seed.test.mjs` (Vitest)

**Interfaces:** Produces `buildSeed(dataSrc: string, questionsSrc: string): string`. Seed inserts all 10 tests, all `EVENTS`, all quiz questions (first half of each test's questions `is_premium=false`, rest `true`), plans `monthly` (Rs 499, 30 days) and `season` (Rs 1,499, 120 days) as placeholders, `app_settings` `free_daily_questions=20`, payment account details placeholder `payment_accounts`.

- [ ] **Step 1:** Test: output contains 10 `insert into tests` values, the `mdcat` row, every event title, and the question count equals the count in `QUIZZES`; single quotes are escaped.
- [ ] **Step 2–4:** fail → implement → pass; run `test-db.sh` with seed loaded.
- [ ] **Step 5:** Commit.

### Task 3: Next.js app shell

**Files:** `web/package.json`, `web/next.config.ts`, `web/tsconfig.json`, `web/netlify.toml`, `web/.env.example` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`), `web/app/layout.tsx`, `web/app/globals.css` (ported from `css/style.css` plus new sections for forms, dashboard, admin), `web/components/Header.tsx`, `Footer.tsx`, `ThemeToggle.tsx`, `web/lib/supabase/server.ts` (`createClient(): SupabaseClient`), `web/lib/supabase/client.ts`, `web/middleware.ts` (session refresh), `web/lib/auth.ts` (`getUser()`, `requireUser(next: string)`, `requireAdmin()`), images copied from repo `images/`.

- [ ] Build passes: `cd web && npm run build`. Header shows Sign in or the user menu. Commit.

### Task 4: Public pages from the database

**Files:** `web/app/page.tsx` (hero, countdown, stats, upcoming dates, question of the day), `web/app/tests/page.tsx` (+ client filter component), `web/app/tests/[id]/page.tsx`, `web/app/dates/page.tsx` (+ `.ics` route `web/app/dates/[id]/ics/route.ts`), `web/app/prep/page.tsx` (ported content), `web/app/calculator/page.tsx` + `web/lib/merit.ts`, `web/app/about/page.tsx`, `web/app/not-found.tsx`, `web/app/sitemap.ts`, `web/app/robots.ts`.

**Interfaces:** `aggregate(weights: [number,number,number], parts: [got,total][]): {points: number[], total: number} | {error: string}` in `web/lib/merit.ts` with the same formulas list and messages as `js/calculator.js`.

- [ ] Vitest for `aggregate` (NUST 150/200, 900/1100, 1000/1100 → expected value; weights not summing to 100 → the existing error text). Pages render with seeded data. Commit.

### Task 5: Sign in, sign up, account

**Files:** `web/app/login/page.tsx` (email + password sign in/up, Google button, `next` param), `web/app/auth/callback/route.ts`, `web/app/account/page.tsx` (name, city, target tests; sign out), server actions in `web/app/account/actions.ts`.

- [ ] Smoke: signed-out `/account` redirects to `/login?next=/account`. Commit.

### Task 6: Quizzes with saved progress

**Files:** `web/app/quizzes/page.tsx` (choose test, practice or mock, subject, count; shows remaining today and premium lock), `web/app/quiz/[attempt]/page.tsx` + `QuizRunner.tsx` (timer for mock, one question at a time, submit), `web/app/quiz/actions.ts` (`startQuiz`, `submitAttempt` calling the RPCs), result view with score ring and review.

- [ ] Error codes from Task 1 map to friendly messages with an Upgrade link. Commit.

### Task 7: Dashboard

**Files:** `web/app/dashboard/page.tsx` (target tests' next dates, recent attempts with scores, subject accuracy bars from `my_subject_stats`, plan status and end date), `web/app/dashboard/mistakes/page.tsx` (`my_mistakes`).

- [ ] Renders empty states for a new user. Commit.

### Task 8: Pricing and manual checkout

**Files:** `web/app/pricing/page.tsx` (free vs premium table from `plans`), `web/app/checkout/[plan]/page.tsx` (payment account details from `app_settings.payment_accounts`, form: method, transaction ID; calls `submit_payment`), `web/app/account/payments` section listing own payments and status.

- [ ] `duplicate_txn` shows "This transaction ID was already submitted." Commit.

### Task 9: Admin

**Files:** `web/app/admin/layout.tsx` (`requireAdmin`, else `notFound()`), `web/app/admin/page.tsx` (pending payments count, users, premium users), `web/app/admin/payments/page.tsx` (approve / reject with note), `web/app/admin/questions/page.tsx` + `[id]/page.tsx` (list, filter, add, edit, publish, premium flag), `web/app/admin/tests/page.tsx` (edit test details and events).

- [ ] Playwright smoke (`web/e2e/guards.spec.ts`): signed-out `/dashboard`, `/quizzes` start, `/checkout/monthly`, `/admin` → `/login?next=…`. Commit.

### Task 10: Docs and handover

**Files:** `web/README.md` (setup: create Supabase project, run migration and seed, set env, make yourself admin with one SQL line, Netlify settings with base dir `web`), update root `README.md` with a pointer.

- [ ] `npm run build`, `npm test`, `bash scripts/test-db.sh` all pass. Commit, push, open PR.
