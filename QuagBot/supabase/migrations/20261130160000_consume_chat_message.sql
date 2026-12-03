-- Charge one message atomically, using the same UTC day across sessions.
create or replace function public.consume_chat_message()
returns table (
  remaining integer,
  warning_flag boolean,
  deadlock_flag boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  account uuid := auth.uid();
  today date := (now() at time zone 'UTC')::date;
  v_remaining integer;
  last_day date;
  numDays integer;
  reset_date date;
  daily integer;
  warning_rate integer;
  warningReset integer;
  autoreset boolean;
  warning boolean;
  sflag boolean;
  deadlock boolean;
begin
  select p.remaining_messages, p.last_message_at::date, p.dates_till_reset, p.last_reset_date::date, p.daily_limit, p.automaticreset , p.warning_flag, p.warning_threshold, p.deadlock_flag, p.warningReset, p.show_flag
  into v_remaining, last_day, numDays, reset_date, daily, autoreset, warning, warning_rate, deadlock, warningReset, sflag
  from public.profiles p where p.id = account
  for update;

  if not found then return; end if;

  if reset_date is null or (today - reset_date >= warningReset) then
      warning := false;
      sflag := false;
    end if;

  if reset_date is null or (today - reset_date >= numDays and autoreset is TRUE) then
    v_remaining := daily;
    reset_date := today;
  end if;

  if v_remaining <= 0 and deadlock is true then 
    return query select -1, warning, deadlock;
    return;
  end if;

  if v_remaining <= warning_rate and warning is false then
    warning := true;
    sflag := true;
  end if;

  update public.profiles
  set remaining_messages = greatest(v_remaining - 1, 0), last_message_at = today, last_reset_date = reset_date, warning_flag = warning, show_flag = sflag
  where id = account;

  return query select greatest(v_remaining - 1, 0), warning, deadlock;
end;
$$;

revoke all on function public.consume_chat_message() from public, anon;
grant execute on function public.consume_chat_message() to authenticated;
