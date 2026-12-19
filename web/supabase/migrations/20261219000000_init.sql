-- Test to Campus: tables, security rules and the functions the website calls.
-- Every business rule lives here: who is premium, the free daily limit,
-- grading quizzes, and turning an approved payment into a subscription.

-- ============================================================
-- 1. Tables
-- ============================================================

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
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
  body text not null,
  options text[] not null check (cardinality(options) = 4),
  correct smallint not null check (correct between 0 and 3),
  explanation text not null default '',
  is_premium boolean not null default false,
  published boolean not null default true,
  created_at timestamptz not null default now()
);
create index on public.questions(test_id, subject);

create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  test_id text not null references public.tests(id) on delete cascade,
  mode text not null check (mode in ('practice', 'mock')),
  question_ids uuid[] not null,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  score int,
  total int
);
create index on public.quiz_attempts(user_id, started_at desc);

create table public.attempt_answers (
  attempt_id uuid not null references public.quiz_attempts(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  chosen smallint check (chosen between 0 and 3),
  is_correct boolean not null,
  primary key (attempt_id, question_id)
);

create table public.plans (
  id text primary key,
  name text not null,
  description text not null default '',
  price_pkr int not null check (price_pkr > 0),
  days int not null check (days > 0),
  active boolean not null default true,
  sort int not null default 0
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_id text not null references public.plans(id),
  method text not null check (method in ('easypaisa', 'jazzcash', 'bank')),
  txn_ref text not null unique,
  amount_pkr int not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  note text not null default '',
  created_at timestamptz not null default now(),
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz
);
create index on public.payments(status, created_at);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_id text not null references public.plans(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  payment_id uuid unique references public.payments(id),
  created_at timestamptz not null default now()
);
create index on public.subscriptions(user_id, ends_at desc);

-- Settings the admin can change without code, such as the free daily limit
-- and the Easypaisa / JazzCash / bank account details shown at checkout.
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
  insert into public.profiles(id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''));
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

create function public.is_premium() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.subscriptions
    where user_id = auth.uid() and starts_at <= now() and ends_at > now()
  )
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
alter table public.plans enable row level security;
alter table public.payments enable row level security;
alter table public.subscriptions enable row level security;
alter table public.app_settings enable row level security;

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

-- Profiles: you read and edit your own (but not your role); admins read all.
create policy "read own profile" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "update own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
revoke all on public.profiles from anon;
revoke insert, update, delete on public.profiles from authenticated;
grant update (full_name, city, target_tests) on public.profiles to authenticated;

-- Your own attempts, answers, payments and subscriptions are read-only to you.
-- They are written only by the functions below.
create policy "read own attempts" on public.quiz_attempts for select using (user_id = auth.uid() or public.is_admin());
create policy "read own answers" on public.attempt_answers for select using (
  exists (select 1 from public.quiz_attempts a where a.id = attempt_id and (a.user_id = auth.uid() or public.is_admin())));
create policy "read own payments" on public.payments for select using (user_id = auth.uid() or public.is_admin());
create policy "read own subscriptions" on public.subscriptions for select using (user_id = auth.uid() or public.is_admin());
revoke all on public.quiz_attempts, public.attempt_answers, public.payments, public.subscriptions from anon;
revoke insert, update, delete on public.quiz_attempts, public.attempt_answers, public.payments, public.subscriptions from authenticated;

-- ============================================================
-- 5. Quizzes
-- ============================================================

