-- Database rule tests. Each check raises an exception (and stops the run) when it fails.
-- Runs as the database owner, switching role to act as anon or a signed-in user.
\set ON_ERROR_STOP 1
\set free  '11111111-1111-1111-1111-111111111111'
\set paid  '22222222-2222-2222-2222-222222222222'
\set admin '33333333-3333-3333-3333-333333333333'

create schema if not exists t;
grant usage on schema t to anon, authenticated;
-- Runs sql and checks that it fails with exactly the message msg.
create or replace function t.expect_error(sql text, msg text) returns void language plpgsql as $$
begin
  execute sql;
  raise exception 'expected error % but the statement succeeded: %', msg, sql;
exception when others then
  if sqlerrm <> msg then raise exception 'expected error % but got %: %', msg, sqlerrm, sql; end if;
end $$;
create or replace function t.ok(cond boolean, what text) returns void language plpgsql as $$
begin
  if cond is not true then raise exception 'FAILED: %', what; end if;
end $$;
grant execute on all functions in schema t to anon, authenticated;

-- Fixture: three users, one test with 25 free and 10 premium questions.
insert into auth.users(id, email, raw_user_meta_data) values
  (:'free', 'free@example.com', '{"full_name":"Free Student"}'),
  (:'paid', 'paid@example.com', '{}'),
  (:'admin', 'admin@example.com', '{}');
update public.profiles set role = 'admin' where id = :'admin';
insert into public.tests(id, name, fields, sort, mock_format) values
  ('zz', 'Test ZZ', '{engineering}', 99, '{"duration_min": 60, "sections": [{"subject": "Maths", "count": 20}, {"subject": "Physics", "count": 10}]}'),
  ('yy', 'Test YY', '{medical}', 98, null);
insert into public.questions(test_id, subject, body, options, correct, explanation, is_premium, published)
select 'yy', 'Biology', 'YY question ' || g, array['a','b','c','d'], 2, 'Because c.', true, true from generate_series(1, 5) g;
insert into public.questions(test_id, subject, body, options, correct, explanation, is_premium, published)
select 'zz', case when g % 2 = 0 then 'Maths' else 'Physics' end, 'Free question ' || g,
       array['a','b','c','d'], 0, 'Because a.', false, true
from generate_series(1, 25) g;
insert into public.questions(test_id, subject, body, options, correct, explanation, is_premium, published)
select 'zz', 'Maths', 'Premium question ' || g, array['a','b','c','d'], 1, 'Because b.', true, true
from generate_series(1, 10) g;
insert into public.plans(id, name, price_pkr, days, active) values ('t30', 'All tests month', 500, 30, true)
  on conflict (id) do nothing;
insert into public.plans(id, name, price_pkr, days, per_test, excluded_test_ids) values ('tone', 'One test', 300, 30, true, '{yy}')
  on conflict (id) do nothing;
insert into public.app_settings(key, value) values ('free_daily_questions', '20')
  on conflict (key) do update set value = excluded.value;

-- 1. The profile row is created automatically, with the name from sign-up.
select t.ok((select full_name from public.profiles where id = :'free') = 'Free Student', 'profile created with name');

-- 2. Signed-out visitors can read tests but not questions, and cannot start a quiz.
set role anon;
select t.ok((select count(*) from public.tests where id = 'zz') = 1, 'anon reads tests');
select t.expect_error($$select count(*) from public.questions$$, 'permission denied for table questions');
select t.expect_error($$select public.start_quiz('zz', 'practice', 5)$$, 'permission denied for function start_quiz');
reset role;

-- 3. A free user: only free questions, no answer keys, daily limit across attempts.
select set_config('request.jwt.claim.sub', :'free', false);
set role authenticated;
select t.ok((select count(*) from public.questions) = 0, 'student cannot read questions table');
create temp table m0 as select public.start_quiz('zz', 'mock', 5) as r;
select t.ok((select jsonb_array_length(r->'questions') from m0) = 22, 'free mock: format asks 20 Maths + 10 Physics, only 12 + 10 free exist');
select t.ok((select (r->>'duration_sec')::int from m0) = 2640, 'mock time scaled: 22 of 30 questions of a 60 minute paper');
select public.submit_attempt((select (r->>'attempt_id')::uuid from m0),
  (select jsonb_agg(jsonb_build_object('question_id', e->>'id', 'chosen', 3)) from m0, jsonb_array_elements(r->'questions') e));
select t.expect_error($$select public.start_quiz('zz', 'mock', 5)$$, 'premium_required');
select t.expect_error($$select public.start_quiz('yy', 'practice', 5)$$, 'premium_required');
create temp table q1 as select public.start_quiz('zz', 'practice', 15) as r;
select t.ok((select jsonb_array_length(r->'questions') from q1) = 15, 'free user got 15 questions');
select t.ok((select (r->>'remaining_today')::int from q1) = 5, 'remaining today is 5');
select t.ok(not exists (select 1 from q1, jsonb_array_elements(r->'questions') e where e ? 'correct'), 'no answer key sent');
select t.ok(not exists (select 1 from q1, jsonb_array_elements(r->'questions') e where e->>'body' like 'Premium%'), 'free user gets only free questions');
create temp table q2 as select public.start_quiz('zz', 'practice', 10) as r;
select t.ok((select jsonb_array_length(r->'questions') from q2) = 5, 'second quiz capped at the 5 left');
select t.expect_error($$select public.start_quiz('zz', 'practice', 1)$$, 'daily_limit');
select t.ok((select (public.my_daily_usage()->>'used')::int) = 20, 'daily usage shows 20 used');


