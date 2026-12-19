-- Test to Campus: tables, security rules and the functions the website calls.
-- Every business rule lives here: who has a pass for which test, the free daily
-- limit, grading quizzes and mocks, and turning an approved payment into a pass.

-- ============================================================
-- 1. Tables
-- ============================================================

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',   -- copied from the login, so admins can match payments
  city text not null default '',
  target_tests text[] not null default '{}',
  role text not null default 'student' check (role in ('student', 'admin')),
  created_at timestamptz not null default now()
);

create table public.tests (
  id text primary key,
  name text not null,
  fields text[] not null default '{}',
  organiser text not null default '',
  date_note text not null default '',
  pattern text not null default '',
  marking text not null default '',
  eligibility text not null default '',
  fee text not null default '',
  apply text not null default '',
  merit text not null default '',
  link text not null default '',
  source text not null default '',
  -- The real paper's shape, used to build mocks:
  -- {"duration_min": 210, "sections": [{"subject": "Biology", "count": 81}, ...]}
  mock_format jsonb,
  sort int not null default 0
);

create table public.test_events (
  id bigint generated always as identity primary key,
  test_id text not null references public.tests(id) on delete cascade,
  date date not null,
  type text not null check (type in ('Test', 'Deadline')),
  title text not null,
  official boolean not null default false,
  source text not null default ''
);
create index on public.test_events(date);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  test_id text not null references public.tests(id) on delete cascade,
  subject text not null,
  topic text not null default '',
  syllabus_version text not null default '',
  source_type text not null default 'original' check (source_type in ('original', 'past_recalled', 'official_sample')),
  difficulty smallint check (difficulty between 1 and 3),
  body text not null,
  options text[] not null check (cardinality(options) = 4),
  correct smallint not null check (correct between 0 and 3),
  explanation text not null default '',
  is_premium boolean not null default false,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.questions(test_id, subject);

create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  test_id text not null references public.tests(id) on delete cascade,
  mode text not null check (mode in ('practice', 'mock')),
  question_ids uuid[] not null,
  duration_sec int,                 -- time allowed (mocks only)
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  score int,
  total int
);
create index on public.quiz_attempts(user_id, started_at desc);
create index on public.quiz_attempts(test_id, mode) where submitted_at is not null;

create table public.attempt_answers (
  attempt_id uuid not null references public.quiz_attempts(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  chosen smallint check (chosen between 0 and 3),
  is_correct boolean not null,
  time_ms int,
  primary key (attempt_id, question_id)
);

-- "Report an error" on a question, and the admin's fix note.
create table public.question_reports (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'fixed', 'dismissed')),
  resolution_note text not null default '',
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- Messages from the About & Contact form.
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  name text not null,
  email text not null,
  message text not null,
  handled boolean not null default false,
  created_at timestamptz not null default now()
);

-- What students can buy. test_ids empty = every test.
-- per_test = the student picks one test at checkout (Single-Test Pass).
-- valid_until fixes the end date (Season Pass); otherwise the pass lasts `days`.
create table public.plans (
  id text primary key,
  name text not null,
  description text not null default '',
  price_pkr int not null check (price_pkr > 0),
  test_ids text[] not null default '{}',
  per_test boolean not null default false,
  excluded_test_ids text[] not null default '{}',
  days int check (days > 0),
  valid_until date,
  active boolean not null default true,
  featured boolean not null default false,
  sort int not null default 0,
  check (days is not null or valid_until is not null)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_id text not null references public.plans(id),
  test_id text references public.tests(id),          -- the chosen test for a per-test plan
  method text not null check (method in ('easypaisa', 'jazzcash', 'raast', 'bank')),
  txn_ref text not null unique,
  sender_account text not null default '',
  screenshot_path text,
  reference_code text not null,
  amount_pkr int not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'refunded')),
  note text not null default '',
  created_at timestamptz not null default now(),
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz
);
create index on public.payments(status, created_at);

-- Passes. The only thing that unlocks paid content. test_ids empty = every test.
create table public.entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_id text not null references public.plans(id),
  test_ids text[] not null default '{}',
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  payment_id uuid unique references public.payments(id),
  created_at timestamptz not null default now()
);
create index on public.entitlements(user_id, ends_at desc);

-- Settings the admin can change without code, such as the free daily limit
-- and the payment account details shown at checkout.
create table public.app_settings (
  key text primary key,
  value jsonb not null
);

