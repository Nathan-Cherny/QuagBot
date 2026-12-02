import Image from 'next/image';
import PdfPreview from '../Documents/PdfPreview';
import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, FileText } from 'lucide-react';
import { PDFDownloadLink } from '@react-pdf/renderer';
import RetrievedSources from './RetrievedSources';
import MarkdownMessage from './MarkdownMessage';
import PDFDocument, { COULD_NOT_GEN, parseMarkdownJson } from './PracticeExamPDF';

function readExam(text) {
  if (!text.startsWith('```json')) return null;
  try {
    const exam = parseMarkdownJson(text);
    return typeof exam?.title === 'string' && typeof exam.text === 'string' ? exam : null;
  } catch {
    return null;
  }
}

function PracticeExamCard({ exam, responseStyle }) {
  const filename = exam.title.replace(/[^a-z0-9 _-]/gi, '').slice(0, 80) || 'Practice exam';
  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <p className="mb-2 flex items-center gap-2 text-xs font-medium text-text-muted">
        <FileText size={16} aria-hidden="true" /> Practice exam
      </p>
      <h2 className="text-base font-semibold">{exam.title}</h2>
      <PDFDownloadLink document={<PDFDocument title={exam.title} textContent={exam.text} />}
        fileName={`${filename}.pdf`}
        className="mt-3 inline-flex items-center gap-2 rounded-xl bg-accent px-3 py-2 text-sm font-medium text-accent-contrast hover:brightness-95">
        {({ loading, error }) => (
          <><Download size={16} aria-hidden="true" />{error ? 'PDF unavailable' : loading ? 'Preparing PDF…' : 'Download PDF'}</>
        )}
      </PDFDownloadLink>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-text-muted">View questions and answers</summary>
        <div className="mt-3" style={responseStyle}><MarkdownMessage text={exam.text} /></div>
      </details>
    </section>
  );
}

function ChatMessage({ role, text = '', linkedDocument, citations, sources, matchPercent, responseStyle, streaming = false, progress, timeTaken }) {
  const [previewOpen, setPreviewOpen] = useState(false);
  if (role === 'user') {
    const { fontSize, fontFamily } = responseStyle;
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-md bg-user-bubble/10 px-4 py-3 leading-relaxed whitespace-pre-wrap text-text [overflow-wrap:anywhere]"
          style={{ fontSize, fontFamily }}>
          {text}
          {linkedDocument && (
            <>
              <button type="button" onClick={() => setPreviewOpen(true)}
                className="mt-2 inline-flex max-w-full cursor-pointer items-start gap-2 rounded-lg border border-accent/20 bg-surface px-2 py-1 text-sm leading-normal text-important-border hover:underline">
                <FileText size={16} className="shrink-0" aria-hidden="true" />
                <span className="min-w-0 break-all text-left">{linkedDocument.filename}</span>
              </button>
              {previewOpen && <PdfPreview file={linkedDocument} onClose={() => setPreviewOpen(false)} />}
            </>
          )}
        </div>
      </div>
    );
  }

  const exam = streaming ? null : readExam(text);
  const showExam = exam && exam.title !== COULD_NOT_GEN && exam.isValid !== false && exam.text.trim();

  return (
    <div className="flex items-start gap-2 sm:gap-3">
      <Image src="/QuagBotLogo.png" alt="" width={32} height={32}
        className="mt-0.5 size-8 shrink-0 rounded-full bg-quagbot-bubble object-contain" />
      <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
        <p className="mb-2 text-xs font-semibold text-text-muted">QuagBot</p>
        {showExam ? <PracticeExamCard exam={exam} responseStyle={responseStyle} /> : (
          <div className={`leading-relaxed ${streaming && progress && text ? 'streaming-reply' : ''}`} style={responseStyle}>
            {text && <MarkdownMessage text={exam ? exam.title : text} />}
          </div>
        )}
        {!exam && <RetrievedSources sources={sources} matchPercent={matchPercent} />}
        {!exam && Array.isArray(citations) && citations.length > 0 && (
          <section aria-label="PDF citations" className="mt-3 rounded-xl border border-border bg-surface px-3 py-2 text-sm">
            <p className="font-semibold">Sources</p>
            <ul className="mt-1 space-y-1 text-text-muted">
              {citations.map((citation) => (
                <li key={citation.number}>
                  [{citation.number}] {citation.filename} · PDF page {citation.page_number}
                  {citation.section_name && ` · ${citation.section_name}`}
                </li>
              ))}
            </ul>
          </section>
        )}
        {!exam && citations?.length === 0 && <p className="mt-2 text-sm text-text-muted">No PDF passages were cited.</p>}
        {progress && (
          <>
            {!text && <span aria-hidden="true" className="mt-1 block size-2.5 rounded-full bg-text motion-safe:animate-pulse" />}
            <span role="status" className="sr-only">{progress}</span>
          </>
        )}
        {!streaming && (
          <div className="mt-2 flex flex-row items-center">
            <p className='text-sm'>{getTimeBetween(timeTaken)}</p>
            <CopyButton text={exam ? (showExam ? `${exam.title}\n\n${exam.text}` : exam.title) : text} />
          </div>
        )}
      </div>
    </div>
  );
}

function CopyButton({ text }) {
  const [status, setStatus] = useState('');
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copyText() {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Copied');
    } catch {
      setStatus('Could not copy. Select the text to copy it.');
    }
    timer.current = setTimeout(() => setStatus(''), 2500);
  }

  return (
    <div className="flex items-center gap-space-2 text-xs text-text-muted">
      <button type="button" onClick={copyText} aria-label="Copy response" title="Copy response" className="cursor-pointer rounded-lg p-1.5 hover:bg-navbar-bg focus-visible:outline-2 focus-visible:outline-important-border">
        {status === 'Copied' ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
      </button>
      <span role="status">{status}</span>
    </div>
  );
}

function getTimeBetween(timeBetweenInt) {
  if(!timeBetweenInt) return ""

  let days = Math.floor(timeBetweenInt / (1000 * 60 * 60 * 24));
  let hours = Math.floor((timeBetweenInt / (1000 * 60 * 60)) % 24);
  let minutes = Math.floor((timeBetweenInt / 1000 / 60) % 60);
  let seconds = Math.floor((timeBetweenInt / 1000) % 60);

  days = (days) ? `${days}d, ` : "" // hopefully it never gets here lmao
  hours = (hours) ? `${hours}h, ` : ""
  minutes = (minutes) ? `${minutes}m, ` : ""
  seconds = (seconds) ? `${seconds}s` : ""


  return `${days}${hours}${minutes}${seconds}`
}

export default ChatMessage;
