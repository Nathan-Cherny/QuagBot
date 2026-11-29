import { useEffect, useRef, useState } from 'react';

const DAILY_LIMIT = 50;

function triggerWarning(message) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("rate-limit-warning", { detail: message }));
  }
}

export async function checkAndDecrease(supabase) {
  const { data: { user }, error: authError,} = await supabase.auth.getUser();

  if (authError || !user) {
    console.error("Failed to get authenticated user", authError);
    return false;
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("remaining_messages, last_message_at")
    .eq("id", user.id)
    .single();

  if (error || !profile) {
    console.error("Something Went Wrong - Profile not found", error);
    return false;
  }

  const today = new Date().toISOString().split("T")[0];
  const lastMessageDate = profile.last_message_at;
  let remainingMessages = profile.remaining_messages;

  if (lastMessageDate !== today) {
    remainingMessages = DAILY_LIMIT;
  }

  const LowHold = Math.floor(DAILY_LIMIT/3);

  if (remainingMessages <= LowHold) {
    triggerWarning("You've reached your message warning limit. Sending more messages will notify your teacher that you may be struggling.");
    return false;
  }

  else if (remainingMessages <= 0) {
    triggerWarning("You've reached the set limit. A teacher notice has been sent to their Dashboard");
    return false;
  }

const newCount = remainingMessages - 1;

  const { error: updateError } = await supabase
    .from("profiles")
    .update({
      remaining_messages: newCount,
      last_message_at: today,
    })
    .eq("id", user.id);

  if (updateError) {
    console.error("Failed to update remaining messages", updateError);
    return false;
  }

  return true;
}

export function RateWarningPopup() {
  const [message, setMessage] = useState("");

  useEffect(() => {
    const handleWarning = (event) => setMessage(event.detail);
    window.addEventListener("rate-limit-warning", handleWarning);
    return () => window.removeEventListener("rate-limit-warning", handleWarning);
  }, []);

  if (!message) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="rate-warning-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-space-4"
    >
      <div className="w-full max-w-sm rounded-card border border-border bg-surface p-space-5 shadow-lg">
        <h3 id="rate-warning-title" className="text-base font-semibold text-text">
          Daily Message Limit
        </h3>
        <p className="mt-space-2 text-sm text-text-muted">{message}</p>
        <div className="mt-space-4 flex justify-end">
          <button
            type="button"
            onClick={() => setMessage("")}
            className="cursor-pointer rounded-card border border-border bg-surface px-space-4 py-space-2 text-sm font-medium text-text hover:bg-navbar-bg"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}