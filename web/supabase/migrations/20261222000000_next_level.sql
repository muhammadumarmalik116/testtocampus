-- Next level: smart revision (spaced review of wrong answers), the daily challenge
-- with a leaderboard, a daily goal, and verified news posts.

-- ============================================================
-- 1. New quiz kinds
-- ============================================================
-- review: questions due in the student's revision queue, checked one by one.
-- daily:  the same 10 free questions for everyone taking a test's challenge that day.
alter table public.quiz_attempts drop constraint quiz_attempts_mode_check;
alter table public.quiz_attempts add constraint quiz_attempts_mode_check
  check (mode in ('practice', 'mock', 'review', 'daily'));
alter table public.quiz_attempts add column challenge_date date;
create unique index quiz_attempts_one_daily on public.quiz_attempts(user_id, test_id, challenge_date)
  where mode = 'daily';

-- Questions a day the student aims to answer (shown on the dashboard).
alter table public.profiles add column daily_goal int not null default 20 check (daily_goal between 5 and 200);
grant update (daily_goal) on public.profiles to authenticated;

-- "Pakistan today", used for streaks, limits, the challenge and revision dates.
create function public.pk_today() returns date
language sql stable set search_path = public as $$
  select (now() at time zone 'Asia/Karachi')::date
$$;

-- ============================================================
-- 2. Smart revision (a simple Leitner box system)
-- ============================================================
-- A wrong answer puts the question in box 0, due tomorrow. Each correct answer on
-- or after the due date moves it up a box: due again in 3, 7, then 14 days.
-- A correct answer from box 3 masters it (box 4, nothing due).
create table public.review_queue (
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  box smallint not null default 0 check (box between 0 and 4),
  due_on date,                      -- null once mastered
  lapses int not null default 0,    -- times answered wrong
  updated_at timestamptz not null default now(),
  primary key (user_id, question_id)
);
create index on public.review_queue(user_id, due_on);
alter table public.review_queue enable row level security;
create policy "read own queue" on public.review_queue for select using (user_id = auth.uid());
revoke all on public.review_queue from anon;
revoke insert, update, delete on public.review_queue from authenticated;

create function public.review_days(p_box int) returns int
language sql immutable as $$
  select (array[1, 3, 7, 14])[p_box + 1]
$$;

-- Runs for every recorded answer. Skipped questions in a mock are left alone.
create function public.track_review() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  uid uuid;
  q public.review_queue;
begin
  if new.chosen is null then return new; end if;
  select user_id into uid from public.quiz_attempts where id = new.attempt_id;
  select * into q from public.review_queue where user_id = uid and question_id = new.question_id for update;
  if not new.is_correct then
    insert into public.review_queue(user_id, question_id, box, due_on, lapses)
    values (uid, new.question_id, 0, public.pk_today() + 1, 1)
    on conflict (user_id, question_id) do update
      set box = 0, due_on = public.pk_today() + 1, lapses = review_queue.lapses + 1, updated_at = now();
  elsif found and q.due_on is not null and q.due_on <= public.pk_today() then
    update public.review_queue set
      box = least(q.box + 1, 4),
      due_on = case when q.box + 1 >= 4 then null else public.pk_today() + public.review_days(q.box + 1) end,
      updated_at = now()
    where user_id = uid and question_id = new.question_id;
  end if;
  return new;
end $$;

create trigger attempt_answers_review after insert on public.attempt_answers
  for each row execute function public.track_review();

-- Counts for the dashboard: due now, still learning, mastered.
create function public.my_review_summary() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'due', count(*) filter (where due_on <= public.pk_today()),
    'learning', count(*) filter (where due_on is not null),
    'mastered', count(*) filter (where due_on is null),
    'due_by_test', coalesce((
      select jsonb_object_agg(test_id, n) from (
        select q.test_id, count(*) as n
        from public.review_queue r join public.questions q on q.id = r.question_id
        where r.user_id = auth.uid() and r.due_on <= public.pk_today() and q.published
        group by q.test_id) t), '{}'::jsonb))
  from public.review_queue where user_id = auth.uid()
$$;

