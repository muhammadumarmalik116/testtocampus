-- Tests for smart revision, the daily challenge, the daily goal and news posts.
-- Runs after rules_test.sql, so the t.ok / t.expect_error helpers exist.
\set ON_ERROR_STOP 1
\set s1 '44444444-4444-4444-4444-444444444444'
\set s2 '55555555-5555-5555-5555-555555555555'
\set boss '66666666-6666-6666-6666-666666666666'

insert into auth.users(id, email, raw_user_meta_data) values
  (:'s1', 's1@example.com', '{"full_name":"ayesha khan"}'),
  (:'s2', 's2@example.com', '{"full_name":"Bilal"}'),
  (:'boss', 'boss@example.com', '{}');
update public.profiles set role = 'admin' where id = :'boss';
update public.profiles set city = 'Lahore' where id = :'s1';
insert into public.tests(id, name, sort) values ('xx', 'Test XX', 97);
insert into public.questions(test_id, subject, body, options, correct, explanation, is_premium, published)
select 'xx', 'Maths', 'XX free ' || g, array['a','b','c','d'], 0, 'Because a.', false, true from generate_series(1, 14) g;
insert into public.questions(test_id, subject, body, options, correct, explanation, is_premium, published)
select 'xx', 'Maths', 'XX premium ' || g, array['a','b','c','d'], 0, 'Because a.', true, true from generate_series(1, 4) g;

-- 1. A wrong practice answer goes into revision, due tomorrow. Nothing is due today yet.
select set_config('request.jwt.claim.sub', :'s1', false);
set role authenticated;
create temp table q1 as select public.start_quiz('xx', 'practice', 3) as r;
select public.answer_practice(((select r from q1)->>'attempt_id')::uuid,
  ((select r from q1)->'questions'->0->>'id')::uuid, 2);   -- wrong
select public.answer_practice(((select r from q1)->>'attempt_id')::uuid,
  ((select r from q1)->'questions'->1->>'id')::uuid, 0);   -- right
select t.ok((select count(*) from public.review_queue) = 1, 'wrong answer queued, right answer not');
select t.ok((select due_on = public.pk_today() + 1 and box = 0 from public.review_queue), 'due tomorrow in box 0');
select t.ok((public.my_review_summary()->>'due')::int = 0 and (public.my_review_summary()->>'learning')::int = 1, 'summary: 0 due, 1 learning');
select t.expect_error($$select public.start_quiz('xx', 'review', 10)$$, 'nothing_due');
reset role;

-- 2. When it is due, a review quiz brings it back; a right answer moves it up a box.
update public.review_queue set due_on = public.pk_today() where user_id = :'s1';
set role authenticated;
select t.ok((public.my_review_summary()->'due_by_test'->>'xx')::int = 1, 'due count per test');
create temp table rv as select public.start_quiz('xx', 'review', 10) as r;
select t.ok(jsonb_array_length((select r from rv)->'questions') = 1, 'review has the one due question');
select t.ok((select r from rv)->'remaining_today' = 'null'::jsonb, 'review does not use the free limit');
select public.answer_practice(((select r from rv)->>'attempt_id')::uuid,
  ((select r from rv)->'questions'->0->>'id')::uuid, 0);
select t.ok((select box = 1 and due_on = public.pk_today() + 3 from public.review_queue), 'right answer: box 1, due in 3 days');
reset role;

-- 3. Answering right before it is due changes nothing; from box 3 it is mastered.
set role authenticated;
create temp table q2 as select public.start_quiz('xx', 'practice', 14) as r;
select public.submit_attempt(((select r from q2)->>'attempt_id')::uuid,
  (select jsonb_agg(jsonb_build_object('question_id', e->>'id', 'chosen', 0)) from jsonb_array_elements((select r from q2)->'questions') e));
reset role;
select t.ok((select box from public.review_queue where user_id = :'s1') = 1, 'early right answer keeps the box');
update public.review_queue set box = 3, due_on = public.pk_today() where user_id = :'s1';
set role authenticated;
create temp table rv2 as select public.start_quiz('xx', 'review', 10) as r;
select public.answer_practice(((select r from rv2)->>'attempt_id')::uuid, ((select r from rv2)->'questions'->0->>'id')::uuid, 0);
select t.ok((select box = 4 and due_on is null from public.review_queue), 'mastered after box 3');
select t.ok((public.my_review_summary()->>'mastered')::int = 1, 'summary counts mastered');
reset role;

-- 4. Revision only shows premium questions with a pass for that test.
insert into public.review_queue(user_id, question_id, box, due_on)
select :'s2', id, 0, public.pk_today() from public.questions where body = 'XX premium 1';
select set_config('request.jwt.claim.sub', :'s2', false);
set role authenticated;
select t.expect_error($$select public.start_quiz('xx', 'review', 10)$$, 'nothing_due');
reset role;
delete from public.review_queue where user_id = :'s2';

