-- Hardening. Row-level security already stops students changing anything they should not; this also
-- takes away table permissions the app never uses, so one wrong policy cannot open a door.

-- Visitors who are not signed in only ever read tables. (The contact form goes through a function.)
revoke insert, update, delete, truncate, references, trigger on all tables in schema public from anon;
revoke truncate, references, trigger on all tables in schema public from authenticated;
alter default privileges in schema public revoke insert, update, delete, truncate, references, trigger on tables from anon;
alter default privileges in schema public revoke truncate, references, trigger on tables from authenticated;

alter function public.review_days(int) set search_path = '';

-- The contact form also gets a limit for everyone together: a spammer can invent new email
-- addresses, but cannot fill the database.
create or replace function public.send_contact_message(p_name text, p_email text, p_message text) returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  n text := btrim(coalesce(p_name, ''));
  e text := lower(btrim(coalesce(p_email, '')));
  m text := btrim(coalesce(p_message, ''));
begin
  if length(n) < 2 or length(n) > 100 then raise exception 'bad_name'; end if;
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(e) > 200 then raise exception 'bad_email'; end if;
  if length(m) < 10 or length(m) > 3000 then raise exception 'bad_message'; end if;
  if (select count(*) from public.contact_messages where email = e and created_at > now() - interval '1 hour') >= 5
    or (select count(*) from public.contact_messages where created_at > now() - interval '1 hour') >= 100 then
    raise exception 'too_many_messages';
  end if;
  insert into public.contact_messages(user_id, name, email, message) values (auth.uid(), n, e, m);
end $$;
