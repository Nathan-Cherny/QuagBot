-- Charge one message atomically, using the same UTC day across sessions.
create or replace function public.consume_chat_message()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  account uuid := auth.uid();
  today date := (now() at time zone 'UTC')::date;
  remaining integer;
  last_day date;
begin
  select p.remaining_messages, p.last_message_at::date into remaining, last_day
  from public.profiles p where p.id = account
  for update;

  if not found then return null; end if;
  if last_day is distinct from today then remaining := 50; end if;
  if remaining <= 0 then return -1; end if;

  update public.profiles
  set remaining_messages = remaining - 1, last_message_at = today
  where id = account;

  return remaining - 1;
end;
$$;

revoke all on function public.consume_chat_message() from public, anon;
grant execute on function public.consume_chat_message() to authenticated;
