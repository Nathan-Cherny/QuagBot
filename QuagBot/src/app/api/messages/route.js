import { isDocumentId, pdfCitationsEnabled } from '@/lib/pdfCitations.mjs';
import { NextResponse } from 'next/server';
import { authenticatedRoute } from '@/lib/ai-route';
import { AIError, MAX_MESSAGE_LENGTH, sendAIMessage } from '@/lib/ai-backend.mjs';

export const POST = authenticatedRoute(async (request, body, userId, _context, supabase) => {
  if (typeof body.conversationId !== 'string' || !body.conversationId.trim() || body.conversationId.length > 200) {
    throw new AIError('A valid conversation ID is required.', 400);
  }
  if (typeof body.message !== 'string' || !body.message.trim() || body.message.length > MAX_MESSAGE_LENGTH) {
    throw new AIError(`Enter a question between 1 and ${MAX_MESSAGE_LENGTH} characters.`, 400);
  }
  if (body.documentId !== undefined) {
    if (!isDocumentId(body.documentId)) throw new AIError("Select a valid PDF.", 400);
    if (!pdfCitationsEnabled) throw new AIError("PDF-specific answers are currently unavailable.", 400);
  }
  const options = {
    userId,
    conversationId: body.conversationId,
    message: body.message.trim(),
    documentId: body.documentId,
    signal: request.signal,
  };

  console.log(JSON.stringify(options))

  const { data, error: quotaError } = await supabase.rpc('consume_chat_message').single();

  console.log(`${JSON.stringify(data)}\n\n${JSON.stringify(quotaError)}`)
  
  // Keep deployments without the quota migration compatible during rollout.
  if (quotaError && quotaError.code !== 'PGRST202') {
    throw new AIError('Could not check your message limit. Please try again.', 503);
  }

  const { remaining, warning_flag, deadlock_flag } = data;

  if (remaining === -1 && deadlock_flag) {
    return NextResponse.json({
      error: 'You’ve used all messages for today set by the teacher.  Limit will reset based on the time the Teacher sets.',
      code: 'DAILY_MESSAGE_LIMIT',
    }, { status: 429, headers: { 'Cache-Control': 'private, no-store' } });
  }

  const response = request.headers.get('accept') === 'application/x-ndjson'
    ? streamReply(options)
    : NextResponse.json(await sendAIMessage(options));
  
  //This is not tested and has the possibility to not work
  if (warning_flag) {
    response.headers.set('X-QuagBot-Message-Warning', 'true');
  }
  return response;
});

function streamReply(options) {
  const abort = new AbortController();
  const signal = AbortSignal.any([options.signal, abort.signal]);
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      const emit = (event) => {
        if (!signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(event) + '\n'));
      };
      async function forwardReply() {
        try {
          const result = await sendAIMessage({ ...options, signal, onUpdate: (event) => {
            if (!options.documentId || event.type !== 'delta') emit(event);
          } });
          emit({ type: 'completed', ...result });
        } catch (error) {
          const known = error instanceof AIError;
          emit({
            type: 'error',
            error: known ? error.message : 'The AI request failed. Please try again.',
            status: known ? error.status : 500,
            retryAfter: known ? error.retryAfter : null,
          });
        } finally {
          if (!abort.signal.aborted) controller.close();
        }
      }
      void forwardReply();
    },
    cancel() {
      abort.abort();
    },
  });
  return new Response(stream, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'private, no-store, no-transform',
      'X-Accel-Buffering': 'no',
    },
  });
}