-- 4. Submitting: score, results with answers, no double submit.
create temp table s1 as
select public.submit_attempt((select (r->>'attempt_id')::uuid from q1),
  (select jsonb_agg(jsonb_build_object('question_id', e->>'id', 'chosen', case when n <= 10 then 0 else 2 end))
     from q1, jsonb_array_elements(r->'questions') with ordinality as x(e, n))) as r;
select t.ok((select (r->>'score')::int from s1) = 10, 'score counts correct answers');
select t.ok((select (r->>'total')::int from s1) = 15, 'total is the number of questions');
select t.ok((select r->'results'->0 ? 'explanation' from s1), 'results include explanations');
select t.expect_error(format($$select public.submit_attempt(%L, '[]')$$, (select r->>'attempt_id' from q1)), 'already_submitted');
select t.ok((select count(*) from public.my_mistakes()) = 15, '25 questions seen, latest answer right for 10');
select t.ok(public.my_streak() = 1, 'streak of one day');
select public.report_question((select (r->'questions'->0->>'id')::uuid from q1), 'The answer key looks wrong');
select t.expect_error(format($$select public.report_question(%L, 'x')$$, (select r->'questions'->0->>'id' from q1)), 'bad_reason');
select t.ok((select sum(answered) from public.my_subject_stats()) = 37, 'subject stats count mock and practice answers');
-- Practice: check one answer at once; the first answer counts; submit keeps it.
create temp table pa as select public.answer_practice((select (r->>'attempt_id')::uuid from q2), (select (r->'questions'->0->>'id')::uuid from q2), 0) as r;
select t.ok((select (r->>'is_correct')::boolean and r ? 'explanation' from pa), 'practice answer checked straight away');
select t.ok((select (public.answer_practice((select (r->>'attempt_id')::uuid from q2), (select (r->'questions'->0->>'id')::uuid from q2), 3)->>'chosen')::int) = 0, 'first answer counts');
select t.expect_error(format($$select public.answer_practice(%L, %L, 1)$$, (select r->>'attempt_id' from m0), (select r->'questions'->0->>'id' from m0)), 'bad_mode');
create temp table s2 as select public.submit_attempt((select (r->>'attempt_id')::uuid from q2),
  (select jsonb_agg(jsonb_build_object('question_id', e->>'id', 'chosen', 3)) from q2, jsonb_array_elements(r->'questions') e)) as r;
select t.ok((select (r->>'score')::int from s2) = 1, 'checked practice answer kept at submit');
-- Cannot write attempts directly or change own role.
select t.expect_error($$insert into public.quiz_attempts(user_id, test_id, mode, question_ids) values (auth.uid(), 'zz', 'practice', '{}')$$, 'permission denied for table quiz_attempts');
select t.expect_error($$update public.profiles set role = 'admin' where id = auth.uid()$$, 'permission denied for table profiles');
update public.profiles set city = 'Lahore' where id = auth.uid();
select t.ok((select city from public.profiles where id = auth.uid()) = 'Lahore', 'student updates own city');
reset role;

-- 5. Another user cannot submit the free user's attempt or see it.
select set_config('request.jwt.claim.sub', :'paid', false);
set role authenticated;
select t.expect_error(format($$select public.submit_attempt(%L, '[]')$$, (select r->>'attempt_id' from q2)), 'not_found');
select t.ok((select count(*) from public.quiz_attempts) = 0, 'cannot see other users attempts');

-- 6. Payments: submit, duplicate, non-admin cannot review.
select t.ok(not public.is_premium(), 'not premium before paying');
create temp table p1 as select public.submit_payment('tone', 'easypaisa', ' txn 001 ', '03001234567', 'zz') as id;
select t.ok((select txn_ref from public.payments where id = (select id from p1)) = 'TXN001', 'transaction ID tidied');
select t.ok((select reference_code from public.payments where id = (select id from p1)) like 'TTC-_____', 'reference code saved');
select t.expect_error($$select public.submit_payment('t30', 'jazzcash', 'TXN001', '03001234567')$$, 'duplicate_txn');
select t.expect_error($$select public.submit_payment('nope', 'jazzcash', 'TXN-002', '03001234567')$$, 'bad_plan');
select t.expect_error($$select public.submit_payment('t30', 'paypal', 'TXN-003', '03001234567')$$, 'bad_method');
select t.expect_error($$select public.submit_payment('tone', 'raast', 'TXN-006', '03001234567')$$, 'bad_test');
select t.expect_error($$select public.submit_payment('tone', 'raast', 'TXN-006', '03001234567', 'yy')$$, 'bad_test');
select t.expect_error($$select public.submit_payment('t30', 'raast', 'TXN-006', '')$$, 'bad_sender');
select t.expect_error($$select public.submit_payment('t30', 'raast', 'TXN-006', '03001234567', null, 'someone-else/x.png')$$, 'bad_screenshot');
select t.ok((select amount_pkr from public.payments where id = (select id from p1)) = 300, 'amount taken from the plan');
select t.expect_error(format($$select public.review_payment(%L, true)$$, (select id from p1)), 'forbidden');
reset role;

