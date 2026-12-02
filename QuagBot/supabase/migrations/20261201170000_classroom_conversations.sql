-- AI Infra stores transcripts. These immutable links control teacher visibility.
-- Conversations without a link, including existing chats, are Personal.
create table public.classroom_conversations (
  student_id uuid not null references public.profiles(id) on delete cascade,
  conversation_id text not null check (char_length(conversation_id) between 1 and 200),
  class_id uuid not null references public.classrooms(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (student_id, conversation_id)
);

create index classroom_conversations_class_student_idx
  on public.classroom_conversations (class_id, student_id);

alter table public.classroom_conversations enable row level security;
revoke all on public.classroom_conversations from public, anon, authenticated;
grant select on public.classroom_conversations to authenticated;
grant insert (student_id, conversation_id, class_id) on public.classroom_conversations to authenticated;

create policy "students read their conversation classes" on public.classroom_conversations
  for select to authenticated using (student_id = (select auth.uid()));

create policy "members create class conversations" on public.classroom_conversations
  for insert to authenticated with check (
    student_id = (select auth.uid())
    and exists (
      select 1 from public.classroom_members m
      where m.class_id = classroom_conversations.class_id
        and m.user_id = (select auth.uid())
    )
  );

create policy "teachers read current students class conversations" on public.classroom_conversations
  for select to authenticated using (
    public.is_classroom_owner(class_id)
    and exists (
      select 1 from public.classroom_members m
      where m.class_id = classroom_conversations.class_id
        and m.user_id = classroom_conversations.student_id
    )
  );
