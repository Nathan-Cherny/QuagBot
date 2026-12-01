const BUFFER_MS = 96;
const FRAME_MS = 32;
const FINISH_FRAMES = 5;

// Reveal small batches between network events and keep completion delays bounded.
export function createReplyReveal({ signal, onText, paced = true }) {
  let queue = '';
  let timer;
  let began = false;
  let remainingFrames = 0;
  let resolveFinish;

  function stop(flush = false) {
    clearTimeout(timer);
    timer = undefined;
    signal.removeEventListener('abort', cancel);
    if (flush && queue && !signal.aborted) onText(queue);
    queue = '';
    resolveFinish?.();
  }

  function cancel() {
    stop();
  }

  function tick() {
    timer = undefined;
    if (signal.aborted || !queue) return;
    began = true;
    let end = Math.min(queue.length, remainingFrames
      ? Math.ceil(queue.length / remainingFrames--)
      : Math.max(2, Math.ceil(queue.length / 10)));
    if (/[\uD800-\uDBFF]/.test(queue[end - 1]) && /[\uDC00-\uDFFF]/.test(queue[end])) end++;
    const text = queue.slice(0, end);
    queue = queue.slice(end);
    onText(text);
    if (queue) timer = setTimeout(tick, FRAME_MS);
    else if (resolveFinish) stop();
  }

  signal.addEventListener('abort', cancel, { once: true });
  return {
    push(text) {
      if (signal.aborted || !text) return;
      if (!paced) {
        onText(text);
        return;
      }
      queue += text;
      if (timer === undefined) timer = setTimeout(tick, began ? FRAME_MS : BUFFER_MS);
    },
    finish() {
      if (signal.aborted || !queue) {
        stop();
        return Promise.resolve();
      }
      remainingFrames = FINISH_FRAMES;
      clearTimeout(timer);
      return new Promise((resolve) => {
        resolveFinish = resolve;
        timer = setTimeout(tick, FRAME_MS);
      });
    },
    stop,
  };
}
