import { useCallback, useEffect, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, LoaderCircle, X } from 'lucide-react';
import { uploadFile } from '@/lib/api/upload';

// Successful uploads clear themselves; failures stay until dismissed.
const SUCCESS_LINGER_MS = 8000;

// Tracks files being uploaded. All files from one submit go in a single
// request, so they share one outcome.
export function useUploadQueue() {
  const [uploads, setUploads] = useState([]);
  const nextId = useRef(0);
  const timers = useRef(new Set());

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const dismiss = useCallback((id) => {
    setUploads((current) => current.filter((upload) => upload.id !== id));
  }, []);

  const startUpload = useCallback(async (files, onSuccess) => {
    const list = [].concat(files ?? []);
    if (!list.length) return;
    const entries = list.map((file) => ({
      id: nextId.current++,
      name: file.name,
      status: 'uploading',
      message: '',
    }));
    const ids = new Set(entries.map((entry) => entry.id));
    const update = (patch) => setUploads((current) => current.map((upload) => (ids.has(upload.id) ? { ...upload, ...patch } : upload)));
    setUploads((current) => [...current, ...entries]);

    try {
      await uploadFile(list, {});
      update({ status: 'success' });
      onSuccess?.();
      const timer = setTimeout(() => {
        timers.current.delete(timer);
        setUploads((current) => current.filter((upload) => !ids.has(upload.id)));
      }, SUCCESS_LINGER_MS);
      timers.current.add(timer);
    } catch (error) {
      update({ status: 'error', message: error?.message || 'Upload failed. Please try again.' });
    }
  }, []);

  return { uploads, startUpload, dismiss };
}

const STATUS_LABEL = { uploading: 'Uploading…', success: 'Uploaded', error: 'Failed' };
const STATUS_COLOR = { uploading: 'text-text-muted', success: 'text-teal-600', error: 'text-error' };

function StatusIcon({ status }) {
  if (status === 'success') return <CircleCheck size={14} aria-hidden="true" className="shrink-0 text-teal-600" />;
  if (status === 'error') return <CircleAlert size={14} aria-hidden="true" className="shrink-0 text-error" />;
  return <LoaderCircle size={14} aria-hidden="true" className="shrink-0 animate-spin text-text-muted motion-reduce:animate-none" />;
}

export function UploadStatus({ uploads, onDismiss }) {
  if (!uploads.length) return null;
  return (
    <ul role="status" aria-live="polite" aria-label="PDF uploads" className="mt-space-1 flex flex-col gap-space-1">
      {uploads.map((upload) => (
        <li key={upload.id} className="flex items-start gap-space-2">
          <span className="mt-[2px]"><StatusIcon status={upload.status} /></span>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-space-3">
              <span title={upload.name} className="truncate text-text">{upload.name}</span>
              <span className={`shrink-0 ${STATUS_COLOR[upload.status]}`}>{STATUS_LABEL[upload.status]}</span>
            </div>
            {upload.status === 'error' && upload.message && <p className="text-error">{upload.message}</p>}
          </div>
          {upload.status !== 'uploading' && (
            <button type="button" onClick={() => onDismiss(upload.id)} aria-label={`Dismiss ${upload.name}`} title="Dismiss" className="shrink-0 cursor-pointer rounded-full p-[2px] text-text-muted hover:bg-navbar-bg hover:text-text">
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
