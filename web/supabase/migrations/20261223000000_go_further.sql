-- Go further: teacher review of questions, the weekend national mock, topic practice and
-- analytics, a study plan, discount codes, a public corrections log and sample questions.

-- ============================================================
-- 1. Reviewers: teachers who check questions but see nothing else in Admin
-- ============================================================
alter table public.profiles drop constraint profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('student', 'reviewer', 'admin'));

create function public.is_reviewer() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'reviewer'))
$$;

-- Admin makes someone a reviewer (or an ordinary student again) by the email they signed in with.
create function public.set_reviewer(p_email text, p_on boolean) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update public.profiles set role = case when p_on then 'reviewer' else 'student' end
    where lower(email) = lower(btrim(p_email)) and role <> 'admin';
  if not found then raise exception 'no_account'; end if;
end $$;

alter table public.questions add column reviewed_by uuid references public.profiles(id) on delete set null;
alter table public.questions add column reviewed_at timestamptz;
create index on public.questions(body);

-- The same question can serve several tests. Its copies share wording, options and answer, so
-- a correction to one copy (or hiding it) is made to all, and any change of content needs a new review.
create function public.question_changed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.body, new.options, new.correct, new.explanation) is distinct from (old.body, old.options, old.correct, old.explanation) then
    new.reviewed_by := null;
    new.reviewed_at := null;
  end if;
  return new;
end $$;
create trigger questions_changed before update on public.questions
  for each row execute function public.question_changed();

create function public.sync_question_copies() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if pg_trigger_depth() = 1
     and (new.body, new.options, new.correct, new.explanation, new.published)
         is distinct from (old.body, old.options, old.correct, old.explanation, old.published) then
    update public.questions set body = new.body, options = new.options, correct = new.correct,
      explanation = new.explanation, published = new.published, updated_at = now()
    where id <> new.id and body = old.body and options = old.options;
  end if;
  return null;
end $$;
create trigger questions_sync after update on public.questions
  for each row execute function public.sync_question_copies();

-- The next question nobody has checked yet, with its answer, for the review page.
create function public.review_next(p_test text default null, p_subject text default null, p_skip uuid[] default '{}') returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare q public.questions;
begin
  if not public.is_reviewer() then raise exception 'forbidden'; end if;
  select * into q from public.questions
    where published and reviewed_at is null and not (id = any(coalesce(p_skip, '{}')))
      and (p_test is null or test_id = p_test) and (p_subject is null or subject = p_subject)
    order by is_premium desc, subject, topic, id limit 1;
  return jsonb_build_object(
    'left', (select count(distinct (body, options)) from public.questions
             where published and reviewed_at is null
               and (p_test is null or test_id = p_test) and (p_subject is null or subject = p_subject)),
    'done', (select count(distinct (body, options)) from public.questions
             where published and reviewed_at is not null
               and (p_test is null or test_id = p_test) and (p_subject is null or subject = p_subject)),
    'question', case when q.id is null then null else jsonb_build_object(
      'id', q.id, 'subject', q.subject, 'topic', q.topic, 'body', q.body, 'options', to_jsonb(q.options),
      'correct', q.correct, 'explanation', q.explanation,
      'tests', (select jsonb_agg(distinct c.test_id) from public.questions c where c.body = q.body and c.options = q.options)) end);
end $$;

-- Reviewer's verdict. Right: every copy is marked as checked. Wrong: every copy is hidden from
-- students at once and the admin gets an error report with the reviewer's note.
create function public.review_verdict(p_question uuid, p_ok boolean, p_note text default '') returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  q public.questions;
  note text := btrim(coalesce(p_note, ''));
begin
  if not public.is_reviewer() then raise exception 'forbidden'; end if;
  select * into q from public.questions where id = p_question;
  if not found then raise exception 'not_found'; end if;
  if p_ok then
    update public.questions set reviewed_by = auth.uid(), reviewed_at = now()
      where body = q.body and options = q.options;
  else
    if length(note) < 5 or length(note) > 1000 then raise exception 'bad_reason'; end if;
    update public.questions set published = false where body = q.body and options = q.options;
    insert into public.question_reports(question_id, user_id, reason) values (q.id, auth.uid(), 'Teacher review: ' || note);
  end if;
