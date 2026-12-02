import { NextResponse } from 'next/server';
import { authenticatedRoute } from '@/lib/ai-route';
import { listClassConversations } from '@/lib/class-chat.mjs';
import { assertTeacherCanView } from '@/lib/teacherAccess';


export const GET = authenticatedRoute(async (request, _body, _teacherId, context, supabase) => {
  const { studentId } = await context.params;
  const classId = new URL(request.url).searchParams.get('classId');
  await assertTeacherCanView(supabase, studentId, classId);

  const conversations = await listClassConversations(supabase, { classId, studentId, signal: request.signal });
  return NextResponse.json(conversations, { headers: { 'Cache-Control': 'private, no-store' } });
});