-- 5. Students cannot write their own revision queue.
set role authenticated;
select t.expect_error(format($$insert into public.review_queue(user_id, question_id) values (%L, (select id from public.questions limit 1))$$, :'s2'),
  'permission denied for table review_queue');
reset role;

-- 6. Daily challenge: same 10 free questions for everyone, one try a day, no free-limit cost.
select set_config('request.jwt.claim.sub', :'s1', false);
set role authenticated;
create temp table d1 as select public.start_daily('xx') as r;
create temp table d1again as select public.start_daily('xx') as r;
select t.ok((select r->>'attempt_id' from d1) = (select r->>'attempt_id' from d1again), 'second start reopens the same challenge');
select t.ok((select cardinality(question_ids) from public.quiz_attempts where id = ((select r from d1)->>'attempt_id')::uuid) = 10, 'ten questions');
reset role;
select t.ok((select bool_and(not q.is_premium) from public.quiz_attempts a, unnest(a.question_ids) qid join public.questions q on q.id = qid
             where a.id = ((select r from d1)->>'attempt_id')::uuid), 'only free questions');
set role authenticated;
select t.expect_error(format($$select public.answer_practice(%L, (select question_ids[1] from public.quiz_attempts where id = %L), 0)$$,
  (select r->>'attempt_id' from d1), (select r->>'attempt_id' from d1)), 'bad_mode');
create temp table d1res as select public.submit_attempt(((select r from d1)->>'attempt_id')::uuid,
  (select jsonb_agg(jsonb_build_object('question_id', qid, 'chosen', 0)) from public.quiz_attempts a, unnest(a.question_ids) qid
   where a.id = ((select r from d1)->>'attempt_id')::uuid)) as r;
select t.ok((select (r->>'score')::int = 10 and (r->>'rank')::int = 1 and (r->>'ranked_students')::int = 1 from d1res), 'scored and ranked first');
select t.ok((public.my_today()->'daily_done') ? 'xx', 'today shows the challenge done');
select t.ok((public.my_today()->>'goal')::int = 20, 'default daily goal');
reset role;

select set_config('request.jwt.claim.sub', :'s2', false);
set role authenticated;
create temp table d2 as select public.start_daily('xx') as r;
reset role;
select t.ok((select a.question_ids = b.question_ids from public.quiz_attempts a, public.quiz_attempts b
             where a.id = ((select r from d1)->>'attempt_id')::uuid and b.id = ((select r from d2)->>'attempt_id')::uuid), 'same questions for everyone');
set role authenticated;
create temp table d2res as select public.submit_attempt(((select r from d2)->>'attempt_id')::uuid, '[]'::jsonb) as r;
select t.ok((select (r->>'score')::int = 0 and (r->>'rank')::int = 2 and (r->>'percentile')::int = 0 from d2res), 'second student ranked 2nd');
select t.ok(not exists (select 1 from public.review_queue where user_id = :'s2'), 'unanswered questions are not queued');
reset role;

-- 7. Leaderboard is public and shows only first name and last initial.
set role anon;
select t.ok((select name from public.daily_leaderboard('xx') where place = 1) = 'Ayesha K.', 'leaderboard name is first name + initial');
select t.ok((select city from public.daily_leaderboard('xx') where place = 1) = 'Lahore', 'leaderboard shows city');
select t.ok((select count(*) from public.daily_leaderboard('xx')) = 2, 'two on the board');
select t.ok((select players from public.daily_counts() where test_id = 'xx') = 2, 'daily count');
select t.expect_error($$select public.start_daily('xx')$$, 'permission denied for function start_daily');
select t.expect_error($$select count(*) from public.review_queue$$, 'permission denied for table review_queue');
reset role;

-- 8. Daily goal: students may change it within limits.
select set_config('request.jwt.claim.sub', :'s1', false);
set role authenticated;
update public.profiles set daily_goal = 50 where id = :'s1';
select t.ok((public.my_today()->>'goal')::int = 50, 'goal changed');
select t.expect_error(format($$update public.profiles set daily_goal = 1000 where id = %L$$, :'s1'),
  'new row for relation "profiles" violates check constraint "profiles_daily_goal_check"');
select t.expect_error(format($$update public.profiles set role = 'admin' where id = %L$$, :'s1'), 'permission denied for table profiles');
reset role;

-- 9. News: everyone reads, only admins write.
select set_config('request.jwt.claim.sub', :'boss', false);
set role authenticated;
insert into public.news_posts(title, body, kind, test_id) values ('MDCAT date confirmed', 'Official notice.', 'verified', 'xx');
reset role;
select set_config('request.jwt.claim.sub', :'s1', false);
set role authenticated;
select t.expect_error($$insert into public.news_posts(title, kind) values ('Fake leaked paper', 'rumour')$$,
  'new row violates row-level security policy for table "news_posts"');
reset role;
set role anon;
select t.ok((select count(*) from public.news_posts where title = 'MDCAT date confirmed') = 1, 'anon reads news');
reset role;

\echo 'zz_next_level_test: all checks passed'
