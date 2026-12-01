
create or replace function public.my_class_students()
returns table (class_id uuid, class_name text, student_id uuid, student_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select cl.id, cl.name, p.id, p.display_name
  from public.classrooms cl
  join public.classroom_members m on m.class_id = cl.id
  join public.profiles p on p.id = m.user_id
  where cl.owner_id = auth.uid()
  order by cl.name, p.display_name;
$$;

create or replace function public.teacher_can_view(student uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.classroom_members m
    join public.classrooms cl on cl.id = m.class_id
    where m.user_id = student
      and cl.owner_id = auth.uid()
  );
$$;

revoke all on function public.my_class_students() from public, anon;
revoke all on function public.teacher_can_view(uuid) from public, anon;
grant execute on function public.my_class_students() to authenticated;
grant execute on function public.teacher_can_view(uuid) to authenticated;