-- ============================================================
-- 2. A profile for every new account
-- ============================================================

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''), coalesce(new.email, ''));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- 3. Who is who
-- ============================================================

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
$$;

-- Does the signed-in student have a live pass covering this test?
create function public.has_access(p_test text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.entitlements
    where user_id = auth.uid() and starts_at <= now() and ends_at > now()
      and (cardinality(test_ids) = 0 or p_test = any(test_ids))
  )
$$;

-- Does the signed-in student have any live pass at all?
create function public.is_premium() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.entitlements
    where user_id = auth.uid() and starts_at <= now() and ends_at > now()
  )
$$;

-- The student's live passes, for the dashboard and header.
create function public.my_passes()
returns table(plan_id text, plan_name text, test_ids text[], starts_at timestamptz, ends_at timestamptz)
language sql stable security definer set search_path = public as $$
  select e.plan_id, p.name, e.test_ids, e.starts_at, e.ends_at
  from public.entitlements e join public.plans p on p.id = e.plan_id
  where e.user_id = auth.uid() and e.ends_at > now()
  order by e.ends_at desc
$$;

-- The code a student writes in the payment message, so the admin can match it.
create function public.my_reference_code() returns text
language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null then null
              else 'TTC-' || upper(substr(md5(auth.uid()::text), 1, 5)) end
$$;

-- ============================================================
-- 4. Row-level security and table permissions
-- ============================================================

alter table public.profiles enable row level security;
alter table public.tests enable row level security;
alter table public.test_events enable row level security;
alter table public.questions enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.attempt_answers enable row level security;
alter table public.question_reports enable row level security;
alter table public.plans enable row level security;
alter table public.payments enable row level security;
alter table public.entitlements enable row level security;
alter table public.app_settings enable row level security;
alter table public.contact_messages enable row level security;
create policy "admin reads messages" on public.contact_messages for all using (public.is_admin()) with check (public.is_admin());
revoke all on public.contact_messages from anon;

-- Public content: everyone reads, only admins write.
create policy "read tests" on public.tests for select using (true);
create policy "admin writes tests" on public.tests for all using (public.is_admin()) with check (public.is_admin());
create policy "read events" on public.test_events for select using (true);
create policy "admin writes events" on public.test_events for all using (public.is_admin()) with check (public.is_admin());
create policy "read active plans" on public.plans for select using (active or public.is_admin());
create policy "admin writes plans" on public.plans for all using (public.is_admin()) with check (public.is_admin());
create policy "read settings" on public.app_settings for select using (true);
create policy "admin writes settings" on public.app_settings for all using (public.is_admin()) with check (public.is_admin());

-- Questions hold the answer keys: only admins touch the table.
-- Students get questions through start_quiz and answers through submit_attempt.
create policy "admin manages questions" on public.questions for all using (public.is_admin()) with check (public.is_admin());
revoke all on public.questions from anon;

-- Error reports: written through report_question; admins see and resolve them.
create policy "admin manages reports" on public.question_reports for all using (public.is_admin()) with check (public.is_admin());
revoke all on public.question_reports from anon;

-- Profiles: you read and edit your own (but not your role); admins read all.
create policy "read own profile" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "update own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
revoke all on public.profiles from anon;
revoke insert, update, delete on public.profiles from authenticated;
grant update (full_name, city, target_tests) on public.profiles to authenticated;

-- Your own attempts, answers, payments and passes are read-only to you.
-- They are written only by the functions below.
create policy "read own attempts" on public.quiz_attempts for select using (user_id = auth.uid() or public.is_admin());
create policy "read own answers" on public.attempt_answers for select using (
  exists (select 1 from public.quiz_attempts a where a.id = attempt_id and (a.user_id = auth.uid() or public.is_admin())));
create policy "read own payments" on public.payments for select using (user_id = auth.uid() or public.is_admin());
create policy "read own passes" on public.entitlements for select using (user_id = auth.uid() or public.is_admin());
revoke all on public.quiz_attempts, public.attempt_answers, public.payments, public.entitlements from anon;
revoke insert, update, delete on public.quiz_attempts, public.attempt_answers, public.payments, public.entitlements from authenticated;

-- ============================================================
-- 5. Quizzes and mocks
-- ============================================================