end $$;

-- ============================================================
-- 2. Public corrections log
-- ============================================================
alter table public.question_reports add column is_public boolean not null default false;
create function public.public_corrections()
returns table(test_id text, subject text, topic text, note text, fixed_at timestamptz)
language sql stable security definer set search_path = public as $$
  select q.test_id, q.subject, q.topic, r.resolution_note, r.resolved_at
  from public.question_reports r join public.questions q on q.id = r.question_id
  where r.status = 'fixed' and r.is_public and btrim(r.resolution_note) <> ''
  order by r.resolved_at desc limit 100
$$;

-- ============================================================
-- 3. The weekend national mock
-- ============================================================
-- One 40-question paper per test each week, the same for everyone and free. It is open on the
-- days in the weekly_mock setting (Friday to Sunday unless changed). Answers stay hidden until
-- it closes, so early finishers cannot pass them on.
alter table public.quiz_attempts drop constraint quiz_attempts_mode_check;
alter table public.quiz_attempts add constraint quiz_attempts_mode_check
  check (mode in ('practice', 'mock', 'review', 'daily', 'weekly'));
create unique index quiz_attempts_one_weekly on public.quiz_attempts(user_id, test_id, challenge_date) where mode = 'weekly';

insert into public.app_settings(key, value) values ('weekly_mock', '{"first_day":5,"days":3}') on conflict (key) do nothing;

-- The paper is fixed the first time anyone opens it, so later edits to the bank cannot change it.
create table public.weekly_papers (
  test_id text not null references public.tests(id) on delete cascade,
  opens_on date not null,
  question_ids uuid[] not null,
  duration_sec int not null,
  primary key (test_id, opens_on)
);
alter table public.weekly_papers enable row level security;
revoke all on public.weekly_papers from anon, authenticated;

-- The latest window that has started: its first day, its last day and whether it is open now.
create function public.weekly_window() returns table(opens_on date, closes_on date, is_open boolean, next_opens_on date)
language sql stable security definer set search_path = public as $$
  with s as (
    select least(greatest(coalesce((value->>'first_day')::int, 5), 1), 7) as first_day,
           least(greatest(coalesce((value->>'days')::int, 3), 1), 7) as days
    from (select (select value from public.app_settings where key = 'weekly_mock') as value) v
  ), w as (
    select public.pk_today() - ((extract(isodow from public.pk_today())::int - first_day + 7) % 7) as start, days from s
  )
  select start, start + days - 1, public.pk_today() <= start + days - 1, start + 7 from w
$$;

create function public.weekly_locked(p_mode text, p_date date) returns boolean
language sql stable security definer set search_path = public as $$
  select p_mode = 'weekly' and exists (select 1 from public.weekly_window() w where w.opens_on = p_date and w.is_open)
$$;

-- Tests with enough questions in every section of the real paper for a 40-question mock.
create function public.weekly_tests() returns table(test_id text, players int)
language sql stable security definer set search_path = public as $$
  select t.id, (select count(*)::int from public.quiz_attempts a, public.weekly_window() w
                where a.test_id = t.id and a.mode = 'weekly' and a.challenge_date = w.opens_on and a.submitted_at is not null)
  from public.tests t
  where jsonb_array_length(coalesce(t.mock_format->'sections', '[]')) > 0
    and not exists (
      select 1 from jsonb_array_elements(t.mock_format->'sections') s
      where (select count(*) from public.questions q where q.test_id = t.id and q.published and q.subject = s->>'subject')
            < ceil(40.0 * (s->>'count')::int / (select sum((x->>'count')::int) from jsonb_array_elements(t.mock_format->'sections') x)))
  order by t.sort
$$;

