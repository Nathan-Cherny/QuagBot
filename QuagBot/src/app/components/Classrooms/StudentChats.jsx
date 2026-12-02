'use client';

import { useEffect, useState } from 'react';
import MarkdownMessage from '../Chat/MarkdownMessage';
import { fetchStudentConversations, fetchStudentMessages } from '@/lib/api/teacherStudents';
import { displayQuestion } from '@/lib/historySync.mjs';

const CARD = 'rounded-card border border-border bg-surface p-space-4';

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : '';
}

// Teacher view of one student's chats and practice exams.
export default function StudentChats({ student, onClose }) {
  const [chats, setChats] = useState(null);
  const [error, setError] = useState('');
  const [openChat, setOpenChat] = useState(null);
  const [messages, setMessages] = useState(null);
  const [messageError, setMessageError] = useState('');

  useEffect(() => {
    let active = true;
    fetchStudentConversations(student.student_id)
      .then((items) => { if (active) setChats(items); })
      .catch((err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [student.student_id]);

  useEffect(() => {
    if (!openChat) return;
    let active = true;
    fetchStudentMessages(student.student_id, openChat.id)
      .then((items) => { if (active) setMessages(items); })
      .catch((err) => { if (active) setMessageError(err.message); });
    return () => { active = false; };
  }, [student.student_id, openChat]);

  function open(chat) {
    setMessages(null);
    setMessageError('');
    setOpenChat(chat);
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
            {/* <h4 className="font-semibold break-words">{openChat.title}</h4> */}
            {messageError && <p role="alert" className="text-sm text-error">{messageError}</p>}
            {!messages && !messageError && <p role="status" className="text-sm">Loading messages…</p>}
            {messages?.length === 0 && <p className="text-sm text-text-muted">No messages in this chat.</p>}

            {/* {messages?.map((message) => (
              <div key={message.id}
                className={`rounded-card border border-border p-space-3 text-sm ${message.role === 'user' ? 'bg-navbar-bg' : ''}`}>
                <p className="mb-1 text-xs font-semibold text-text-muted">
                  {message.role === 'user' ? name : 'QuagBot'} · {formatDate(message.created_at)}
                </p>
                {message.role === 'user'
                  ? <p className="whitespace-pre-wrap break-words">{displayQuestion(message.content)}</p>
                  : <MarkdownMessage text={message.content} />}
              </div>
            ))} */}

            <p>test</p>

          </div>
        )}
      </div>
    </section>
  );
}