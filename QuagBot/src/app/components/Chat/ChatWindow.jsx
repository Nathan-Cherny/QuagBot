import { useEffect, useRef, useState } from 'react';
import { ArrowDown, Menu, SquarePen } from 'lucide-react';
import ChatMessage from './ChatMessage';
import Link from 'next/link';
import ChatInput from './ChatInput';
import SuggestedQuestions from './SuggestedQuestions';
import ChatExport from './ChatExport';
import ChatScope from './ChatScope';

const HEADER_ACTION = 'inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-card text-text hover:bg-navbar-bg focus-visible:outline-2 focus-visible:outline-important-border';

function ChatWindow({ messages, initialDocument, activity, activityNotice, isLoading, streamingText, streamProgress, onSend, onNewChat, responseStyle, error, onRetry, onOpenHistory, onOpenSettings, practiceExamAction, storageError, ready = true, sendDisabled = false, title = 'New chat', date, maintenance = false, cooldownSeconds = 0, syncLoading = false, syncPending = false, syncError, scopeUserId, classId, onClassChange, scopeLocked }) {
  const composerRef = useRef(null);
  const scrollRef = useRef(null);
  const contentRef = useRef(null);
  const followLatest = useRef(true);
  const [showJump, setShowJump] = useState(false);
  const displayDate = date ? new Date(date).toLocaleString() : "";
  const visibleMessages = messages.filter(({ id }) => id !== 'welcome');
  const showStarters = !activity && visibleMessages.length === 0;
  const composerDisabled = isLoading || sendDisabled || !ready;

  useEffect(() => {
    const viewport = scrollRef.current;
    const content = contentRef.current;
    function onScroll() {
      const nearBottom = viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight < 80;
      followLatest.current = nearBottom;
      setShowJump(!nearBottom);
    }
    const observer = new ResizeObserver(() => {
      if (followLatest.current) viewport.scrollTop = viewport.scrollHeight;
      setShowJump(viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight >= 80);
    });
    viewport.addEventListener('scroll', onScroll, { passive: true });
    observer.observe(content);
    observer.observe(viewport);
    return () => {
      viewport.removeEventListener('scroll', onScroll);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const root = document.documentElement;
    const updateHeight = () => root.style.setProperty('--chat-viewport-height', `${viewport.height}px`);
    updateHeight();
    viewport.addEventListener('resize', updateHeight);
    return () => {
      viewport.removeEventListener('resize', updateHeight);
      root.style.removeProperty('--chat-viewport-height');
    };
  }, []);

  function jumpToLatest() {
    followLatest.current = true;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: reducedMotion ? 'instant' : 'smooth' });
  }

  useEffect(() => {
    const el = scrollRef.current;
    if (el && followLatest.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isLoading, error]);

  return (
    <div data-chat-window className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-main-chat-bg">
      <header className="relative flex min-w-0 shrink-0 items-center gap-space-2 border-b border-border bg-surface px-3 py-2.5 sm:px-5">
        <div className="hidden shrink-0 items-center max-[900px]:flex">
          <button type="button" onClick={onOpenHistory} aria-label="History" title="History" className={HEADER_ACTION}>
            <Menu size={19} aria-hidden="true" />
          </button>
          <button type="button" onClick={onNewChat} aria-label="New chat" title="New chat" className={`${HEADER_ACTION} max-[380px]:hidden`}>
            <SquarePen size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="flex min-w-0 flex-1 items-center gap-space-2">
          <h1 title={title} className="truncate text-base font-semibold text-text">{title}</h1>
          {displayDate && <span title={displayDate} className="truncate text-sm text-text-muted max-[900px]:hidden">{displayDate}</span>}
        </div>
        <ChatExport key={title + ':' + (messages[0]?.id ?? '')} title={title} messages={messages} disabled={!ready || isLoading} onOpenSettings={onOpenSettings} practiceExamAction={practiceExamAction} />
      </header>
      {ready && onClassChange && <ChatScope key={scopeUserId} userId={scopeUserId} classId={classId} onChange={onClassChange} locked={scopeLocked} />}
      {(maintenance || cooldownSeconds > 0 || !ready || storageError || syncLoading || syncPending || syncError) && (
      <div className="border-b border-border px-space-4 py-space-2 text-xs text-text-muted">
        {maintenance && <p role="status" className="mt-space-2 font-medium">QuagBot is running with limited capabilities while our AI service is temporarily unavailable. You can keep chatting, though some questions may need to wait.</p>}
        {cooldownSeconds > 0 && <p role="status">QuagBot is running with limited capabilities due to a connection issue. You can keep chatting. We’ll try the AI service again on your next message in {cooldownSeconds} seconds.</p>}
        {!ready && <span role="status"> Loading your chats…</span>}
        {storageError && <p role="alert" className="mt-space-1 text-error">{storageError}</p>}
        {syncLoading && <p role="status">Syncing messages… Cached messages remain visible.</p>}
        {!syncLoading && syncPending && <p role="status">Waiting for the saved reply. This chat updates automatically.</p>}
        {!syncLoading && syncError && <p role="status">{syncError}</p>}
      </div>
      )}
      {activity && (
        <section aria-label="Reading activity" className="flex flex-wrap items-center justify-between gap-space-2 border-b border-border bg-surface px-space-4 py-3 text-sm">
          <div className="min-w-0 break-words">
            <h2 className="font-semibold">{activity.title}</h2>
            <p className="text-text-muted">{activity.source_title}</p>
          </div>
          <Link href={{ pathname: '/classrooms', query: { classroom: activity.classroom_id, activity: activity.id } }}
            className="shrink-0 font-medium underline">Back to submit response</Link>
          {activityNotice && <p className="w-full text-text-muted" role="status">{activityNotice}</p>}
        </section>
      )}
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6 sm:py-6 [overflow-anchor:none]" ref={scrollRef}>
          <div ref={contentRef} className={`mx-auto flex w-full max-w-3xl flex-col gap-6 pb-4 ${showStarters ? 'min-h-full' : ''}`}>
            {visibleMessages.map((message) => (
              <ChatMessage key={message.id} role={message.role} text={message.text} linkedDocument={message.linkedDocument} citations={message.citations} sources={message.sources} matchPercent={message.matchPercent} responseStyle={responseStyle} timeTaken={message.timeTaken} />
            ))}

            {showStarters && (
              <SuggestedQuestions disabled={composerDisabled} onQuestion={onSend}
                onDraft={(draft) => composerRef.current?.addDraft(draft)}
                onAttach={() => composerRef.current?.openAttachments()} />
            )}

            {(isLoading || streamingText) && (
              <ChatMessage role="quagbot" text={streamingText} responseStyle={responseStyle} streaming
                progress={isLoading ? (streamProgress || 'QuagBot is responding') : null} />
            )}
            {error && (
              <div role="alert" className="max-w-md self-start rounded-card border border-danger-border bg-danger-bg p-space-3 text-sm text-error">
                <p>{error}</p>
                <button type="button" onClick={onRetry} disabled={isLoading || sendDisabled || !ready} className="mt-space-2 cursor-pointer rounded-card border border-danger-border bg-surface px-space-3 py-space-2 font-medium hover:bg-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-error disabled:cursor-not-allowed disabled:opacity-50">
                  Try again
                </button>
              </div>
            )}
          </div>
        </div>

        {showJump && (
          <button type="button" onClick={jumpToLatest} className="absolute bottom-space-3 left-1/2 flex -translate-x-1/2 cursor-pointer items-center gap-space-2 whitespace-nowrap rounded-full border border-border bg-surface px-space-3 py-space-2 text-sm text-text shadow-sm hover:bg-navbar-bg focus-visible:outline-2 focus-visible:outline-important-border">
            <ArrowDown size={16} aria-hidden="true" /> Jump to latest
          </button>
        )}
      </div>
      <ChatInput composerRef={composerRef} initialDraft={activity ? `Using the education library source ${JSON.stringify(activity.source_title)} if available, help me work through this reading activity:\n\n${activity.prompt}` : ''} initialDocument={initialDocument} onSend={onSend} disabled={composerDisabled} />
    </div >
  );
}

export default ChatWindow;
