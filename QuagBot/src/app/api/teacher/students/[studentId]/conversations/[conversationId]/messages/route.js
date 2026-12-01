import { NextResponse } from 'next/server';
import { authenticatedRoute } from '@/lib/ai-route';
import { AIError, listAIMessages } from '@/lib/ai-backend.mjs';
import { assertTeacherCanView } from '@/lib/teacherAccess';


export const GET = authenticatedRoute(async (request, _body, _teacherId, context, supabase) => {
  const { studentId, conversationId } = await context.params;
  await assertTeacherCanView(supabase, studentId);

  if (typeof conversationId !== 'string' || !/^[a-z0-9_-]{1,200}$/i.test(conversationId)) {
    throw new AIError('A valid conversation ID is required.', 400);
  }

  const messages = await listAIMessages({ userId: studentId, conversationId, signal: request.signal });
  return NextResponse.json(messages, { headers: { 'Cache-Control': 'private, no-store' } });
});