-- Questions of one attempt, WITHOUT answers, in the attempt's order.
create function public.attempt_questions(p_ids uuid[]) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'subject', q.subject, 'topic', q.topic,
                                               'body', q.body, 'options', to_jsonb(q.options))
                            order by array_position(p_ids, q.id)), '[]'::jsonb)
  from public.questions q where q.id = any(p_ids)
$$;

-- Picks up to p_count questions: ones this student has not answered come first, then random.
create function public.pick_questions(p_uid uuid, p_test text, p_subject text, p_count int, p_premium boolean, p_exclude uuid[])
returns uuid[]
language sql volatile security definer set search_path = public as $$
  select coalesce(array_agg(id), '{}') from (
    select q.id from public.questions q
    where q.test_id = p_test and q.published
      and (p_premium or not q.is_premium)
      and (p_subject is null or q.subject = p_subject)
      and not (q.id = any(p_exclude))
    order by exists (
      select 1 from public.attempt_answers aa
      join public.quiz_attempts qa on qa.id = aa.attempt_id
      where qa.user_id = p_uid and aa.question_id = q.id
    ), random()
    limit greatest(p_count, 0)
  ) picked
$$;

-- Starts a practice quiz or a timed mock and returns its questions WITHOUT the answers.
-- Practice without a pass: free questions only, at most free_daily_questions a day
-- (Pakistan time), counted across all practice quizzes that day.
-- Mock without a pass: one free mock per test, built from free questions.
-- A mock follows the test's mock_format (questions per subject and time); if the bank
-- has fewer questions, the time is scaled down to match.
create function public.start_quiz(p_test text, p_mode text, p_count int, p_subject text default null)
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  premium boolean;
  daily_limit int;
  used int;
  remaining int;
  wanted int;
  ids uuid[] := '{}';
  fmt jsonb;
  section jsonb;
  full_count int := 0;
  duration int;
  attempt uuid;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  if p_mode not in ('practice', 'mock') then raise exception 'bad_mode'; end if;
  if not exists (select 1 from public.tests where id = p_test) then raise exception 'no_questions'; end if;
  premium := public.has_access(p_test) or public.is_admin();

  -- Lock this student's profile so two quizzes started at once cannot both pass the checks.
  perform 1 from public.profiles where id = uid for update;

  if p_mode = 'mock' then
    if not premium and exists (
      select 1 from public.quiz_attempts where user_id = uid and test_id = p_test and mode = 'mock') then
      raise exception 'premium_required';
    end if;
    select mock_format into fmt from public.tests where id = p_test;
    if fmt is not null and jsonb_array_length(coalesce(fmt->'sections', '[]')) > 0 then
      for section in select * from jsonb_array_elements(fmt->'sections') loop
        full_count := full_count + (section->>'count')::int;
        ids := ids || public.pick_questions(uid, p_test, section->>'subject', (section->>'count')::int, premium, ids);
      end loop;
      duration := ceil((fmt->>'duration_min')::numeric * 60 * cardinality(ids) / greatest(full_count, 1));
    else
      ids := public.pick_questions(uid, p_test, null, 100, premium, ids);
      duration := cardinality(ids) * 60;   -- one minute a question when the format is unknown
    end if;
  else
    wanted := least(greatest(coalesce(p_count, 10), 1), 200);
    if not premium then
      daily_limit := coalesce((select (value #>> '{}')::int from public.app_settings where key = 'free_daily_questions'), 25);
      select coalesce(sum(cardinality(question_ids)), 0) into used
        from public.quiz_attempts
        where user_id = uid and mode = 'practice'
          and (started_at at time zone 'Asia/Karachi')::date = (now() at time zone 'Asia/Karachi')::date;
      remaining := daily_limit - used;
      if remaining <= 0 then raise exception 'daily_limit'; end if;
      wanted := least(wanted, remaining);
    end if;
    ids := public.pick_questions(uid, p_test, p_subject, wanted, premium, ids);
  end if;

  if cardinality(ids) = 0 then
    if not premium and exists (
      select 1 from public.questions q
      where q.test_id = p_test and q.published and q.is_premium
        and (p_subject is null or q.subject = p_subject)) then
      raise exception 'premium_required';
    end if;
    raise exception 'no_questions';
  end if;

  insert into public.quiz_attempts(user_id, test_id, mode, question_ids, duration_sec)
  values (uid, p_test, p_mode, ids, duration)
  returning id into attempt;

  return jsonb_build_object(
    'attempt_id', attempt,
    'test_id', p_test,
    'mode', p_mode,
    'duration_sec', duration,
    'remaining_today', case when premium or p_mode = 'mock' then null else remaining - cardinality(ids) end,
    'questions', public.attempt_questions(ids)
  );
end $$;

-- One of your quizzes again (for reloading the quiz page), without answers.
create function public.get_attempt(p_attempt uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a public.quiz_attempts;
begin
  select * into a from public.quiz_attempts where id = p_attempt and user_id = auth.uid();
  if not found then raise exception 'not_found'; end if;
  return jsonb_build_object(
    'attempt_id', a.id, 'test_id', a.test_id, 'mode', a.mode, 'started_at', a.started_at,
    'duration_sec', a.duration_sec, 'submitted', a.submitted_at is not null,
    'questions', public.attempt_questions(a.question_ids),
    -- Practice answers already checked, so a reloaded page shows them again.
    'checked', case when a.mode = 'practice' then (
      select coalesce(jsonb_object_agg(q.id, jsonb_build_object('chosen', aa.chosen, 'correct', q.correct,
                                       'is_correct', aa.is_correct, 'explanation', q.explanation)), '{}'::jsonb)
      from public.attempt_answers aa join public.questions q on q.id = aa.question_id
      where aa.attempt_id = a.id) else '{}'::jsonb end);
end $$;

-- Grades a quiz once. p_answers: [{"question_id": "...", "chosen": 0..3 or null, "time_ms": 1234}].
-- Questions left out count as unanswered (wrong).
create function public.submit_attempt(p_attempt uuid, p_answers jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare a public.quiz_attempts;
begin
  select * into a from public.quiz_attempts where id = p_attempt and user_id = auth.uid() for update;
  if not found then raise exception 'not_found'; end if;
  if a.submitted_at is not null then raise exception 'already_submitted'; end if;

  -- Practice answers already checked one by one (answer_practice) are kept as they are.
  insert into public.attempt_answers(attempt_id, question_id, chosen, is_correct, time_ms)
  select a.id, q.id, ans.chosen, coalesce(ans.chosen = q.correct, false), ans.time_ms
  from unnest(a.question_ids) as qid
  join public.questions q on q.id = qid
  left join lateral (
    select case when e->>'chosen' ~ '^[0-3]$' then (e->>'chosen')::smallint end as chosen,
           case when e->>'time_ms' ~ '^[0-9]{1,9}$' then (e->>'time_ms')::int end as time_ms
    from jsonb_array_elements(case when jsonb_typeof(p_answers) = 'array' then p_answers else '[]'::jsonb end) e
    where e->>'question_id' = qid::text
    limit 1
  ) ans on true
  on conflict (attempt_id, question_id) do nothing;

  update public.quiz_attempts set
    submitted_at = now(),
    total = cardinality(question_ids),
    score = (select count(*) from public.attempt_answers where attempt_id = a.id and is_correct)
  where id = a.id;

  return public.attempt_result(a.id);
end $$;

-- Practice mode: check one answer straight away and get the explanation.
-- The first answer to a question counts; asking again returns the same result.
create function public.answer_practice(p_attempt uuid, p_question uuid, p_chosen int, p_time_ms int default null) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  a public.quiz_attempts;
  q public.questions;
  saved public.attempt_answers;
begin
  select * into a from public.quiz_attempts where id = p_attempt and user_id = auth.uid() for update;
  if not found then raise exception 'not_found'; end if;
  if a.mode <> 'practice' then raise exception 'bad_mode'; end if;
  if a.submitted_at is not null then raise exception 'already_submitted'; end if;
  if not (p_question = any(a.question_ids)) then raise exception 'not_found'; end if;
  if p_chosen is null or p_chosen not between 0 and 3 then raise exception 'bad_answer'; end if;
  select * into q from public.questions where id = p_question;
  insert into public.attempt_answers(attempt_id, question_id, chosen, is_correct, time_ms)
  values (a.id, q.id, p_chosen, p_chosen = q.correct, case when p_time_ms between 0 and 86400000 then p_time_ms end)
  on conflict (attempt_id, question_id) do nothing;
  select * into saved from public.attempt_answers where attempt_id = a.id and question_id = q.id;
  return jsonb_build_object('question_id', q.id, 'chosen', saved.chosen, 'correct', q.correct,
                            'is_correct', saved.is_correct, 'explanation', q.explanation);
end $$;

-- The marked result of one of your submitted quizzes, with answers and explanations.
-- Mocks also get a percentile and a rank among everyone's mocks for the same test
-- (each student counted once, by their best mock).
create function public.attempt_result(p_attempt uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  a public.quiz_attempts;
  mine numeric;
  others int;
  below int;
  better int;
begin
  select * into a from public.quiz_attempts where id = p_attempt and user_id = auth.uid();
  if not found then raise exception 'not_found'; end if;
  if a.submitted_at is null then raise exception 'not_submitted'; end if;

  if a.mode = 'mock' then
    mine := a.score::numeric / greatest(a.total, 1);
    with best as (
      select user_id, max(score::numeric / greatest(total, 1)) as pct
      from public.quiz_attempts
      where test_id = a.test_id and mode = 'mock' and submitted_at is not null and user_id <> a.user_id
      group by user_id
    )
    select count(*), count(*) filter (where pct < mine), count(*) filter (where pct > mine)
      into others, below, better from best;
  end if;

  return jsonb_build_object(
    'attempt_id', a.id, 'test_id', a.test_id, 'mode', a.mode,
    'score', a.score, 'total', a.total, 'submitted_at', a.submitted_at,
    'rank', case when a.mode = 'mock' then better + 1 end,
    'ranked_students', case when a.mode = 'mock' then others + 1 end,
    'percentile', case when a.mode = 'mock' and others > 0 then round(100.0 * below / others) end,
    'results', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'question_id', q.id, 'subject', q.subject, 'topic', q.topic, 'body', q.body, 'options', to_jsonb(q.options),
        'chosen', aa.chosen, 'correct', q.correct, 'is_correct', aa.is_correct, 'explanation', q.explanation,
        'time_ms', aa.time_ms)
        order by array_position(a.question_ids, q.id)), '[]'::jsonb)
      from public.attempt_answers aa join public.questions q on q.id = aa.question_id
      where aa.attempt_id = a.id
    ));
end $$;

-- Mistake notebook: questions whose latest answer from you was wrong.
create function public.my_mistakes(p_limit int default 50)
returns table(question_id uuid, test_id text, subject text, topic text, body text, options text[],
              chosen smallint, correct smallint, explanation text, answered_at timestamptz)
language sql stable security definer set search_path = public as $$
  select * from (
    select distinct on (q.id) q.id, q.test_id, q.subject, q.topic, q.body, q.options,
           aa.chosen, q.correct, q.explanation, qa.submitted_at
    from public.attempt_answers aa
    join public.quiz_attempts qa on qa.id = aa.attempt_id
    join public.questions q on q.id = aa.question_id
    where qa.user_id = auth.uid() and qa.submitted_at is not null
    order by q.id, qa.submitted_at desc
  ) latest_answer
  where latest_answer.chosen is distinct from latest_answer.correct
  order by latest_answer.submitted_at desc
  limit least(greatest(p_limit, 1), 500)
$$;

-- Accuracy per test and subject, for the dashboard.
create function public.my_subject_stats()
returns table(test_id text, subject text, answered int, correct int)
language sql stable security definer set search_path = public as $$
  select q.test_id, q.subject, count(*)::int, count(*) filter (where aa.is_correct)::int
  from public.attempt_answers aa
  join public.quiz_attempts qa on qa.id = aa.attempt_id
  join public.questions q on q.id = aa.question_id
  where qa.user_id = auth.uid()
  group by q.test_id, q.subject
  order by q.test_id, q.subject
$$;

-- Days in a row (Pakistan time) with at least one submitted quiz, ending today or yesterday.
create function public.my_streak() returns int
language sql stable security definer set search_path = public as $$
  with days as (
    select distinct (submitted_at at time zone 'Asia/Karachi')::date as d
    from public.quiz_attempts where user_id = auth.uid() and submitted_at is not null
  ), today as (select (now() at time zone 'Asia/Karachi')::date as t),
  numbered as (
    select d, (select t from today) - d as back, row_number() over (order by d desc) - 1 as n from days
  )
  select coalesce(count(*), 0)::int from numbered
  where back - n = (select min(back) from numbered)
    and (select min(back) from numbered) <= 1
$$;

-- One free question a day for the home page (answer included: it is free and public).
create function public.question_of_the_day() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', q.id, 'test_id', q.test_id, 'subject', q.subject, 'body', q.body,
                            'options', to_jsonb(q.options), 'correct', q.correct, 'explanation', q.explanation)
  from public.questions q
  where q.published and not q.is_premium
  order by q.id
  offset (select ((now() at time zone 'Asia/Karachi')::date - date '2026-01-01')
                 % greatest(count(*), 1)
          from public.questions where published and not is_premium)
  limit 1
$$;

-- How many practice questions the signed-in student has used today (Pakistan time).
create function public.my_daily_usage() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'limit', coalesce((select (value #>> '{}')::int from public.app_settings where key = 'free_daily_questions'), 25),
    'used', coalesce((select sum(cardinality(question_ids)) from public.quiz_attempts
                      where user_id = auth.uid() and mode = 'practice'
                        and (started_at at time zone 'Asia/Karachi')::date = (now() at time zone 'Asia/Karachi')::date), 0),
    'free_mocks_used', coalesce((select jsonb_agg(distinct test_id) from public.quiz_attempts
                                 where user_id = auth.uid() and mode = 'mock'), '[]'::jsonb))
$$;

-- Published questions per test and subject (free and with a pass), for the quiz page.
create function public.question_counts()
returns table(test_id text, subject text, free int, total int)
language sql stable security definer set search_path = public as $$
  select test_id, subject, count(*) filter (where not is_premium)::int, count(*)::int
  from public.questions where published group by test_id, subject order by test_id, subject
$$;

-- Numbers for the home page.
create function public.site_stats() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'tests', (select count(*) from public.tests),
    'questions', (select count(*) from public.questions where published),
    'upcoming', (select count(*) from public.test_events where date >= (now() at time zone 'Asia/Karachi')::date))
$$;

-- A student reports a mistake in a question (only one they have been shown).
create function public.report_question(p_question uuid, p_reason text) returns void
language plpgsql volatile security definer set search_path = public as $$
declare reason text := btrim(coalesce(p_reason, ''));
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if length(reason) < 5 or length(reason) > 1000 then raise exception 'bad_reason'; end if;
  if not exists (select 1 from public.quiz_attempts where user_id = auth.uid() and p_question = any(question_ids))
     and not exists (select 1 from public.questions where id = p_question and published and not is_premium) then
    raise exception 'not_found';
  end if;
  if (select count(*) from public.question_reports where user_id = auth.uid() and created_at > now() - interval '1 day') >= 20 then
    raise exception 'too_many_reports';
  end if;
  insert into public.question_reports(question_id, user_id, reason) values (p_question, auth.uid(), reason);
end $$;

-- Contact form. Anyone may send; at most 5 messages an hour from one email address.
create function public.send_contact_message(p_name text, p_email text, p_message text) returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  n text := btrim(coalesce(p_name, ''));
  e text := lower(btrim(coalesce(p_email, '')));
  m text := btrim(coalesce(p_message, ''));
begin
  if length(n) < 2 or length(n) > 100 then raise exception 'bad_name'; end if;
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(e) > 200 then raise exception 'bad_email'; end if;
  if length(m) < 10 or length(m) > 3000 then raise exception 'bad_message'; end if;
  if (select count(*) from public.contact_messages where email = e and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'too_many_messages';
  end if;
  insert into public.contact_messages(user_id, name, email, message) values (auth.uid(), n, e, m);
end $$;

-- ============================================================
-- 6. Payments (manual: Easypaisa, JazzCash, Raast, bank transfer)
-- ============================================================

-- The student reports a payment they made. The amount comes from the plan.
create function public.submit_payment(p_plan text, p_method text, p_txn text, p_sender text,
                                      p_test text default null, p_screenshot text default null) returns uuid
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  plan public.plans;
  txn text := upper(regexp_replace(coalesce(p_txn, ''), '\s', '', 'g'));
  new_id uuid;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  select * into plan from public.plans where id = p_plan and active;
  if not found then raise exception 'bad_plan'; end if;
  if plan.per_test and (p_test is null or p_test = any(plan.excluded_test_ids)
                        or not exists (select 1 from public.tests where id = p_test)) then
    raise exception 'bad_test';
  end if;
  if p_method not in ('easypaisa', 'jazzcash', 'raast', 'bank') then raise exception 'bad_method'; end if;
  if length(txn) < 4 or length(txn) > 64 then raise exception 'bad_txn'; end if;
  if length(btrim(coalesce(p_sender, ''))) < 4 then raise exception 'bad_sender'; end if;
  if p_screenshot is not null and p_screenshot not like uid::text || '/%' then raise exception 'bad_screenshot'; end if;
  if (select count(*) from public.payments where user_id = uid and status = 'pending') >= 3 then
    raise exception 'too_many_pending';
  end if;
  begin
    insert into public.payments(user_id, plan_id, test_id, method, txn_ref, sender_account, screenshot_path, reference_code, amount_pkr)
    values (uid, plan.id, case when plan.per_test then p_test end, p_method, txn, btrim(p_sender), p_screenshot,
            public.my_reference_code(), plan.price_pkr)
    returning id into new_id;
  exception when unique_violation then
    raise exception 'duplicate_txn';
  end;
  return new_id;
end $$;

-- Admin approves or rejects a pending payment. Approval creates the pass: it starts now,
-- or when the student's current pass for the same tests ends, and lasts the plan's days
-- (or until the plan's fixed end date).
create function public.review_payment(p_payment uuid, p_approve boolean, p_note text default null) returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  p public.payments;
  plan public.plans;
  scope text[];
  start_at timestamptz;
  end_at timestamptz;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select * into p from public.payments where id = p_payment for update;
  if not found then raise exception 'not_found'; end if;
  if p.status <> 'pending' then raise exception 'not_pending'; end if;

  update public.payments set
    status = case when p_approve then 'approved' else 'rejected' end,
    note = coalesce(p_note, ''),
    reviewed_by = auth.uid(),
    reviewed_at = now()
  where id = p.id;

  if p_approve then
    select * into plan from public.plans where id = p.plan_id;
    scope := case when plan.per_test then array[p.test_id] else plan.test_ids end;
    select greatest(now(), coalesce(max(ends_at), now())) into start_at
      from public.entitlements where user_id = p.user_id and test_ids = scope;
    end_at := case when plan.valid_until is not null
                   then greatest((plan.valid_until + 1)::timestamp at time zone 'Asia/Karachi', start_at)
                   else start_at + make_interval(days => plan.days) end;
    insert into public.entitlements(user_id, plan_id, test_ids, starts_at, ends_at, payment_id)
    values (p.user_id, plan.id, scope, start_at, end_at, p.id);
  end if;
end $$;

-- Admin refunds an approved payment: the pass it created ends now.
create function public.refund_payment(p_payment uuid, p_note text default null) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update public.payments set status = 'refunded', note = coalesce(p_note, note), reviewed_by = auth.uid(), reviewed_at = now()
  where id = p_payment and status = 'approved';
  if not found then raise exception 'not_approved'; end if;
  update public.entitlements set ends_at = least(ends_at, now()) where payment_id = p_payment;
end $$;

-- ============================================================
-- 7. Who may call which function
-- ============================================================

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.is_admin(), public.is_premium(), public.has_access(text),
  public.question_of_the_day(), public.site_stats(), public.my_reference_code(),
  public.send_contact_message(text, text, text), public.question_counts() to anon, authenticated;
grant execute on function
  public.my_passes(), public.my_daily_usage(), public.answer_practice(uuid, uuid, int, int),
  public.start_quiz(text, text, int, text), public.get_attempt(uuid),
  public.submit_attempt(uuid, jsonb), public.attempt_result(uuid), public.my_mistakes(int),
  public.my_subject_stats(), public.my_streak(), public.report_question(uuid, text),
  public.submit_payment(text, text, text, text, text, text),
  public.review_payment(uuid, boolean, text), public.refund_payment(uuid, text)
  to authenticated;

-- ============================================================
-- 8. Private storage for payment screenshots (Supabase only)
-- ============================================================

do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('payment-proofs', 'payment-proofs', false, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
    on conflict (id) do nothing;
    execute $p$create policy "students upload own proofs" on storage.objects for insert to authenticated
      with check (bucket_id = 'payment-proofs' and (storage.foldername(name))[1] = auth.uid()::text)$p$;
    execute $p$create policy "students and admins read proofs" on storage.objects for select to authenticated
      using (bucket_id = 'payment-proofs' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()))$p$;
  end if;
end $$;
