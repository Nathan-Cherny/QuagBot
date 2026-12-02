# QuagBot local development

Use Node.js 22.15+ and run these commands from this directory:

```bash
npm ci
cp .env.example .env.local
npm run dev
```

If `.env.local` already exists, retain its Supabase values and add:

```dotenv
AI_API_URL=https://runberry-694004167309.us-east4.run.app
```

`AI_API_URL` is server-only. The adapter also accepts the older `NEXT_PUBLIC_API_URL`
for compatibility. Restart Next.js after changing environment variables. Sign in at
http://localhost:3000 using a Supabase account.

## AI request flow

The first question creates a backend conversation, then sends the question to
`/chat`. The Next.js routes verify the Supabase session and forward its user
ID as `X-User-ID`. They never trust a user ID supplied by the browser. Conversation
creation configures the Revolutionary War instructions through AI Infra's
`PUT /me/system-prompt` endpoint rather than adding them to every user message.

The server forwards SSE progress and answer deltas to the browser, where the
reply appears as Markdown while it is written. The completed event supplies the
answer saved in chat history. Backend calls have a 60-second timeout and a 2 MiB
response limit. Switching chats cancels the browser request and prevents late
answers from appearing in another chat.

## Synced history with a browser cache

After sign-in, the page loads the per-account browser cache immediately and merges
`GET /conversations` into it. Opening an AI-backed chat fetches
`GET /conversations/{id}/messages` while cached messages remain visible. Only
education conversations are listed. The catalog syncs automatically after sign-in and when the window regains focus; messages refresh when a conversation
is opened. There are no manual sync or refresh controls.

Sync preserves local chat IDs, renamed titles, unsent questions, fallback answers,
and local practice chats. Matching remote turns are reconciled in sequence without
repeating the visible question; app-generated explanation prefixes are removed
from questions restored on another device. Generated prompts/raw replies are kept
as matching metadata in the local cache for newly sent turns, not in public shares.
Failed/pending remote assistant output is not rendered as a completed answer.
Opening a conversation with a pending reply starts automatic status checks.
A pending request at least five minutes old allows a follow-up.
A follow-up to a chat with a missing server conversation reconnects the same
browser history entry and includes recent saved turns as context.

Network failures retain cached conversations and show a status message. Switching
chats or accounts cancels outstanding reads, and late results are ignored. New
questions are disabled while the selected chat's messages are being restored.

Renames are saved in the browser. Deleting a server-backed conversation
permanently removes the conversation, messages, and account-based sharing on
AI Infra. On another browser, the next sync removes a cached chat when it is
missing from the catalog and its message endpoint returns 404. Conversations
saved only in the browser are deleted locally. Public
snapshot links contain their own copy, so deleting a conversation leaves those
links accessible. Local fallback answers, unsent questions, and
practice-only chats are not uploaded by history synchronization; only messages
already stored by AI Infra can be restored on another device. Cached history and
appearance preferences remain in user-scoped localStorage. A damaged cache is
not overwritten; conversations can still be loaded into memory from the backend.

## Teacher dashboard summaries

Teachers see an AI summary of each student chat, not the student's messages. Clicking a
chat calls `POST /api/teacher/students/{studentId}/conversations/{conversationId}/summary`.
The route checks `teacher_can_view`, reads the saved messages on the server, and builds one
request from them (`src/lib/conversationSummary.mjs`): student and bot turns are shortened and
passed as quoted JSON, and the bot is told to summarize without quoting. Only the summary is
returned to the browser; no teacher route returns raw student messages.

The request runs in a temporary conversation owned by the **teacher**, which is deleted
afterwards, so it never appears in the student's chat history or counts toward their limit.
It does not use the teacher's daily `consume_chat_message` quota. Chats too long for one
request are summarized from their most recent turns. The dashboard keeps summaries in memory
per chat version, so reopening an unchanged chat makes no new AI request.

## Documents

Upload a PDF from the chat composer or **Account → Documents**. The upload
dialog shows the processing result, and uploading from Documents refreshes
the list. The list also checks automatically while a document is processing.
**Ask in chat** drafts a question about the filename for you to
edit and send.