create function public.start_weekly(p_test text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  w record;
  existing public.quiz_attempts;
  paper public.weekly_papers;
  fmt jsonb;
  full_count int;
  section jsonb;
  ids uuid[] := '{}';
  want int;
  attempt uuid;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  select * into w from public.weekly_window();
  select * into existing from public.quiz_attempts
    where user_id = uid and test_id = p_test and mode = 'weekly' and challenge_date = w.opens_on;
  if found then return jsonb_build_object('attempt_id', existing.id, 'submitted', existing.submitted_at is not null); end if;
  if not w.is_open then raise exception 'weekly_closed'; end if;
  if not exists (select 1 from public.weekly_tests() t where t.test_id = p_test) then raise exception 'no_questions'; end if;

  select * into paper from public.weekly_papers where test_id = p_test and opens_on = w.opens_on;
  if not found then
    select mock_format into fmt from public.tests where id = p_test;
    select sum((x->>'count')::int) into full_count from jsonb_array_elements(fmt->'sections') x;
    for section in select * from jsonb_array_elements(fmt->'sections') loop
      want := greatest(round(40.0 * (section->>'count')::int / full_count)::int, 1);
      ids := ids || (select coalesce(array_agg(id), '{}') from (
        select q.id from public.questions q
        where q.test_id = p_test and q.published and q.subject = section->>'subject'
        order by md5(q.id::text || w.opens_on::text) limit want) s);
    end loop;
    insert into public.weekly_papers(test_id, opens_on, question_ids, duration_sec)
    values (p_test, w.opens_on, ids, ceil((fmt->>'duration_min')::numeric * 60 * cardinality(ids) / full_count))
    on conflict do nothing;
    select * into paper from public.weekly_papers where test_id = p_test and opens_on = w.opens_on;
  end if;

  insert into public.quiz_attempts(user_id, test_id, mode, question_ids, duration_sec, challenge_date)
  values (uid, p_test, 'weekly', paper.question_ids, paper.duration_sec, w.opens_on)
  on conflict do nothing returning id into attempt;
  if attempt is null then
    select id into attempt from public.quiz_attempts
      where user_id = uid and test_id = p_test and mode = 'weekly' and challenge_date = w.opens_on;
  end if;
  return jsonb_build_object('attempt_id', attempt, 'submitted', false);
end $$;

-- Ranked by score, then time. Papers handed in more than two minutes late are not ranked.
create function public.weekly_leaderboard(p_test text)
returns table(place int, name text, city text, score int, total int, seconds int, is_me boolean, players int)
language sql stable security definer set search_path = public as $$
  with done as (
    select a.user_id, a.score, a.total, greatest(extract(epoch from a.submitted_at - a.started_at), 0)::int as secs
    from public.quiz_attempts a, public.weekly_window() w
    where a.test_id = p_test and a.mode = 'weekly' and a.challenge_date = w.opens_on and a.submitted_at is not null
      and a.submitted_at <= a.started_at + make_interval(secs => a.duration_sec + 120)
  ), ranked as (
    select d.*, rank() over (order by d.score desc, d.secs) as place, count(*) over () as players from done d
  )
  select r.place::int,
         coalesce(nullif(initcap(split_part(btrim(p.full_name), ' ', 1)), ''), 'Student')
           || coalesce(' ' || nullif(upper(left(split_part(btrim(p.full_name), ' ', 2), 1)), '') || '.', ''),
         p.city, r.score, r.total, r.secs, coalesce(r.user_id = auth.uid(), false), r.players::int
  from ranked r join public.profiles p on p.id = r.user_id
  where r.place <= 20 or r.user_id = auth.uid()
  order by r.place, r.secs
$$;

-- While the weekend mock is open, which answers were right must not leak through any other door.
drop policy "read own answers" on public.attempt_answers;
create policy "read own answers" on public.attempt_answers for select using (
  exists (select 1 from public.quiz_attempts a where a.id = attempt_id
          and (public.is_admin() or (a.user_id = auth.uid() and not public.weekly_locked(a.mode, a.challenge_date)))));

drop policy "read own queue" on public.review_queue;
create policy "read own queue" on public.review_queue for select using (user_id = auth.uid()
  and not exists (select 1 from public.quiz_attempts a where a.user_id = auth.uid() and a.mode = 'weekly'
                  and review_queue.question_id = any(a.question_ids) and public.weekly_locked(a.mode, a.challenge_date)));

create or replace function public.track_review() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  a public.quiz_attempts;
  q public.review_queue;
  first_due date := public.pk_today() + 1;
begin
  if new.chosen is null then return new; end if;
  select * into a from public.quiz_attempts where id = new.attempt_id;
  if public.weekly_locked(a.mode, a.challenge_date) then
    select closes_on + 1 into first_due from public.weekly_window();
  end if;
  select * into q from public.review_queue where user_id = a.user_id and question_id = new.question_id for update;
  if not new.is_correct then
    insert into public.review_queue(user_id, question_id, box, due_on, lapses)
    values (a.user_id, new.question_id, 0, first_due, 1)
    on conflict (user_id, question_id) do update
      set box = 0, due_on = first_due, lapses = review_queue.lapses + 1, updated_at = now();
  elsif found and q.due_on is not null and q.due_on <= public.pk_today() then
    update public.review_queue set
      box = least(q.box + 1, 4),
      due_on = case when q.box + 1 >= 4 then null else public.pk_today() + public.review_days(q.box + 1) end,
      updated_at = now()
    where user_id = a.user_id and question_id = new.question_id;
  end if;
  return new;
end $$;

create or replace function public.my_mistakes(p_limit int default 50)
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
      and not public.weekly_locked(qa.mode, qa.challenge_date)
    order by q.id, qa.submitted_at desc
  ) latest_answer
  where latest_answer.chosen is distinct from latest_answer.correct
  order by latest_answer.submitted_at desc
  limit least(greatest(p_limit, 1), 500)
