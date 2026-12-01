import { AIError } from './ai-backend.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function assertTeacherCanView(supabase, studentId) {
  if (typeof studentId !== 'string' || !UUID.test(studentId)) {
    throw new AIError('A valid student ID is required.', 400);
  }
  const { data, error } = await supabase.rpc('teacher_can_view', { student: studentId });
  if (error) throw new AIError('Could not check access to this student.', 500);
  if (!data) throw new AIError('You can only view students in your classrooms.', 403);
}