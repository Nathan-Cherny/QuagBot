import { useId, useRef, useState } from 'react';
import Image from 'next/image';
import { BookOpen, ChevronDown, ListChecks, Paperclip } from 'lucide-react';

const QUESTION_LIST = [
  'What caused the American Revolution?',
  'Who was George Washington?',
  'Why was the Boston Tea Party important?',
  'What happened at the Battle of Yorktown?',
];

const STARTER_BUTTON = 'flex items-center gap-space-2 rounded-xl border border-border bg-surface px-space-3 py-space-3 text-left text-sm font-medium text-text shadow-sm enabled:cursor-pointer enabled:hover:bg-navbar-bg focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50';
const ICON = 'shrink-0 text-text-muted';

export default function SuggestedQuestions({ onQuestion, onDraft, onAttach, disabled }) {
  const [showQuestions, setShowQuestions] = useState(false);
  const questionsId = useId();
  const topicButton = useRef(null);

  function closeOnEscape(event) {
    if (event.key !== 'Escape' || !showQuestions) return;
    event.preventDefault();
    setShowQuestions(false);
    topicButton.current?.focus();
  }

  return (
    <section className="mx-auto my-auto w-full max-w-2xl py-space-4 text-center sm:py-8" aria-labelledby="study-heading">
      <Image src="/QuagBotLogo.png" width={80} height={80} alt="" className="mx-auto mb-space-4 size-20 object-contain" />
      <p className="mb-2 text-xs font-semibold tracking-widest text-accent uppercase">Your Revolutionary War study companion</p>
      <h2 id="study-heading" className="text-2xl font-semibold tracking-tight text-text sm:text-3xl">
        What will you discover today?
      </h2>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-text-muted">Explore the people, ideas, and turning points behind American independence.</p>
      <div className="mt-space-5 grid gap-x-space-2 gap-y-space-2 sm:grid-cols-3" onKeyDown={closeOnEscape}>
        <button ref={topicButton} type="button" disabled={disabled} aria-expanded={showQuestions} aria-controls={questionsId}
          onClick={() => setShowQuestions((visible) => !visible)} className={`${STARTER_BUTTON} sm:col-start-1 sm:row-start-1`}>
          <BookOpen size={18} className={ICON} aria-hidden="true" />
          <span className="flex-1">Explain a topic</span>
          <ChevronDown size={15} aria-hidden="true" className={`${ICON} motion-safe:transition-transform ${showQuestions ? 'rotate-180' : ''}`} />
        </button>
        <div id={questionsId} inert={!showQuestions}
          className={`grid min-w-0 text-left motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-200 sm:col-span-3 sm:col-start-1 sm:row-start-2 ${showQuestions ? 'grid-rows-[1fr] opacity-100' : '-mt-space-2 grid-rows-[0fr] opacity-0'}`}>
          <div className="min-h-0 overflow-hidden">
            <ul aria-label="Suggested history questions" className="max-w-sm divide-y divide-border rounded-xl border border-border bg-surface p-1">
              {QUESTION_LIST.map((question) => (
                <li key={question}>
                  <button type="button" disabled={disabled} onClick={() => {
                    setShowQuestions(false);
                    onQuestion(question);
                  }} className="w-full rounded-lg px-3 py-2 text-left text-sm text-text enabled:cursor-pointer enabled:hover:bg-navbar-bg focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-accent disabled:opacity-50">
                    {question}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <button type="button" disabled={disabled}
          onClick={() => onDraft('Quiz me on the causes of the American Revolution, one question at a time.')}
          className={`${STARTER_BUTTON} sm:col-start-2 sm:row-start-1`}>
          <ListChecks size={18} className={ICON} aria-hidden="true" />
          Quiz me
        </button>
        <button type="button" disabled={disabled} onClick={onAttach}
          className={`${STARTER_BUTTON} sm:col-start-3 sm:row-start-1`}>
          <Paperclip size={18} className={ICON} aria-hidden="true" />
          Ask about a PDF
        </button>
      </div>
    </section>
  );
}