-- Starts a quiz and returns its questions WITHOUT the answers.
-- Free users: free questions only, and at most free_daily_questions a day
-- (Pakistan time), counted across all their quizzes that day.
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
  ids uuid[];
  attempt uuid;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  if p_mode not in ('practice', 'mock') then raise exception 'bad_mode'; end if;
  premium := public.is_premium() or public.is_admin();
  if p_mode = 'mock' and not premium then raise exception 'premium_required'; end if;

  wanted := least(greatest(coalesce(p_count, 10), 1), 200);
  if not premium then
    -- Lock this user's profile so two quizzes started at once cannot both pass the check.
    perform 1 from public.profiles where id = uid for update;
    daily_limit := coalesce((select (value #>> '{}')::int from public.app_settings where key = 'free_daily_questions'), 20);
    select coalesce(sum(cardinality(question_ids)), 0) into used
      from public.quiz_attempts
      where user_id = uid
        and (started_at at time zone 'Asia/Karachi')::date = (now() at time zone 'Asia/Karachi')::date;
    remaining := daily_limit - used;
    if remaining <= 0 then raise exception 'daily_limit'; end if;
    wanted := least(wanted, remaining);
  end if;

  -- Questions the student has not seen come first, then the rest, in random order.
  select array_agg(q.id) into ids from (
    select q.id from public.questions q
    where q.test_id = p_test and q.published
      and (premium or not q.is_premium)
      and (p_subject is null or q.subject = p_subject)
    order by exists (
      select 1 from public.attempt_answers aa
      join public.quiz_attempts qa on qa.id = aa.attempt_id
      where qa.user_id = uid and aa.question_id = q.id
    ), random()
    limit wanted
  ) q;

  if ids is null then
    if not premium and exists (
      select 1 from public.questions q
      where q.test_id = p_test and q.published and q.is_premium
        and (p_subject is null or q.subject = p_subject)) then
      raise exception 'premium_required';
    end if;
    raise exception 'no_questions';
  end if;

  insert into public.quiz_attempts(user_id, test_id, mode, question_ids)
  values (uid, p_test, p_mode, ids)
  returning id into attempt;

  return jsonb_build_object(
    'attempt_id', attempt,
    'mode', p_mode,
    'remaining_today', case when premium then null else remaining - cardinality(ids) end,
    'questions', (
      select jsonb_agg(jsonb_build_object('id', q.id, 'subject', q.subject, 'body', q.body, 'options', to_jsonb(q.options))
                       order by array_position(ids, q.id))
      from public.questions q where q.id = any(ids)
    )
  );
end $$;

-- Returns one of your quizzes again (for reloading the quiz page), without answers.
create function public.get_attempt(p_attempt uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a public.quiz_attempts;
begin
  select * into a from public.quiz_attempts where id = p_attempt and user_id = auth.uid();
  if not found then raise exception 'not_found'; end if;
  return jsonb_build_object(
    'attempt_id', a.id, 'test_id', a.test_id, 'mode', a.mode, 'started_at', a.started_at,
    'submitted', a.submitted_at is not null,
    'questions', (
      select jsonb_agg(jsonb_build_object('id', q.id, 'subject', q.subject, 'body', q.body, 'options', to_jsonb(q.options))
                       order by array_position(a.question_ids, q.id))
      from public.questions q where q.id = any(a.question_ids)
    ));
end $$;

-- Grades a quiz once. p_answers: [{"question_id": "...", "chosen": 0..3 or null}].
-- Questions left out count as unanswered (wrong).
create function public.submit_attempt(p_attempt uuid, p_answers jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare a public.quiz_attempts;
begin
  select * into a from public.quiz_attempts where id = p_attempt and user_id = auth.uid() for update;
  if not found then raise exception 'not_found'; end if;
  if a.submitted_at is not null then raise exception 'already_submitted'; end if;

  insert into public.attempt_answers(attempt_id, question_id, chosen, is_correct)
  select a.id, q.id, ans.chosen, coalesce(ans.chosen = q.correct, false)
  from unnest(a.question_ids) as qid
  join public.questions q on q.id = qid
  left join lateral (
    select case when e->>'chosen' ~ '^[0-3]$' then (e->>'chosen')::smallint end as chosen
    from jsonb_array_elements(coalesce(p_answers, '[]'::jsonb)) e
    where e->>'question_id' = qid::text
    limit 1
  ) ans on true;

  update public.quiz_attempts set
    submitted_at = now(),
    total = cardinality(question_ids),
    score = (select count(*) from public.attempt_answers where attempt_id = a.id and is_correct)
  where id = a.id;

  return public.attempt_result(a.id);
end $$;

-- The marked result of one of your submitted quizzes, with answers and explanations.
create function public.attempt_result(p_attempt uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a public.quiz_attempts;
begin
  select * into a from public.quiz_attempts where id = p_attempt and user_id = auth.uid();
  if not found then raise exception 'not_found'; end if;
  if a.submitted_at is null then raise exception 'not_submitted'; end if;
  return jsonb_build_object(
    'attempt_id', a.id, 'test_id', a.test_id, 'mode', a.mode,
    'score', a.score, 'total', a.total, 'submitted_at', a.submitted_at,
    'results', (
      select jsonb_agg(jsonb_build_object(
        'question_id', q.id, 'subject', q.subject, 'body', q.body, 'options', to_jsonb(q.options),
        'chosen', aa.chosen, 'correct', q.correct, 'is_correct', aa.is_correct, 'explanation', q.explanation)
        order by array_position(a.question_ids, q.id))
      from public.attempt_answers aa join public.questions q on q.id = aa.question_id
      where aa.attempt_id = a.id
    ));
end $$;

-- Mistake notebook: questions whose latest answer from you was wrong.
create function public.my_mistakes(p_limit int default 50)
returns table(question_id uuid, test_id text, subject text, body text, options text[],
              chosen smallint, correct smallint, explanation text, answered_at timestamptz)
language sql stable security definer set search_path = public as $$
  select * from (
    select distinct on (q.id) q.id, q.test_id, q.subject, q.body, q.options,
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

-- ============================================================
-- 6. Payments (manual: Easypaisa, JazzCash, bank transfer)
-- ============================================================

-- The student reports a payment they made. The amount comes from the plan.
create function public.submit_payment(p_plan text, p_method text, p_txn text) returns uuid
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  plan public.plans;
  txn text := upper(btrim(coalesce(p_txn, '')));
  new_id uuid;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  select * into plan from public.plans where id = p_plan and active;
  if not found then raise exception 'bad_plan'; end if;
  if p_method not in ('easypaisa', 'jazzcash', 'bank') then raise exception 'bad_method'; end if;
  if length(txn) < 4 or length(txn) > 64 then raise exception 'bad_txn'; end if;
  if (select count(*) from public.payments where user_id = uid and status = 'pending') >= 3 then
    raise exception 'too_many_pending';
  end if;
  begin
    insert into public.payments(user_id, plan_id, method, txn_ref, amount_pkr)
    values (uid, plan.id, p_method, txn, plan.price_pkr)
    returning id into new_id;
  exception when unique_violation then
    raise exception 'duplicate_txn';
  end;
  return new_id;
end $$;

-- Admin approves or rejects a pending payment. Approval adds the plan's days,
-- starting now or, if the student still has time left, from when that ends.
create function public.review_payment(p_payment uuid, p_approve boolean, p_note text default null) returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  p public.payments;
  plan public.plans;
  start_at timestamptz;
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
    select greatest(now(), coalesce(max(ends_at), now())) into start_at
      from public.subscriptions where user_id = p.user_id;
    insert into public.subscriptions(user_id, plan_id, starts_at, ends_at, payment_id)
    values (p.user_id, plan.id, start_at, start_at + make_interval(days => plan.days), p.id);
  end if;
end $$;

-- ============================================================
-- 7. Who may call which function
-- ============================================================

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.is_admin(), public.is_premium(), public.question_of_the_day() to anon, authenticated;
grant execute on function
  public.start_quiz(text, text, int, text), public.get_attempt(uuid), public.submit_attempt(uuid, jsonb),
  public.attempt_result(uuid), public.my_mistakes(int), public.my_subject_stats(),
  public.submit_payment(text, text, text), public.review_payment(uuid, boolean, text)
  to authenticated;