## Checks

```bash
npm test
npm run lint
npm run build
```

`npm test` uses a temporary local HTTP server, not the live AI service. It covers
conversation creation and retry, system prompt setup, follow-up identity, SSE
heartbeats and errors, malformed/empty answers, response limits, timeout, and cancellation.

For an explicit live check:

```bash
npm run test:ai
```

This reads `.env.local`, creates a uniquely identified test user/conversation, and
sends two real AI requests, then verifies saved conversations/messages and user separation. It tests the server adapter against AI Infra, without
signing in through Supabase. Test data remains on the backend. It does not prove a
browser session works; complete the signed-in walkthrough below as well.

## Signed-in local walkthrough

1. Sign in, send a Revolutionary War question, and confirm a real answer appears.
2. Ask a follow-up referring to the previous answer.
3. Start a new chat, ask another question, then reopen the first chat and continue it.
4. Reload and confirm saved chats and backend IDs are retained.
5. Switch chats while an answer is pending; it must not appear in the selected chat.
6. To test recovery, temporarily set `AI_API_URL=http://localhost:9999`, restart,
   and send a question. Restore the real URL, restart, and use **Try again**.
7. Rename a saved AI chat and reload; its title and messages remain available.
8. Delete a saved AI chat, reload, and verify it stays deleted in this browser.
9. Open a cached chat while AI Infra is unavailable: local messages still display.
   In Network, the history request can fail without clearing the cached messages.
10. Sign in to the same account in another browser: server conversations should
    appear and their messages should load on selection. Local-only fallback turns
    stay in the original browser. Sign in as a different user: histories must stay
    separate, even if an earlier account's request finishes late.
11. A signed-out GET to history/messages or POST to either API route must return JSON with HTTP 401.

The backend does not document an idempotency key. Retrying a request after a lost
response can create another backend turn; the frontend avoids duplicating the
visible user question, but cannot guarantee exactly-once backend processing.

### AI downtime

Set `AI_MAINTENANCE_MODE=true` in the server environment and restart/redeploy to pause outgoing AI calls. The chat shows a maintenance notice; browser history remains accessible and chat uses local backup answers with a limited-capabilities notice. Questions beyond the prepared material receive an outage notice. Set it to `false` and restart/redeploy to restore chat. Open tabs check the maintenance setting every 30 seconds and automatically resume AI requests once maintenance is disabled and any cooldown has expired. The status endpoint only reads configuration and does not call the AI backend.

Failed service requests fall back to prepared answers and trigger a 30-second cooldown on AI requests across chats, extended by upstream `Retry-After` for 429/503 responses (up to 24 hours). There are no automatic AI retries. This cooldown is a UX safeguard, not an enforceable usage quota; server-side rate limits and cloud cost controls are still needed. Prepared answers require the frontend to be reachable; this does not add full offline/PWA support.

### Public chat links

Share creates a read-only snapshot of the current browser-stored conversation.
Recipients open `/share#<encoded-snapshot>` without an account or AI service.
The public viewer bypasses Supabase session lookup and makes no backend requests.
Only the title and displayed conversation messages are included, not account IDs,
conversation IDs, credentials, or the welcome message. Text export remains available.

The snapshot is encoded in the URL fragment (not encrypted). Anyone with the link
can read, forward, or modify their copy. It cannot be revoked or updated after
sharing. The fragment is not sent in the HTTP request to QuagBot. The viewer does
not store the snapshot in browser history storage, and raw HTML is not rendered.
Sharing may appear in the recipient's normal browser URL history.

Links are limited to 24,000 fragment characters / 18,000 serialized UTF-8 bytes;
oversized conversations show an error suggesting Export. Messaging apps may
impose shorter URL limits. localhost links only work where that host is reachable;
use the deployed QuagBot site to share with other devices.

Verify by opening a shared link in a signed-out browser, checking that it renders
without AI requests, and checking that later edits to the original do not change
the snapshot. Invalid and truncated links should show a clear error. Hosted short
links, expiration, revocation, and recipient permissions can be added with database
storage later; they are not provided by this browser-only implementation.
