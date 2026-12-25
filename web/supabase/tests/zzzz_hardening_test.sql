-- Table permissions and the contact form's overall limit. Uses t.ok from rules_test.sql.
\set ON_ERROR_STOP 1
reset role;
select t.ok(not exists (select 1 from information_schema.role_table_grants where table_schema = 'public' and grantee = 'anon' and privilege_type <> 'SELECT'), 'visitors can only read tables');
select t.ok(not exists (select 1 from information_schema.role_table_grants where table_schema = 'public' and grantee = 'authenticated' and privilege_type in ('TRUNCATE', 'TRIGGER', 'REFERENCES')), 'accounts cannot empty tables');
select t.ok(not exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proconfig is null and p.prokind = 'f'), 'every function has a fixed search path');
delete from public.contact_messages;
insert into public.contact_messages(name, email, message) select 'Spammer', 'x' || g || '@example.com', 'buy my things now' from generate_series(1, 99) g;
set role anon;
select public.send_contact_message('Ali', 'ali@example.com', 'When does ECAT open?');
select t.expect_error($$select public.send_contact_message('Sara', 'sara@example.com', 'When does NET open?')$$, 'too_many_messages');
reset role;
delete from public.contact_messages;
\echo 'zzzz_hardening_test: all checks passed'
