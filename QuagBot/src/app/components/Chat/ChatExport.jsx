import { useState } from 'react';
import { Download, Settings2, Share2 } from 'lucide-react';
import { chatToolbarButton, chatToolbarLabel } from '../ui/styles';
import ShareChatDialog from './ShareChatDialog';
import { chatExportFilename, createChatTranscript, exportableMessages } from '../../../lib/chatExport';

export default function ChatExport({ title, messages, disabled, onOpenSettings, practiceExamAction }) {
  const [status, setStatus] = useState('');
  const [shareOpen, setShareOpen] = useState(false);
  const unavailable = disabled || !exportableMessages(messages).length;

  function download() {
    let url;
    const link = document.createElement('a');
    try {
      url = URL.createObjectURL(new Blob([createChatTranscript(title, messages)], { type: 'text/plain;charset=utf-8' }));
      link.href = url;
      link.download = chatExportFilename(title);
      document.body.appendChild(link);
      link.click();
      setStatus('Chat exported.');
    } catch {
      setStatus('Could not export this chat. Please try again.');
    } finally {
      link.remove();
      if (url) setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }

  return (
    <div role="group" aria-label="Chat actions" className="flex shrink-0 items-center gap-0.5 rounded-xl border border-border bg-bg p-0.5">
      {practiceExamAction}
      <button type="button" className={chatToolbarButton} onClick={() => setShareOpen(true)}
        disabled={unavailable} aria-label="Share chat" title="Share a public read-only snapshot">
        <Share2 size={17} aria-hidden="true" /> <span className={chatToolbarLabel}>Share</span>
      </button>
      <button type="button" className={`${chatToolbarButton} w-8 px-0`} onClick={download}
        disabled={unavailable} aria-label="Export chat" title="Download this conversation as a text file">
        <Download size={17} aria-hidden="true" />
      </button>
      <button type="button" className={`${chatToolbarButton} w-8 px-0`} onClick={onOpenSettings}
        aria-label="Chat settings" title="Chat settings">
        <Settings2 size={17} aria-hidden="true" />
      </button>
      {shareOpen && <ShareChatDialog messages={messages} title={title} onClose={() => setShareOpen(false)} />}
      <span role="status" className="absolute right-2 top-full z-10 rounded-card bg-surface px-2 py-1 text-right text-xs text-text-muted empty:hidden">{status}</span>
    </div>
  );
}