-- 7. Admin approves: subscription created, premium works, approving twice fails.
select set_config('request.jwt.claim.sub', :'admin', false);
set role authenticated;
select public.review_payment((select id from p1), true, 'Checked in Easypaisa');
select t.expect_error(format($$select public.review_payment(%L, true)$$, (select id from p1)), 'not_pending');
select t.ok((select count(*) from public.entitlements where user_id = :'paid') = 1, 'one pass');
select t.ok((select test_ids from public.entitlements where user_id = :'paid') = '{zz}', 'single-test pass covers the chosen test');
select t.ok((select count(*) from public.question_reports) = 1, 'admin sees the error report');
select t.ok((select count(*) from public.questions where test_id = 'zz') = 35, 'admin can read questions');
reset role;

select set_config('request.jwt.claim.sub', :'paid', false);
set role authenticated;
select t.ok(public.is_premium() and public.has_access('zz') and not public.has_access('yy'), 'pass covers only its test');
create temp table q3 as select public.start_quiz('zz', 'practice', 35) as r;
select t.ok((select jsonb_array_length(r->'questions') from q3) = 35, 'premium gets the whole bank');
select t.ok((select r->'remaining_today' from q3) = 'null'::jsonb, 'premium has no daily limit');
create temp table m1 as select public.start_quiz('zz', 'mock', 0) as r;
select t.ok((select jsonb_array_length(r->'questions') from m1) = 30, 'mock follows the format: 20 Maths + 10 Physics');
select t.ok((select (r->>'duration_sec')::int from m1) = 3600, 'full mock gets the full 60 minutes');
-- Mock rank: the free student's mock (all wrong) is below this one (half right).
create temp table mr as select public.submit_attempt((select (r->>'attempt_id')::uuid from m1),
   (select jsonb_agg(jsonb_build_object('question_id', e->>'id', 'chosen',
       case when n % 2 = 0 then (case when e->>'body' like 'Premium%' then 1 else 0 end) else 3 end))
    from m1, jsonb_array_elements(r->'questions') with ordinality as x(e, n))) as r;
select t.ok((select (r->>'score')::int from mr) = 15, 'half right in the mock');
select t.ok((select r->>'rank' = '1' and r->>'ranked_students' = '2' and r->>'percentile' = '100' from mr), 'better mock ranks first, top percentile');
create temp table p2 as select public.submit_payment('tone', 'bank', 'TXN-004', 'Meezan 0123', 'zz') as id;
reset role;

-- 8. A second approval while active extends from the current end date.
select set_config('request.jwt.claim.sub', :'admin', false);
set role authenticated;
select public.review_payment((select id from p2), true);
reset role;
select t.ok((select max(ends_at) - min(starts_at) from public.entitlements where user_id = :'paid') between interval '59 days 23 hours' and interval '60 days 1 hour', 'second plan extends the first');
select set_config('request.jwt.claim.sub', :'admin', false);
set role authenticated;
select public.refund_payment((select id from p2), 'Refund within 7 days');
select t.expect_error(format($$select public.refund_payment(%L)$$, (select id from p2)), 'not_approved');
reset role;
select t.ok((select ends_at <= now() from public.entitlements where payment_id = (select id from p2)), 'refund ends that pass');

-- 9. Rejected payments create nothing; expired plans stop premium.
select set_config('request.jwt.claim.sub', :'free', false);
set role authenticated;
create temp table p3 as select public.submit_payment('t30', 'jazzcash', 'TXN-005', '03211234567') as id;
reset role;
select set_config('request.jwt.claim.sub', :'admin', false);
set role authenticated;
select public.review_payment((select id from p3), false, 'No such transaction');
reset role;
select t.ok((select status from public.payments where id = (select id from p3)) = 'rejected', 'payment rejected');
select t.ok((select count(*) from public.entitlements where user_id = :'free') = 0, 'rejection creates no pass');
update public.entitlements set starts_at = now() - interval '40 days', ends_at = now() - interval '1 second' where user_id = :'paid';
select set_config('request.jwt.claim.sub', :'paid', false);
set role authenticated;
select t.ok(not public.is_premium(), 'expired plan is not premium');
reset role;

-- 10. Question of the day is public and free; anyone can send a contact message.
set role anon;
select public.send_contact_message('Ali', 'ali@example.com', 'When is NET-3 this year?');
select t.expect_error($$select public.send_contact_message('Ali', 'not-an-email', 'When is NET-3 this year?')$$, 'bad_email');
select t.expect_error($$select count(*) from public.contact_messages$$, 'permission denied for table contact_messages');
select t.ok((select public.question_of_the_day() ? 'correct'), 'question of the day has its answer');
reset role;

\echo 'rules_test: all checks passed'
