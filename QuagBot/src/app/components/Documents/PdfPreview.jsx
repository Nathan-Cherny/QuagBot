'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { readPreview, savePreview } from '@/lib/pdfPreviewCache';

const ACTION = 'inline-flex items-center justify-center rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-navbar-bg';

export default function PdfPreview({ file, allowAttach = false, onClose }) {
  const titleId = useId();
  const dialog = useRef(null);
  const chooser = useRef(null);
  const objectUrl = useRef(null);
  const [preview, setPreview] = useState({ loading: true });
  const [error, setError] = useState('');
  const [{ id, filename, size_bytes: size }] = useState(file);
  const contentUrl = `/api/documents/${encodeURIComponent(id)}/content`;
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
    let active = true;
    const controller = new AbortController();
    const client = createClient();
    let accountId;
    async function load() {
      let blob;
      let stored = false;
      try {
        const { data } = await client.auth.getClaims();
        accountId = data?.claims?.sub;
        if (accountId && active) {
          const response = await fetch(contentUrl, { cache: 'no-store', signal: controller.signal }).catch(() => null);
          if (response?.ok && response.headers.get('content-type') === 'application/pdf') {
            blob = await response.blob().catch(() => null);
            stored = Boolean(blob);
          }
          if (!blob && active) blob = await readPreview(accountId, id);
        }
      } catch {
        // An existing PDF can still be opened from the device.
      }
      if (!active) return;
      objectUrl.current = blob ? URL.createObjectURL(blob) : null;
      setPreview({ accountId, blob, url: objectUrl.current, loading: false, stored });
    }
    void load();
    const { data: { subscription } } = client.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || (accountId && session?.user?.id !== accountId)) {
        active = false;
        dialog.current?.close();
      }
    });
    return () => {
      active = false;
      controller.abort();
      subscription.unsubscribe();
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
      objectUrl.current = null;
    };
  }, [contentUrl, id]);

  async function useOriginal(event) {
    const selected = event.target.files?.[0];
    event.target.value = '';
    if (!selected) return;
    setError('');
    setNotice('');
    const signature = await selected.slice(0, 5).text().catch(() => '');
    if (!dialog.current?.open) return;
    if (selected.name !== filename || (size != null && selected.size !== size) || signature !== '%PDF-') {
      setError(`Choose the original “${filename}” PDF.`);
      return;
    }
    const original = selected.slice(0, selected.size, 'application/pdf');
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = URL.createObjectURL(original);
    const url = objectUrl.current;
    setPreview((current) => ({ ...current, url, blob: original }));
    if (!preview.accountId) return;
    void savePreview(preview.accountId, id, original).catch(() => {});
    await restorePreview(original);
  }

  async function restorePreview(blob) {
    setSaving(true);
    setNotice('');
    const body = new FormData();
    body.append('files', blob, filename);
    const response = await fetch(contentUrl, { method: 'PUT', body }).catch(() => null);
    if (!dialog.current?.open) return;
    setSaving(false);
    if (response?.ok) setPreview((current) => ({ ...current, stored: true }));
    else setNotice('The preview opened on this device. Saving it to your account is unavailable.');
  }

  const { url } = preview;

  return createPortal(
    <dialog ref={dialog} onClose={onClose} aria-labelledby={titleId}
      className="open:flex m-auto h-[min(48rem,90dvh)] w-[min(62rem,94vw)] max-w-none flex-col overflow-hidden rounded-xl border border-border bg-surface text-text shadow-xl backdrop:bg-black/45">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3">
        <h2 id={titleId} title={filename} className="min-w-0 truncate text-base font-semibold">{filename}</h2>
        <button type="button" autoFocus aria-label="Close PDF preview" className="shrink-0 rounded-lg p-1.5 hover:bg-navbar-bg"
          onClick={() => dialog.current.close()}>
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      {url ? (
        <object data={url} type="application/pdf" aria-label={`Preview of ${filename}`} className="min-h-0 w-full flex-1">
          <p className="p-4 text-sm text-text-muted">Use Open in new tab to view the PDF.</p>
        </object>
      ) : (
        <div className="grid flex-1 place-items-center p-4">
          {preview.loading ? <p role="status">Loading PDF preview…</p> : (
            <div className="max-w-sm space-y-3 text-center">
              <p className="text-sm text-text-muted">A preview hasn’t been saved for this upload. Choose the original PDF once to restore it.</p>
              <input ref={chooser} type="file" accept=".pdf,application/pdf" className="hidden" onChange={useOriginal} />
              <button type="button" className={ACTION} onClick={() => chooser.current?.click()}>Choose original PDF</button>
              {error && <p role="alert" className="text-sm text-error">{error}</p>}
            </div>
          )}
        </div>
      )}
      {(url || allowAttach) && (
        <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-border px-4 py-3">
          {notice && <p role="status" className="w-full text-sm text-text-muted">{notice}</p>}
          {url && <a href={preview.stored ? contentUrl : url} target="_blank" rel="noopener noreferrer" className={ACTION}>Open in new tab</a>}
          {url && preview.accountId && !preview.stored && (
            <button type="button" disabled={saving} onClick={() => restorePreview(preview.blob)}
              className={`${ACTION} disabled:opacity-50`}>
              {saving ? 'Saving…' : 'Save preview to account'}
            </button>
          )}
          {allowAttach && (
            <Link href={{ pathname: '/', query: { askDocument: filename, askDocumentId: id } }}
              className="rounded-lg bg-accent px-3 py-2 text-sm font-medium text-accent-contrast hover:brightness-95">
              Attach in chat
            </Link>
          )}
        </footer>
      )}
    </dialog>,
    document.body
  );
}
