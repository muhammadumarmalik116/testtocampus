# Test to Campus: the web app

This folder is the paid version of Test to Campus. It is a Next.js app with Supabase handling login, the database and file storage. The old static site at the repo root keeps working on GitHub Pages until this one goes live.

## What it does

- **Public pages:** entry tests, test dates (with calendar files), prep material, merit calculator, pricing, about/contact, terms, privacy.
- **Accounts:** sign in with Google or an email link (no passwords). Each student has a profile with their target tests.
- **Quizzes:** practice mode shows the answer and explanation after each question. Timed mocks follow each test's real format and show a rank against other students.
- **Free vs paid:** free users get 25 practice questions a day, one free mock per test and their latest 10 mistakes. A pass unlocks everything for its tests until it expires.
- **Payments (manual for now):** the student sends money by Easypaisa, JazzCash, Raast or bank transfer, then enters the transaction ID (and optionally a screenshot). An admin checks it and approves it, which turns the pass on.
- **Admin (`/admin`):** approve, reject or refund payments, add or edit questions, fix reported mistakes, update test dates, set prices, payment accounts and the free daily limit, and read contact messages.

All business rules (limits, grading, who can see what) live in the database as row-level security and `security definer` functions in `supabase/migrations/`. Answer keys never reach the browser before a question is answered.

## Run it on your computer

You need Node 20+ and Docker.

```bash
cd web
npm install
npx supabase start          # local Supabase in Docker; prints the URL and keys
cp .env.example .env.local  # paste the local API URL and anon key
npx supabase db reset       # runs the migration and supabase/seed.sql
npm run dev                 # http://localhost:3000
```

Sign-in emails from the local stack show up in Mailpit at http://127.0.0.1:54324.

To make yourself an admin, sign in once, then run this in the SQL editor (Studio is at http://127.0.0.1:54323):

```sql
update profiles set role = 'admin' where email = 'you@example.com';
```

## Tests

```bash
npm test          # unit tests (Vitest)
npm run test:db   # database rules: about 60 checks against a throwaway Postgres
npm run build && npm run e2e   # browser tests (Playwright) against the local Supabase
```

The e2e tests sign in through Mailpit and use `SUPABASE_SERVICE_ROLE_KEY` from `.env.local` to make a test admin, so they need the local stack running.

## Study tools
- **Smart revision** (`/revise`): a wrong answer comes back after 1, 3, 7 and 14 days, then counts as mastered. The `track_review` trigger keeps the schedule.
- **Daily Challenge** (`/daily`): up to 10 free questions per test, the same for everyone, new at midnight Pakistan time, with a leaderboard.
- **Verified news** (`/news`): posted from `/admin/news` as Verified, Update or Rumour check, with a source link.
- **Installable app**: `app/manifest.ts` and `public/sw.js`. Pages load from the network first. Public pages you opened before can be read offline; quizzes, accounts and payments are never saved.

- **Weekend National Mock** (`/mock`): one free, timed 40-question paper per test each week, the same for everyone, open Friday to Sunday (`weekly_mock` in `app_settings`: `first_day` 1 to 7 from Monday, and `days`). Ranks show at once; answers open when the mock closes.
- **Study plan** (`/plan`): counts down to the student's test and picks topics by their weight in the paper and the student's own accuracy. Worked out in `lib/plan.ts`.
- **Topics** (`/topics`): practise one topic, with accuracy for each.
- **Sample MCQs** (`/mcqs`): public pages with free questions and answers, for students arriving from a web search.

## Speed and safety

- **Public pages are cached** for everyone and rebuilt every 5 minutes, or at once after an admin saves (`revalidate` in the page, `lib/supabase/public.ts` for the data). They must never read cookies. Personal parts, such as the menu, come from `/api/me` in the browser (`components/Session.tsx`).
- **Security headers** are in `next.config.ts`. A new outside service (analytics, images, payments) has to be added to the content security policy there, or the browser blocks it.
- **Netlify adds a comment and a badge script** to every page. `lib/page-setup.ts` stops that from making React rebuild the page and lose the theme or the signed-in menu.
- **Signed-out visitors** are sent to sign in by `middleware.ts`; the pages and the database check again.

## Keeping questions right

- **Teacher review** (`/review`): add a teacher in Admin, Teachers. They confirm each question or hide a wrong one, which files an error report. Confirmed questions show "Checked by a teacher". Changing a question removes the badge until it is checked again.
- **Corrections** (`/corrections`): when you mark a report fixed, you can show your note there in public.
- **Import** (`/admin/import`): add many questions from a CSV file. The page has a template.

## Selling

- **Discount codes** (`/admin/codes`): percent off, with an optional limit and end date. Share `/pricing?code=CODE`. The page shows sales per code.
- Checkout stays closed until at least one real payment account is saved in `/admin/settings`.

## Questions and seed data

`supabase/seed.sql` is generated from the old site's `js/data.js` and `js/questions.js`:

```bash
npm run seed
```

After launch, add questions through `/admin/questions` instead of editing the seed.

## Going live (checklist)

1. **Supabase:** create a new project. The free plan pauses after a week without visits, so move to Pro ($25/month) before real students pay.
2. Run `supabase/migrations/*.sql` and then `supabase/seed.sql` in the project's SQL editor, or use `npx supabase link` and `npx supabase db push`.
3. **Auth settings:** set the Site URL to the live address, and add `https://YOUR-DOMAIN/auth/callback` to the redirect URLs. Turn on the Google provider with a Google Cloud OAuth client. For email links, set up custom SMTP (for example Resend), because Supabase's built-in email is rate limited.
4. **Netlify:** import the GitHub repo, with base directory `web` (already in `netlify.toml`). Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_SITE_URL`.
5. Sign in, make yourself admin, and go to `/admin/settings` to enter the real Easypaisa, JazzCash, Raast and bank details (they say "SET IN ADMIN" until then) and check the prices.
6. Load the extra question bank (the 178-question set and `set2`, 582 questions in all, plus `make_public_questions_free.sql`). This repository is public, so paid question banks are kept outside git, in the project's shared files, and run once in the SQL editor.
