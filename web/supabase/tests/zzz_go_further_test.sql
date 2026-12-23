-- Tests for teacher review, the weekend mock, topics, the study plan and discount codes.
-- Runs after the other tests, so the t.ok / t.expect_error helpers exist.
\set ON_ERROR_STOP 1
\set a '77777777-7777-7777-7777-777777777771'
\set b '77777777-7777-7777-7777-777777777772'
\set teacher '77777777-7777-7777-7777-777777777773'
\set boss '77777777-7777-7777-7777-777777777774'

insert into auth.users(id, email, raw_user_meta_data) values
  (:'a', 'ga@example.com', '{"full_name":"amna tariq"}'), (:'b', 'gb@example.com', '{"full_name":"Basit"}'),
  (:'teacher', 'teacher@example.com', '{}'), (:'boss', 'gboss@example.com', '{}');
update public.profiles set role = 'admin' where id = :'boss';
insert into public.tests(id, name, sort, mock_format) values
  ('w1', 'Test W1', 95, '{"duration_min":100,"sections":[{"subject":"Maths","count":75},{"subject":"English","count":25}]}'),
  ('w2', 'Test W2', 96, null);
insert into public.questions(test_id, subject, topic, body, options, correct, explanation, is_premium, published)
select 'w1', 'Maths', case when g % 2 = 0 then 'Algebra' else 'Geometry' end, 'W maths ' || g, array['a','b','c','d'], 0, 'x', g > 10, true from generate_series(1, 35) g
union all select 'w1', 'English', 'Grammar', 'W english ' || g, array['a','b','c','d'], 0, 'x', true, true from generate_series(1, 12) g
union all select 'w2', 'Maths', 'Algebra', 'W maths 2', array['a','b','c','d'], 0, 'x', false, true;

-- 1. Reviewers: only an admin appoints them, and they cannot reach anything else.
select set_config('request.jwt.claim.sub', :'a', false);
set role authenticated;
select t.expect_error($$select public.set_reviewer('teacher@example.com', true)$$, 'forbidden');
select t.expect_error($$select public.review_next()$$, 'forbidden');
select t.expect_error($$select public.review_verdict((select gen_random_uuid()), true)$$, 'forbidden');
select set_config('request.jwt.claim.sub', :'boss', false);
select t.expect_error($$select public.set_reviewer('nobody@example.com', true)$$, 'no_account');
select public.set_reviewer(' Teacher@Example.com ', true);
select set_config('request.jwt.claim.sub', :'teacher', false);
select t.ok(public.is_reviewer() and not public.is_admin(), 'teacher is a reviewer, not an admin');
select t.ok((select count(*) from public.questions) = 0, 'reviewer cannot read the question table');
select t.ok((select count(*) from public.payments) = 0, 'reviewer cannot read payments');

-- 2. Approving marks every copy; a wrong question is hidden everywhere and reported.
create temp table n1 as select public.review_next('w2') as r;
select t.ok((select r->'question'->>'body' from n1) = 'W maths 2' and (select jsonb_array_length(r->'question'->'tests') from n1) = 2, 'review shows the tests it serves');
select public.review_verdict(((select r from n1)->'question'->>'id')::uuid, true);
reset role;
select t.ok((select count(*) from public.questions where body = 'W maths 2' and reviewed_at is not null) = 2, 'both copies checked');
update public.questions set explanation = 'better' where body = 'W maths 2' and test_id = 'w1';
select t.ok((select count(*) from public.questions where body = 'W maths 2' and explanation = 'better' and reviewed_at is null) = 2, 'an edit reaches both copies and clears the check');
create temp table bad as select id from public.questions where body = 'W maths 2' and test_id = 'w2';
grant select on bad to authenticated;
set role authenticated;
select t.expect_error($$select public.review_verdict((select id from bad), false, 'no')$$, 'bad_reason');
select public.review_verdict((select id from bad), false, 'The key should be B');
reset role;
select t.ok((select count(*) from public.questions where body = 'W maths 2' and not published) = 2, 'wrong question hidden in both tests');
select t.ok((select count(*) from public.question_reports where reason = 'Teacher review: The key should be B' and status = 'open') = 1, 'admin gets a report');
update public.questions set published = true where id = (select id from bad);
select t.ok((select bool_and(published) from public.questions where body = 'W maths 2'), 'republishing reaches both copies');

