import { NextResponse } from 'next/server';
import { authenticatedRoute } from '@/lib/ai-route';
import { listAIConversations } from '@/lib/ai-backend.mjs';
import { assertTeacherCanView } from '@/lib/teacherAccess';


export const GET = authenticatedRoute(async (request, _body, _teacherId, context, supabase) => {
  const { studentId } = await context.params;
  await assertTeacherCanView(supabase, studentId);

  const conversations = await listAIConversations({ userId: studentId, signal: request.signal });
  return NextResponse.json(conversations, { headers: { 'Cache-Control': 'private, no-store' } });
});