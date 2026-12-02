import { createClient } from "@/lib/supabase/client";

async function requestJSON(url, { method = "GET", signal } = {}) {
  const res = await fetch(url, { method, cache: "no-store", signal });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? "Request failed.");
  return data;
}


export async function fetchClassStudents() {
  const { data, error } = await createClient().rpc("my_class_students");
  if (error) throw error;
  return data;
}


export function fetchStudentConversations(studentId) {
  return requestJSON(`/api/teacher/students/${encodeURIComponent(studentId)}/conversations`);
}

// Resolves to { summary, truncated }. summary is null when the chat has no messages.
export function fetchConversationSummary(studentId, conversationId, { signal } = {}) {
  return requestJSON(
    `/api/teacher/students/${encodeURIComponent(studentId)}/conversations/${encodeURIComponent(conversationId)}/summary`,
    { method: "POST", signal }
  );
}
