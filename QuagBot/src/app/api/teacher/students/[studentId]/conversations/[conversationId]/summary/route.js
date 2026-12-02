import { NextResponse } from 'next/server';
import { authenticatedRoute } from '@/lib/ai-route';
import { AIError, askAIOnce, listAIMessages } from '@/lib/ai-backend.mjs';
import { buildSummaryRequest } from '@/lib/conversationSummary.mjs';
import { assertTeacherCanView } from '@/lib/teacherAccess';
import { getClassConversationIds } from '@/lib/class-chat.mjs';

const HEADERS = { 'Cache-Control': 'private, no-store' };

// POST because each call makes a paid AI request. Teachers only ever receive the summary:
// the student's messages are read and summarized on the server and are not returned.
export const POST = authenticatedRoute(async (request, _body, teacherId, context, supabase) => {
  const { studentId, conversationId } = await context.params;
  const classId = new URL(request.url).searchParams.get('classId');
  await assertTeacherCanView(supabase, studentId, classId);

  if (typeof conversationId !== 'string' || !/^[a-z0-9_-]{1,200}$/i.test(conversationId)) {
    throw new AIError('A valid conversation ID is required.', 400);
  }

  const allowed = await getClassConversationIds(supabase, { classId, studentId });
  if (!allowed.has(conversationId)) throw new AIError('Class conversation not found.', 404);
  const records = await listAIMessages({ userId: studentId, conversationId, signal: request.signal });
  const summaryRequest = buildSummaryRequest(records);
  if (!summaryRequest) return NextResponse.json({ summary: null }, { headers: HEADERS });

  const { reply } = await askAIOnce({
    userId: teacherId,
    title: 'Conversation summary (temporary)',
    message: summaryRequest.message,
    signal: request.signal,
  });
  return NextResponse.json({ summary: reply, truncated: summaryRequest.truncated }, { headers: HEADERS });
}, { parseBody: false });
