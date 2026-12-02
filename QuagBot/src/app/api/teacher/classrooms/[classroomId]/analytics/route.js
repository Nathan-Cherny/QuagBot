import { NextResponse } from 'next/server';
import { authenticatedRoute } from '@/lib/ai-route';
import { AIError, listAIMessages } from '@/lib/ai-backend.mjs';
import { listClassConversations } from '@/lib/class-chat.mjs';
import { buildClassroomAnalytics, collectStudentActivity, mapLimit } from '@/lib/classroomAnalytics.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Stop starting new students after this long, so a very large class returns partial data
// (flagged per student) instead of timing out with nothing.
const LOAD_BUDGET_MS = 45_000;

export const maxDuration = 60;

// Daily message and practice exam counts for a classroom, per student. Teachers only ever
// receive counts: student messages are read on the server to be counted and are not returned.
export const GET = authenticatedRoute(async (request, _body, teacherId, context, supabase) => {
  const { classroomId } = await context.params;
  if (typeof classroomId !== 'string' || !UUID.test(classroomId)) {
    throw new AIError('A valid classroom ID is required.', 400);
  }

  const { data: classroom, error } = await supabase.from('classrooms').select('id')
    .eq('id', classroomId).eq('owner_id', teacherId).maybeSingle();
  if (error) throw new AIError('Could not load this classroom.', 500);
  if (!classroom) throw new AIError('Classroom not found.', 404);

  const { data: roster, error: rosterError } = await supabase.rpc('classroom_roster', { classroom_id: classroomId });
  if (rosterError) throw new AIError('Could not load the classroom roster.', 500);

  const now = Date.now();
  const signal = request.signal;
  const students = await mapLimit(roster ?? [], 3, async ({ student_id: id, display_name: name }) => {
    if (Date.now() - now > LOAD_BUDGET_MS) return { id, name, activity: null };
    try {
      const activity = await collectStudentActivity({
        now,
        listConversations: () => listClassConversations(supabase, { classId: classroomId, studentId: id, signal }),
        listMessages: (conversationId) => listAIMessages({ userId: id, conversationId, signal }),
      });
      return { id, name, activity };
    } catch (failure) {
      if (signal?.aborted) throw failure;
      // One student's history failing to load should not hide the rest of the class.
      return { id, name, activity: null };
    }
  });

  const timeZone = new URL(request.url).searchParams.get('tz');
  return NextResponse.json(buildClassroomAnalytics({ students, now, timeZone }), {
    headers: { 'Cache-Control': 'private, no-store' },
  });
});
