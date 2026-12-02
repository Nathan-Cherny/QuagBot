import { NextResponse } from 'next/server';
import { authenticatedRoute } from '@/lib/ai-route';
import { listAIConversations } from '@/lib/ai-backend.mjs';
import { addConversationClasses, createScopedConversation } from '@/lib/class-chat.mjs';

export const POST = authenticatedRoute(async (request, body, userId, _context, supabase) => {
  const title = typeof body.title === 'string' && body.title.trim() ? body.title.trim().slice(0, 200) : 'New chat';
  const conversation = await createScopedConversation(supabase, { userId, classId: body.classId, title, signal: request.signal });
  return NextResponse.json(conversation, { status: 201 });
});

export const GET = authenticatedRoute(async (request, _body, _userId, context, supabase) => {
  const { userId } = await context.params;
  const conversations = await listAIConversations({ userId, signal: request.signal });
  return NextResponse.json(await addConversationClasses(supabase, userId, conversations), { headers: { 'Cache-Control': 'private, no-store' } });
});
