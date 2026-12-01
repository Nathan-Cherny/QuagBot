import { useEffect, useRef, useState } from 'react';

export function RateWarningPopup() {
  const dialog = useRef(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    function warn(event) {
      setMessage(event.detail);
      if (!dialog.current.open) dialog.current.showModal();
    }
    window.addEventListener('rate-limit-warning', warn);
    return () => window.removeEventListener('rate-limit-warning', warn);
  }, []);

  return (
    <dialog ref={dialog} aria-labelledby="rate-warning-title"
      className="m-auto w-[min(90vw,24rem)] rounded-xl border border-border bg-surface p-space-5 text-text shadow-lg backdrop:bg-black/40">
      <h2 id="rate-warning-title" className="font-semibold">Daily message limit</h2>
      <p className="mt-2 text-sm text-text-muted">{message}</p>
      <div className="mt-4 flex justify-end">
        <button type="button" onClick={() => dialog.current.close()}
          className="cursor-pointer rounded-lg border border-border px-3 py-2 text-sm hover:bg-navbar-bg">Got it</button>
      </div>
    </dialog>
  );
}
