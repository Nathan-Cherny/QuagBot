import { createClient } from "@/lib/supabase/client";

async function getJSON(url) {
  const res = await fetch(url, { cache: "no-store" });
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
  return getJSON(`/api/teacher/students/${encodeURIComponent(studentId)}/conversations`);
}

export function fetchStudentMessages(studentId, conversationId) {
  return getJSON(
    `/api/teacher/students/${encodeURIComponent(studentId)}/conversations/${encodeURIComponent(conversationId)}/messages`
  );
}