'use client';

import { useEffect, useState } from 'react';
import MarkdownMessage from '../Chat/MarkdownMessage';
import { fetchConversationSummary, fetchStudentConversations } from '@/lib/api/teacherStudents';

const CARD = 'rounded-card border border-border bg-surface p-space-4';

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : '';
}

// Teacher view of one student's chats. Teachers see an AI summary of each chat,
// never the student's individual messages.
export default function StudentChats({ student, classId, onClose }) {
  const [chats, setChats] = useState(null);
  const [error, setError] = useState('');
  const [openChat, setOpenChat] = useState(null);
  // Summaries are kept per chat version, so reopening a chat doesn't pay for another AI
  // request, but a chat the student has since continued is summarized again.
  const [summaries, setSummaries] = useState({});
  const [summaryError, setSummaryError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    fetchStudentConversations(student.student_id, classId)
      .then((items) => { if (active) setChats(items); })
      .catch((err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [student.student_id, classId]);

  const chatId = openChat?.id;
  const summaryKey = openChat ? `${openChat.id}:${openChat.updated_at ?? ''}` : null;
  const result = summaryKey ? summaries[summaryKey] : undefined;
  const needsSummary = summaryKey !== null && result === undefined;

  useEffect(() => {
    if (!needsSummary) return;
    // Aborting on chat switch also cancels the server-side AI request.
    const controller = new AbortController();
    fetchConversationSummary(student.student_id, chatId, { signal: controller.signal, classId })
      .then((data) => setSummaries((prev) => ({ ...prev, [summaryKey]: data })))
      .catch((err) => { if (!controller.signal.aborted) setSummaryError(err.message); });
    return () => controller.abort();
  }, [needsSummary, summaryKey, chatId, student.student_id, classId, attempt]);

  function open(chat) {
    setSummaryError('');
    setOpenChat(chat);
  }

  function retry() {
    setSummaryError('');
    setAttempt((count) => count + 1);
  }

  const name = student.display_name ?? 'Student';

  return (
    <section className={`${CARD} space-y-3`}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold">{name}&apos;s chats</h3>
        <button type="button" onClick={onClose}
          className="rounded-card border border-border px-3 py-1 text-sm hover:bg-navbar-bg">
          Close
        </button>
      </div>

      {error && <p role="alert" className="text-sm text-error">{error}</p>}
      {!chats && !error && <p role="status" className="text-sm">Loading chats…</p>}
      {chats?.length === 0 && <p className="text-sm text-text-muted">{name} hasn&apos;t started any chats yet.</p>}

      <div className='flex flex-row gap-5'>
        {chats?.length > 0 && (
          <ul className="space-y-1 text-sm">
            {chats.map((chat) => (
              <li key={chat.id}>
                <button type="button" aria-pressed={openChat?.id === chat.id} onClick={() => open(chat)}
                  className="w-full rounded-card border border-border px-3 py-2 text-left hover:bg-navbar-bg aria-pressed:border-accent">
                  <span className="block font-medium break-words">{chat.title}</span>
                  <span className="block text-xs text-text-muted">{formatDate(chat.updated_at ?? chat.created_at)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {openChat && (
          <div className="space-y-3 border-l border-border pl-3 w-7/12">
            <h4 className="font-semibold break-words">{openChat.title}</h4>
            <p className="text-xs text-text-muted">
              AI-generated summary. {name}&apos;s individual messages are private and not shown.
            </p>

            {summaryError && (
              <div role="alert" className="space-y-2 text-sm text-error">
                <p>{summaryError}</p>
                <button type="button" onClick={retry}
                  className="rounded-card border border-border px-3 py-1 text-text hover:bg-navbar-bg">
                  Try again
                </button>
              </div>
            )}
            {needsSummary && !summaryError && <p role="status" className="text-sm">Summarizing chat…</p>}
            {result && result.summary === null && <p className="text-sm text-text-muted">No messages in this chat.</p>}
            {result?.summary && (
              <div className="rounded-card border border-border p-space-3 text-sm">
                <MarkdownMessage text={result.summary} />
                {result.truncated && (
                  <p className="mt-2 text-xs text-text-muted">
                    This chat was too long to summarize in full; the summary covers its most recent part.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