-- 3. Corrections are public only when the admin says so.
update public.question_reports set status = 'fixed', resolution_note = 'Key changed to B', resolved_at = now() where reason like 'Teacher review: The key%';
set role anon;
select t.ok((select count(*) from public.public_corrections() where note = 'Key changed to B') = 0, 'not public by default');
reset role;
update public.question_reports set is_public = true where resolution_note = 'Key changed to B';
set role anon;
select t.ok((select count(*) from public.public_corrections() where note = 'Key changed to B') = 1, 'public once ticked');
select t.expect_error($$select public.start_weekly('w1')$$, 'permission denied for function start_weekly');
reset role;

-- 4. Weekend mock: closed outside its days, one try, same paper, answers locked while open.
update public.app_settings set value = jsonb_build_object('first_day', extract(isodow from public.pk_today() + 1)::int, 'days', 1) where key = 'weekly_mock';
select set_config('request.jwt.claim.sub', :'a', false);
set role authenticated;
select t.ok((select not is_open from public.weekly_window()), 'closed today');
select t.expect_error($$select public.start_weekly('w1')$$, 'weekly_closed');
reset role;
update public.app_settings set value = '{"first_day":1,"days":7}' where key = 'weekly_mock';
set role authenticated;
select t.ok((select count(*) from public.weekly_tests() where test_id = 'w1') = 1 and (select count(*) from public.weekly_tests() where test_id = 'w2') = 0, 'only tests with a full paper');
select t.expect_error($$select public.start_weekly('w2')$$, 'no_questions');
create temp table wa as select public.start_weekly('w1') as r;
create temp table pa as select public.get_attempt(((select r from wa)->>'attempt_id')::uuid) as r;
select t.ok((select jsonb_array_length(r->'questions') from pa) = 40 and (select (r->>'duration_sec')::int from pa) = 2400, '40 questions, 40 minutes');
select t.ok((select count(*) from jsonb_array_elements((select r from pa)->'questions') e where e->>'subject' = 'Maths') = 30, 'sections follow the real paper');
select t.ok((select r->'checked' from pa) = '{}'::jsonb and not ((select r from pa)::text ~ '"correct"'), 'no answers in the paper');
select t.expect_error(format($$select public.answer_practice(%L, %L, 0)$$, (select r->>'attempt_id' from wa), (select r->'questions'->0->>'id' from pa)), 'bad_mode');
-- 39 right, 1 wrong
create temp table ra as select public.submit_attempt(((select r from wa)->>'attempt_id')::uuid,
  (select jsonb_agg(jsonb_build_object('question_id', e->>'id', 'chosen', case when i = 1 then 2 else 0 end))
   from jsonb_array_elements((select r from pa)->'questions') with ordinality x(e, i))) as r;
select t.ok((select (r->>'score')::int = 39 and (r->>'locked')::boolean and r->'results' = '[]'::jsonb and (r->>'rank')::int = 1 from ra), 'score and rank now, answers later');
select t.ok((select count(*) from public.attempt_answers) = 0, 'answers cannot be read directly while open');
select t.ok((select count(*) from public.review_queue) = 0, 'nor through the revision queue');
select t.ok((select count(*) from public.my_mistakes(50)) = 0, 'nor through the mistake notebook');
select t.ok((public.start_weekly('w1')->>'submitted')::boolean, 'a second try opens the finished one');
select set_config('request.jwt.claim.sub', :'b', false);
create temp table wb as select public.start_weekly('w1') as r;
select t.ok((select r->'questions' from pa) = public.get_attempt(((select r from wb)->>'attempt_id')::uuid)->'questions', 'same paper for everyone');
reset role;
update public.quiz_attempts set started_at = now() - interval '3 hours' where id = ((select r from wb)->>'attempt_id')::uuid;
set role authenticated;
select t.ok((public.submit_attempt(((select r from wb)->>'attempt_id')::uuid, '[]')->'rank') = 'null'::jsonb, 'late paper gets no rank');
select t.ok((select count(*) from public.weekly_leaderboard('w1')) = 1, 'late paper is not on the leaderboard');
reset role;
-- once it closes, the answers open and the wrong one can be revised
update public.app_settings set value = jsonb_build_object('first_day', 1, 'days', 1) where key = 'weekly_mock' and extract(isodow from public.pk_today()) <> 1;
select set_config('request.jwt.claim.sub', :'a', false);
set role authenticated;
select t.ok(extract(isodow from public.pk_today()) = 1 or (
  jsonb_array_length(public.attempt_result(((select r from wa)->>'attempt_id')::uuid)->'results') = 40
  and (select count(*) from public.my_mistakes(50)) = 1 and (select count(*) from public.review_queue) = 1), 'answers open after closing');

