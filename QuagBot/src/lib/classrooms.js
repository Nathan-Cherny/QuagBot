import { createClient } from '@/lib/supabase/client';

async function dataFrom(query) {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}

export function listClassrooms(teacher, userId) {
  let query = createClient().from('classrooms').select(teacher ? 'id,name,join_code' : 'id,name');
  if (teacher) query = query.eq('owner_id', userId);
  return dataFrom(query.order('created_at', { ascending: false }));
}

export function createClassroom(name, userId) {
  return dataFrom(createClient().from('classrooms').insert({ name, owner_id: userId })
    .select('id,name,join_code').single());
}

export function joinClassroom(code) {
  return dataFrom(createClient().rpc('join_classroom', { code }));
}

export function listClassroomRoster(classroomId) {
  return dataFrom(createClient().rpc('classroom_roster', { classroom_id: classroomId }));
}
