import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { button, buttonPrimary } from '../ui/styles';
import { createClient } from '../../../lib/supabase/client';
import { EXPLANATION_LEVELS, LEVEL_DESCRIPTIONS, loadExplanationLevel, saveExplanationLevel } from './chatPreferences';

export const PILL_BUTTON = 'cursor-pointer rounded-full border border-black bg-surface px-space-4 py-space-2 w-full hover:scale-105';
export const FIELD = 'my-space-4 flex flex-col gap-space-1 text-left text-black';
// color-scheme: light keeps the native dropdown light even if the OS is in dark mode.
export const SELECT = 'rounded-card border border-border bg-surface p-space-2 text-black [color-scheme:light] [font:inherit]';
export const INPUT =  'rounded-card border border-border bg-surface p-space-2 text-black [color-scheme:light] [font:inherit]';

const SETTINGS_FIELD = 'flex min-w-0 flex-col gap-2 text-sm font-medium text-text';
const SETTINGS_SELECT = 'w-full min-w-0 rounded-card border border-border bg-surface px-3 py-2 text-sm font-normal text-text [color-scheme:light]';

function ChatSettings({ textSize, setTextSize, font, setFont, fontColor, setFontColor, explanationLevel, setExplanationLevel, isOpen, setIsOpen }) {
  const dialogRef = useRef(null);
  const [explanationKey, setExplanationKey] = useState(null);

  useEffect(() => {
    let disposed = false;
    function restore(user) {
      if (disposed) return;
      const key = 'quagbot:chats:v1:' + (user?.id ?? 'guest') + ':explanation-level';
      setExplanationLevel(loadExplanationLevel(key));
      setExplanationKey(key);
    }
    let unsubscribe = () => {};
    try {
      const client = createClient();
      const { data } = client.auth.onAuthStateChange((_event, session) => restore(session?.user));
      unsubscribe = () => data.subscription.unsubscribe();
    } catch {
      Promise.resolve().then(() => restore(null));
    }
    return () => { disposed = true; unsubscribe(); };
  }, [setExplanationLevel]);

  useEffect(() => {
    if (explanationKey) saveExplanationLevel(explanationKey, explanationLevel);
  }, [explanationKey, explanationLevel]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (isOpen && dialog && !dialog.open) dialog.showModal();
  }, [isOpen]);

  function resetSettings() {
    setTextSize('18px');
    setFont('Arial, sans-serif');
    setFontColor('#000000');
    setExplanationLevel('medium');
  }

  return (
    <>
      {isOpen && createPortal(
        <dialog ref={dialogRef} onClose={() => setIsOpen(false)} aria-labelledby="chat-settings-title"
          className="m-auto max-h-[90dvh] w-[560px] max-w-[calc(100%-2rem)] overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-text shadow-xl backdrop:bg-black/35 backdrop:backdrop-blur-sm">
          <header className="flex items-center gap-3 border-b border-border px-5 py-4 sm:px-6">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-navbar-bg text-accent">
              <SlidersHorizontal size={20} aria-hidden="true" />
            </span>
            <h2 id="chat-settings-title" className="flex-1 text-lg font-semibold tracking-tight">Chat settings</h2>
            <button type="button" aria-label="Close chat settings" onClick={() => dialogRef.current.close()}
              className="flex size-9 cursor-pointer items-center justify-center rounded-card text-text-muted hover:bg-navbar-bg hover:text-text">
              <X size={20} aria-hidden="true" />
            </button>
          </header>

          <div className="space-y-6 p-5 sm:p-6">
            <fieldset aria-describedby="explanation-help">
              <legend className="mb-3 text-sm font-medium">Explanation level</legend>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-history-bg p-1">
                {Object.entries(EXPLANATION_LEVELS).map(([value, label]) => (
                  <button key={value} type="button" aria-pressed={explanationLevel === value}
                    disabled={!explanationKey} onClick={() => setExplanationLevel(value)}
                    className="cursor-pointer rounded-card px-3 py-2 text-sm font-medium text-text-muted hover:text-text aria-pressed:bg-surface aria-pressed:text-text aria-pressed:shadow-sm disabled:opacity-50">
                    <span className="block">{label.split(' - ')[0]}</span>
                    <span className="mt-0.5 block text-xs font-normal">{label.split(' - ')[1]}</span>
                  </button>
                ))}
              </div>
              <p id="explanation-help" className="mt-2 text-xs text-text-muted">{LEVEL_DESCRIPTIONS[explanationLevel]}</p>
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-2">
            <label className={SETTINGS_FIELD}>
              Text size
              <select className={SETTINGS_SELECT} value={textSize} onChange={(event) => setTextSize(event.target.value)}>
                <option value="14px">Small</option>
                <option value="18px">Medium</option>
                <option value="22px">Large</option>
              </select>
            </label>
            <label className={SETTINGS_FIELD}>
              Font
              <select className={SETTINGS_SELECT} value={font} onChange={(event) => setFont(event.target.value)}>
                <FontSetting font={"Arial, sans-serif"} />
                <FontSetting font={"Verdana, sans-serif"} />
                <FontSetting font={"Georgia, serif"} />
                <FontSetting font={"Lucida Sans, serif"} />
                <FontSetting font={"Monaco, serif"} />
                <FontSetting font={"'Times New Roman', serif"} />
                <FontSetting font={"'Courier New', monospace"} />
                <FontSetting font={"Comic Sans MS, monospace"} />
                <FontSetting font={"Impact, monospace"} />
                <FontSetting font={"Papyrus, monospace"} />
                <FontSetting font={"Symbol, serif"} />
                <FontSetting font={"Webdings, serif"} />
              </select>
            </label>
            <label className={`${SETTINGS_FIELD} sm:col-span-2`}>
              Font color
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="size-8 shrink-0 rounded-full border border-border" style={{ backgroundColor: fontColor }} />
                <select className={SETTINGS_SELECT} value={fontColor} onChange={(event) => setFontColor(event.target.value)}>
                <option value="#000000">Black (default)</option>
                <option value="#a61b1b">Red</option>
                <option value="#974000">Orange</option>
                <option value="#756000">Yellow (gold)</option>
                <option value="#20612e">Green</option>
                <option value="#164ca0">Blue</option>
                <option value="#4b3080">Indigo</option>
                <option value="#803080">Violet</option>
                </select>
              </div>
            </label>
            </div>

            <section aria-label="Style preview" className="rounded-xl border border-border bg-main-chat-bg p-4">
              <h3 className="mb-3 text-xs font-medium text-text-muted">Live preview</h3>
              <p className="leading-relaxed [overflow-wrap:anywhere]" style={{ fontSize: textSize, fontFamily: font, color: fontColor }}>
                How can QuagBot help you today?
              </p>
            </section>
            <p className="flex items-start gap-2 text-xs text-text-muted">
              <Check size={15} className="shrink-0" aria-hidden="true" />
              Settings save automatically in this browser for your account.
            </p>
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-main-chat-bg px-5 py-4 sm:px-6">
            <button type="button" className={button} disabled={!explanationKey} onClick={resetSettings}>
              <RotateCcw size={15} aria-hidden="true" />Reset to defaults
            </button>
            <button type="button" className={buttonPrimary} onClick={() => dialogRef.current.close()}>Done</button>
          </footer>
        </dialog>,
        document.body
      )}
    </>
  );
}

function FontSetting({font}){
  return <option style={{fontFamily: font}} value={font}>{font.split(",")[0].replaceAll("'", "")}</option>
}

export default ChatSettings;
