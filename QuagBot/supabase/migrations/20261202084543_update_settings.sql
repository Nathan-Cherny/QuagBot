create or replace function public.update_global_quota_settings(
  p_classroom_id uuid,
  p_daily_limit integer,
  p_dates_till_reset integer,
  p_automaticreset boolean,
  p_warning_threshold integer,
  p_warningreset integer,
  p_deadlock_flag boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.classrooms c
    join public.profiles p on p.id = auth.uid()
    where c.id = p_classroom_id
      and c.owner_id = auth.uid()
      and p.role = 'teacher'
  ) then
    raise exception 'Unable to edit this classroom';
  end if;

  update public.profiles
  set
    daily_limit = greatest(0, p_daily_limit),
    remaining_messages = greatest(0, p_daily_limit),
    dates_till_reset = p_dates_till_reset,
    automaticreset = p_automaticreset,
    warning_threshold = p_warning_threshold,
    warningreset = p_warningreset,
    deadlock_flag = p_deadlock_flag
  where role = 'student'
    and id in (
      select user_id
      from public.classroom_members
      where class_id = p_classroom_id
    );

  update public.profiles
  set
    daily_limit = greatest(0, p_daily_limit),
    dates_till_reset = p_dates_till_reset,
    automaticreset = p_automaticreset,
    warning_threshold = p_warning_threshold,
    warningreset = p_warningreset,
    deadlock_flag = p_deadlock_flag
  where id = auth.uid();
end;
$$;

revoke all on function public.update_global_quota_settings(uuid, integer, integer, boolean, integer, integer, boolean) from public, anon;
grant execute on function public.update_global_quota_settings(uuid, integer, integer, boolean, integer, integer, boolean) to authenticated;