-- ============================================================
-- 3. Starting quizzes: practice, mock, review
-- ============================================================
create or replace function public.start_quiz(p_test text, p_mode text, p_count int, p_subject text default null)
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
  if p_mode not in ('practice', 'mock', 'review') then raise exception 'bad_mode'; end if;
  if not exists (select 1 from public.tests where id = p_test) then raise exception 'no_questions'; end if;
  premium := public.has_access(p_test) or public.is_admin();

  -- Lock this student's profile so two quizzes started at once cannot both pass the checks.
  perform 1 from public.profiles where id = uid for update;

  if p_mode = 'review' then
    -- Revision is free: only questions this student has already been shown come back,
    -- oldest due first. Premium questions need a live pass for this test.
    select coalesce(array_agg(question_id), '{}') into ids from (
      select r.question_id from public.review_queue r join public.questions q on q.id = r.question_id
      where r.user_id = uid and q.test_id = p_test and q.published and r.due_on <= public.pk_today()
        and (premium or not q.is_premium)
        and (p_subject is null or q.subject = p_subject)
      order by r.due_on, r.box, r.updated_at
      limit least(greatest(coalesce(p_count, 20), 1), 50)
    ) due;
    if cardinality(ids) = 0 then raise exception 'nothing_due'; end if;
  elsif p_mode = 'mock' then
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
          and (started_at at time zone 'Asia/Karachi')::date = public.pk_today();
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
    'remaining_today', case when premium or p_mode <> 'practice' then null else remaining - cardinality(ids) end,
    'questions', public.attempt_questions(ids)
  );
end $$;

-- ============================================================
-- 4. The daily challenge
-- ============================================================
-- Today's 10 questions for a test: the same for everyone, free questions only,
-- picked by a hash of the date so they change every day.
create function public.daily_question_ids(p_test text, p_day date) returns uuid[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(id), '{}') from (
    select q.id from public.questions q
    where q.test_id = p_test and q.published and not q.is_premium
    order by md5(q.id::text || p_day::text)
    limit 10
  ) picked
$$;

-- Starts (or reopens) the student's challenge for this test today. One try a day.
create function public.start_daily(p_test text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  ids uuid[];
  existing public.quiz_attempts;
  attempt uuid;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  select * into existing from public.quiz_attempts
    where user_id = uid and test_id = p_test and mode = 'daily' and challenge_date = public.pk_today();
  if found then
    return jsonb_build_object('attempt_id', existing.id, 'submitted', existing.submitted_at is not null);
  end if;
  ids := public.daily_question_ids(p_test, public.pk_today());
  if cardinality(ids) < 5 then raise exception 'no_questions'; end if;
  insert into public.quiz_attempts(user_id, test_id, mode, question_ids, challenge_date)
  values (uid, p_test, 'daily', ids, public.pk_today())
  returning id into attempt;
  return jsonb_build_object('attempt_id', attempt, 'submitted', false);
end $$;

-- The day's top scores for a test: most correct, then fastest. Only a first name
-- and last initial are shown, because many students are under 18.
create function public.daily_leaderboard(p_test text, p_day date default null)
returns table(place int, name text, city text, score int, total int, seconds int, is_me boolean)
language sql stable security definer set search_path = public as $$
  with done as (
    select a.user_id, a.score, a.total,
           greatest(extract(epoch from a.submitted_at - a.started_at), 0)::int as secs
    from public.quiz_attempts a
    where a.test_id = p_test and a.mode = 'daily' and a.submitted_at is not null
      and a.challenge_date = coalesce(p_day, public.pk_today())
  ), ranked as (
    select d.*, rank() over (order by d.score desc, d.secs) as place from done d
  )
  select r.place::int,
         coalesce(nullif(initcap(split_part(btrim(p.full_name), ' ', 1)), ''), 'Student')
           || coalesce(' ' || nullif(upper(left(split_part(btrim(p.full_name), ' ', 2), 1)), '') || '.', ''),
         p.city, r.score, r.total, r.secs, r.user_id = auth.uid()
  from ranked r join public.profiles p on p.id = r.user_id
  where r.place <= 10 or r.user_id = auth.uid()
  order by r.place, r.secs
$$;

-- How many took each test's challenge today (for the challenge page).
create function public.daily_counts() returns table(test_id text, players int)
language sql stable security definer set search_path = public as $$
  select test_id, count(*)::int from public.quiz_attempts
  where mode = 'daily' and submitted_at is not null and challenge_date = public.pk_today()
  group by test_id
$$;

-- Today's progress towards the daily goal, and which challenges are done.
create function public.my_today() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'answered', (select count(*) from public.attempt_answers aa join public.quiz_attempts qa on qa.id = aa.attempt_id
                 where qa.user_id = auth.uid() and aa.chosen is not null
                   and (qa.started_at at time zone 'Asia/Karachi')::date = public.pk_today()),
    'goal', (select daily_goal from public.profiles where id = auth.uid()),
    'daily_done', coalesce((select jsonb_agg(test_id) from public.quiz_attempts
                            where user_id = auth.uid() and mode = 'daily' and submitted_at is not null
                              and challenge_date = public.pk_today()), '[]'::jsonb))
