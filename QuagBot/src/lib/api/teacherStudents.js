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


export function fetchStudentConversations(studentId, classId) {
  return requestJSON(`/api/teacher/students/${encodeURIComponent(studentId)}/conversations?classId=${encodeURIComponent(classId)}`);
}

// Resolves to daily message / practice exam / new chat counts per student for the last 30 days
// (see buildClassroomAnalytics). Days are the teacher's calendar days in their own time zone.
export function fetchClassroomAnalytics(classroomId, { signal } = {}) {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const query = timeZone ? `?tz=${encodeURIComponent(timeZone)}` : "";
  return requestJSON(`/api/teacher/classrooms/${encodeURIComponent(classroomId)}/analytics${query}`, { signal });
}

// Resolves to { summary, truncated }. summary is null when the chat has no messages.
export function fetchConversationSummary(studentId, conversationId, { signal, classId } = {}) {
  return requestJSON(
    `/api/teacher/students/${encodeURIComponent(studentId)}/conversations/${encodeURIComponent(conversationId)}/summary?classId=${encodeURIComponent(classId)}`,
    { method: "POST", signal }
  );
}