$$;

-- Results: the weekend mock gets a rank straight away and its answers once it closes.
-- Each question also says whether a teacher has checked it.
create or replace function public.attempt_result(p_attempt uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  a public.quiz_attempts;
  mine numeric;
  others int;
  below int;
  better int;
  locked boolean;
  ranked boolean;
begin
  select * into a from public.quiz_attempts where id = p_attempt and user_id = auth.uid();
  if not found then raise exception 'not_found'; end if;
  if a.submitted_at is null then raise exception 'not_submitted'; end if;
  locked := public.weekly_locked(a.mode, a.challenge_date);
  ranked := a.mode in ('mock', 'daily', 'weekly');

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
  elsif a.mode in ('daily', 'weekly') then
    if a.mode = 'weekly' and a.submitted_at > a.started_at + make_interval(secs => a.duration_sec + 120) then
      ranked := false;
    end if;
    select count(*),
           count(*) filter (where score < a.score),
           count(*) filter (where score > a.score
                            or (score = a.score and submitted_at - started_at < a.submitted_at - a.started_at))
      into others, below, better
    from public.quiz_attempts
    where test_id = a.test_id and mode = a.mode and challenge_date = a.challenge_date
      and submitted_at is not null and user_id <> a.user_id
      and (mode = 'daily' or submitted_at <= started_at + make_interval(secs => duration_sec + 120));
  end if;

  return jsonb_build_object(
    'attempt_id', a.id, 'test_id', a.test_id, 'mode', a.mode,
    'score', a.score, 'total', a.total, 'submitted_at', a.submitted_at,
    'challenge_date', a.challenge_date, 'locked', locked,
    'seconds', greatest(extract(epoch from a.submitted_at - a.started_at), 0)::int,
    'rank', case when ranked then better + 1 end,
    'ranked_students', case when ranked then others + 1 end,
    'percentile', case when ranked and others > 0 then round(100.0 * below / others) end,
    'results', case when locked then '[]'::jsonb else (
      select coalesce(jsonb_agg(jsonb_build_object(
        'question_id', q.id, 'subject', q.subject, 'topic', q.topic, 'body', q.body, 'options', to_jsonb(q.options),
        'chosen', aa.chosen, 'correct', q.correct, 'is_correct', aa.is_correct, 'explanation', q.explanation,
        'time_ms', aa.time_ms, 'reviewed', q.reviewed_at is not null)
        order by array_position(a.question_ids, q.id)), '[]'::jsonb)
      from public.attempt_answers aa join public.questions q on q.id = aa.question_id
      where aa.attempt_id = a.id) end);
end $$;

-- ============================================================
-- 4. Topics: practise one topic, and see strong and weak ones
-- ============================================================
create function public.pick_questions(p_uid uuid, p_test text, p_subject text, p_topic text, p_count int, p_premium boolean)
returns uuid[]
language sql volatile security definer set search_path = public as $$
  select coalesce(array_agg(id), '{}') from (
    select q.id from public.questions q
    where q.test_id = p_test and q.published and (p_premium or not q.is_premium)
      and (p_subject is null or q.subject = p_subject) and q.topic = p_topic
    order by exists (
      select 1 from public.attempt_answers aa join public.quiz_attempts qa on qa.id = aa.attempt_id
      where qa.user_id = p_uid and aa.question_id = q.id), random()
    limit greatest(p_count, 0)
  ) picked
$$;

-- Topic practice follows the same rules as other practice (a daily limit without a pass).
create function public.start_topic(p_test text, p_subject text, p_topic text, p_count int default 10) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  premium boolean;
  usage jsonb;
  wanted int := least(greatest(coalesce(p_count, 10), 1), 50);
  ids uuid[];
  attempt uuid;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  premium := public.has_access(p_test) or public.is_admin();
  perform 1 from public.profiles where id = uid for update;
  if not premium then
    usage := public.my_daily_usage();
    wanted := least(wanted, (usage->>'limit')::int - (usage->>'used')::int);
    if wanted <= 0 then raise exception 'daily_limit'; end if;
  end if;
  ids := public.pick_questions(uid, p_test, p_subject, p_topic, wanted, premium);
  if cardinality(ids) = 0 then
    if not premium and exists (select 1 from public.questions where test_id = p_test and published and topic = p_topic) then
      raise exception 'premium_required';
    end if;
    raise exception 'no_questions';
  end if;
  insert into public.quiz_attempts(user_id, test_id, mode, question_ids) values (uid, p_test, 'practice', ids) returning id into attempt;
  return jsonb_build_object('attempt_id', attempt);
end $$;

-- Every topic of one test with this student's record in it. Skipped mock questions do not count.
create function public.my_topics(p_test text)
returns table(subject text, topic text, questions int, free int, answered int, correct int)
language sql stable security definer set search_path = public as $$
  with mine as (
    select q.subject, q.topic, count(*)::int as answered, (count(*) filter (where aa.is_correct))::int as correct
    from public.attempt_answers aa
    join public.quiz_attempts qa on qa.id = aa.attempt_id
    join public.questions q on q.id = aa.question_id
    where qa.user_id = auth.uid() and q.test_id = p_test and aa.chosen is not null
      and not public.weekly_locked(qa.mode, qa.challenge_date)
    group by q.subject, q.topic
  ), bank as (
    select q.subject, q.topic, count(*)::int as questions, (count(*) filter (where not q.is_premium))::int as free
    from public.questions q where q.test_id = p_test and q.published and q.topic <> '' group by q.subject, q.topic
  )
  select b.subject, b.topic, b.questions, b.free, coalesce(m.answered, 0), coalesce(m.correct, 0)
  from bank b left join mine m using (subject, topic) order by b.subject, b.topic
$$;

-- ============================================================
-- 5. Study plan: which test, when, and how much a day
-- ============================================================
create table public.study_plans (
  user_id uuid primary key references public.profiles(id) on delete cascade default auth.uid(),
  test_id text not null references public.tests(id) on delete cascade,
  exam_date date not null,
  daily_questions int not null default 30 check (daily_questions between 5 and 200),
  updated_at timestamptz not null default now()
);
alter table public.study_plans enable row level security;
create policy "own plan" on public.study_plans for all using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.study_plans from anon;

-- ============================================================
-- 6. Discount codes
-- ============================================================
create table public.promo_codes (
  code text primary key check (code ~ '^[A-Z0-9]{3,20}$'),
  percent int not null check (percent between 1 and 90),
  label text not null default '',          -- who it is for, e.g. an ambassador's name
  max_uses int check (max_uses > 0),       -- empty = no limit
  expires_on date,                         -- last day it works; empty = no end
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.promo_codes enable row level security;
create policy "admin manages codes" on public.promo_codes for all using (public.is_admin()) with check (public.is_admin());
revoke all on public.promo_codes from anon;

alter table public.payments add column promo_code text references public.promo_codes(code);

-- The price of a plan with a code. Fails with bad_code when the code cannot be used by this student.
-- A code works once per student; waiting and approved payments count as uses.
create function public.promo_price(p_plan text, p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  c public.promo_codes;
  full_price int;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select price_pkr into full_price from public.plans where id = p_plan and active;
  if not found then raise exception 'bad_plan'; end if;
  select * into c from public.promo_codes where code = upper(btrim(coalesce(p_code, '')));
  if not found or not c.active or (c.expires_on is not null and c.expires_on < public.pk_today())
     or (c.max_uses is not null and (select count(*) from public.payments
           where promo_code = c.code and status in ('pending', 'approved')) >= c.max_uses)
     or exists (select 1 from public.payments
           where promo_code = c.code and user_id = auth.uid() and status in ('pending', 'approved')) then
    raise exception 'bad_code';
  end if;
  return jsonb_build_object('code', c.code, 'percent', c.percent, 'full_price', full_price,
                            'price', greatest(round(full_price * (100 - c.percent) / 100.0)::int, 1));
end $$;

drop function public.submit_payment(text, text, text, text, text, text);
create function public.submit_payment(p_plan text, p_method text, p_txn text, p_sender text,
                                      p_test text default null, p_screenshot text default null, p_code text default null) returns uuid
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  plan public.plans;
  txn text := upper(regexp_replace(coalesce(p_txn, ''), '\s', '', 'g'));
  promo jsonb;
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
  if btrim(coalesce(p_code, '')) <> '' then
    -- Locks the code, so two students cannot both take its last use.
    perform 1 from public.promo_codes where code = upper(btrim(p_code)) for update;
    promo := public.promo_price(p_plan, p_code);
  end if;
  begin
    insert into public.payments(user_id, plan_id, test_id, method, txn_ref, sender_account, screenshot_path, reference_code, amount_pkr, promo_code)
    values (uid, plan.id, case when plan.per_test then p_test end, p_method, txn, btrim(p_sender), p_screenshot,
            public.my_reference_code(), coalesce((promo->>'price')::int, plan.price_pkr), promo->>'code')
    returning id into new_id;
  exception when unique_violation then
    raise exception 'duplicate_txn';
  end;
  return new_id;
end $$;

-- ============================================================
-- 7. Public sample questions and honest counts
-- ============================================================
-- Up to 10 free questions of a subject with answers, for pages people find through search.
create function public.sample_questions(p_test text, p_subject text)
returns table(id uuid, topic text, body text, options text[], correct smallint, explanation text, reviewed boolean)
language sql stable security definer set search_path = public as $$
  select q.id, q.topic, q.body, q.options, q.correct, q.explanation, q.reviewed_at is not null
  from public.questions q
  where q.test_id = p_test and q.subject = p_subject and q.published and not q.is_premium
  order by q.created_at, q.id limit 10
$$;

-- One question used for several tests counts once.
create or replace function public.site_stats() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'tests', (select count(*) from public.tests),
    'questions', (select count(distinct (body, options)) from public.questions where published),
    'reviewed', (select count(distinct (body, options)) from public.questions where published and reviewed_at is not null),
    'upcoming', (select count(*) from public.test_events where date >= public.pk_today()))
$$;

-- ============================================================
-- 8. Who may call the new functions
-- ============================================================
revoke execute on function public.is_reviewer(), public.set_reviewer(text, boolean), public.question_changed(),
  public.sync_question_copies(), public.review_next(text, text, uuid[]), public.review_verdict(uuid, boolean, text),
  public.public_corrections(), public.weekly_window(), public.weekly_locked(text, date), public.weekly_tests(),
  public.start_weekly(text), public.weekly_leaderboard(text),
  public.pick_questions(uuid, text, text, text, int, boolean), public.start_topic(text, text, text, int),
  public.my_topics(text), public.promo_price(text, text),
  public.submit_payment(text, text, text, text, text, text, text), public.sample_questions(text, text)
  from public, anon, authenticated;
grant execute on function public.public_corrections(), public.weekly_window(), public.weekly_tests(),
  public.weekly_leaderboard(text), public.sample_questions(text, text) to anon, authenticated;
grant execute on function public.is_reviewer(), public.set_reviewer(text, boolean), public.review_next(text, text, uuid[]),
  public.review_verdict(uuid, boolean, text), public.weekly_locked(text, date), public.start_weekly(text),
  public.start_topic(text, text, text, int), public.my_topics(text), public.promo_price(text, text),
  public.submit_payment(text, text, text, text, text, text, text) to authenticated;
