create or replace function public.my_joined_classrooms()
returns table (class_id uuid, class_name text, teacher_name text)
language sql
security definer
set search_path = ''
as $$
  select cl.id, cl.name, p.display_name
  from public.classroom_members m
  join public.classrooms cl on cl.id = m.class_id
  join public.profiles p on p.id = cl.owner_id
  where m.user_id = auth.uid();
$$;

revoke all on function public.my_joined_classrooms() from public, anon;
grant execute on function public.my_joined_classrooms() to authenticated;