-- 5. Topics follow the free rules.
select t.ok((select questions = 18 and free = 5 from public.my_topics('w1') where topic = 'Geometry'), 'topic counts');
create temp table tp as select public.start_topic('w1', 'Maths', 'Geometry', 50) as r;
select t.ok(jsonb_array_length(public.get_attempt(((select r from tp)->>'attempt_id')::uuid)->'questions') = 5, 'free students get only free questions');
select t.expect_error($$select public.start_topic('w1', 'English', 'Grammar', 5)$$, 'premium_required');
select t.expect_error($$select public.start_topic('w1', 'English', 'Nope', 5)$$, 'no_questions');
select t.ok((public.my_daily_usage()->>'used')::int = 5, 'topic practice uses the daily limit');

-- 6. Study plan is private.
insert into public.study_plans(user_id, test_id, exam_date) values (:'a', 'w1', public.pk_today() + 60);
select set_config('request.jwt.claim.sub', :'b', false);
select t.ok((select count(*) from public.study_plans) = 0, 'another student cannot see the plan');
select t.expect_error($$insert into public.study_plans(user_id, test_id, exam_date) values ('77777777-7777-7777-7777-777777777771', 'w1', '2027-01-01')$$,
  'new row violates row-level security policy for table "study_plans"');

-- 7. Discount codes.
select t.ok((select count(*) from public.promo_codes) = 0, 'students cannot list codes');
reset role;
insert into public.promo_codes(code, percent, max_uses, expires_on) values ('SAVE15', 15, 1, null), ('OLD', 50, null, public.pk_today() - 1);
insert into public.promo_codes(code, percent, active) values ('OFF', 50, false);
set role authenticated;
select t.ok((public.promo_price('season', ' save15 ')->>'price')::int = 2124, '15% off 2499');
select t.expect_error($$select public.promo_price('season', 'OLD')$$, 'bad_code');
select t.expect_error($$select public.promo_price('season', 'OFF')$$, 'bad_code');
select t.expect_error($$select public.submit_payment('season', 'raast', 'PROMO0', '03001234567', null, null, 'NOPE')$$, 'bad_code');
select public.submit_payment('season', 'raast', 'PROMO1', '03001234567', null, null, 'save15');
select t.ok((select amount_pkr = 2124 and promo_code = 'SAVE15' from public.payments where txn_ref = 'PROMO1'), 'discounted amount saved');
select set_config('request.jwt.claim.sub', :'a', false);
select t.expect_error($$select public.promo_price('season', 'SAVE15')$$, 'bad_code');
select public.submit_payment('season', 'raast', 'PROMO2', '03001234567');
select t.ok((select amount_pkr = 2499 and promo_code is null from public.payments where txn_ref = 'PROMO2'), 'full price without a code');
reset role;
update public.app_settings set value = '{"first_day":5,"days":3}' where key = 'weekly_mock';

-- 8. Samples: only free questions; counts treat copies as one.
set role anon;
select t.ok((select count(*) from public.sample_questions('w1', 'English')) = 0 and (select count(*) from public.sample_questions('w1', 'Maths')) = 10, 'samples are free questions only');
reset role;
select t.ok((public.site_stats()->>'questions')::int = (select count(*) from (select distinct body, options from public.questions where published) x), 'copies count once');
\echo 'zzz_go_further_test: all checks passed'
