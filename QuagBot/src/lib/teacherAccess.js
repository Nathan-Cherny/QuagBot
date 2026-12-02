import { AIError } from './ai-backend.mjs';
import { validateClassId } from './class-chat.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function assertTeacherCanView(supabase, studentId, classId) {
  validateClassId(classId);
  if (typeof studentId !== 'string' || !UUID.test(studentId)) {
    throw new AIError('A valid student ID is required.', 400);
  }
  const { data, error } = await supabase.rpc('teacher_can_view', { student: studentId });
  if (error) throw new AIError('Could not check access to this student.', 500);
  if (!data) throw new AIError('You can only view students in your classrooms.', 403);
  const { data: owner, error: ownerError } = await supabase.rpc('is_classroom_owner', { classroom_id: classId });
  if (ownerError) throw new AIError('Could not check classroom access.', 503);
  if (!owner) throw new AIError('Classroom not found.', 404);
  const { data: member, error: memberError } = await supabase.from('classroom_members')
    .select('user_id').eq('class_id', classId).eq('user_id', studentId).maybeSingle();
  if (memberError) throw new AIError('Could not check classroom membership.', 503);
  if (!member) throw new AIError('Student not found in this classroom.', 404);
}