$$;

-- ============================================================
-- 5. Practice-like quizzes check answers one by one
-- ============================================================
create or replace function public.answer_practice(p_attempt uuid, p_question uuid, p_chosen int, p_time_ms int default null) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  a public.quiz_attempts;
  q public.questions;
  saved public.attempt_answers;
begin
  select * into a from public.quiz_attempts where id = p_attempt and user_id = auth.uid() for update;
  if not found then raise exception 'not_found'; end if;
  if a.mode not in ('practice', 'review') then raise exception 'bad_mode'; end if;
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

create or replace function public.get_attempt(p_attempt uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a public.quiz_attempts;
begin
  select * into a from public.quiz_attempts where id = p_attempt and user_id = auth.uid();
  if not found then raise exception 'not_found'; end if;
  return jsonb_build_object(
    'attempt_id', a.id, 'test_id', a.test_id, 'mode', a.mode, 'started_at', a.started_at,
    'duration_sec', a.duration_sec, 'submitted', a.submitted_at is not null,
    'challenge_date', a.challenge_date,
    'questions', public.attempt_questions(a.question_ids),
    -- Answers already checked, so a reloaded practice or revision page shows them again.
    'checked', case when a.mode in ('practice', 'review') then (
      select coalesce(jsonb_object_agg(q.id, jsonb_build_object('chosen', aa.chosen, 'correct', q.correct,
                                       'is_correct', aa.is_correct, 'explanation', q.explanation)), '{}'::jsonb)
      from public.attempt_answers aa join public.questions q on q.id = aa.question_id
      where aa.attempt_id = a.id) else '{}'::jsonb end);
end $$;

-- Results now also rank the daily challenge (against everyone who took it that day).
create or replace function public.attempt_result(p_attempt uuid) returns jsonb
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
  elsif a.mode = 'daily' then
    select count(*),
           count(*) filter (where score < a.score),
           count(*) filter (where score > a.score
                            or (score = a.score and submitted_at - started_at < a.submitted_at - a.started_at))
      into others, below, better
    from public.quiz_attempts
    where test_id = a.test_id and mode = 'daily' and challenge_date = a.challenge_date
      and submitted_at is not null and user_id <> a.user_id;
  end if;

  return jsonb_build_object(
    'attempt_id', a.id, 'test_id', a.test_id, 'mode', a.mode,
    'score', a.score, 'total', a.total, 'submitted_at', a.submitted_at,
    'challenge_date', a.challenge_date,
    'seconds', greatest(extract(epoch from a.submitted_at - a.started_at), 0)::int,
    'rank', case when a.mode in ('mock', 'daily') then better + 1 end,
    'ranked_students', case when a.mode in ('mock', 'daily') then others + 1 end,
    'percentile', case when a.mode in ('mock', 'daily') and others > 0 then round(100.0 * below / others) end,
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

-- ============================================================
-- 6. Verified news: date changes, syllabus updates and rumour checks
-- ============================================================
create table public.news_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 5 and 200),
  body text not null default '',
  kind text not null check (kind in ('verified', 'update', 'rumour')),
  test_id text references public.tests(id) on delete set null,
  source_url text not null default '',
  published_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null
);
create index on public.news_posts(published_at desc);
alter table public.news_posts enable row level security;
create policy "read news" on public.news_posts for select using (true);
create policy "admin writes news" on public.news_posts for all using (public.is_admin()) with check (public.is_admin());

-- ============================================================
-- 7. Who may call the new functions
-- ============================================================
revoke execute on function public.pk_today(), public.review_days(int), public.track_review(),
  public.my_review_summary(), public.daily_question_ids(text, date), public.start_daily(text),
  public.daily_leaderboard(text, date), public.daily_counts(), public.my_today()
  from public, anon, authenticated;
grant execute on function public.pk_today(), public.daily_leaderboard(text, date), public.daily_counts() to anon, authenticated;
grant execute on function public.my_review_summary(), public.start_daily(text), public.my_today() to authenticated;
