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
    from public.profiles
    WHERE id = p_classroom_id AND teacher_id = auth.uid()
      and role = 'teacher'
  ) then
    raise exception 'Unable to edit this classroom';
  end if;

  update public.profiles
  set
    daily_limit = p_daily_limit,
    remaining_messages = p_daily_limit,
    dates_till_reset = p_dates_till_reset,
    automaticreset = p_automaticreset,
    warning_threshold = p_warning_threshold,
    warningreset = p_warningreset,
    deadlock_flag = p_deadlock_flag
  Where id in (
    SELECT student_id
    FROM classroom_members
    WHERE classroom_id = p_classroom_id
  );
end;
$$;

revoke all on function public.update_global_quota_settings(integer, integer, boolean, integer, integer, boolean, boolean) from public, anon;
grant execute on function public.update_global_quota_settings(integer, integer, boolean, integer, integer, boolean, boolean) to authenticated;