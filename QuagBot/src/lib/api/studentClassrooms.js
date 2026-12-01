import { createClient } from "@/lib/supabase/client";

export async function joinClassroom(code) {
  const trimmed = code.trim().toUpperCase();
  if (!trimmed) throw new Error("Enter your classroom code.");

  const { data, error } = await createClient().rpc("join_classroom", { code: trimmed });

  if (error) {
    if (error.message?.includes("not found")) {
      throw new Error("That code didn't match any classroom.");
    }
    if (error.message?.includes("Only student")) {
      throw new Error("Only student accounts can join a classroom.");
    }
    throw error;
  }
  return data;
}

export async function fetchJoinedClassrooms() {
  const { data, error } = await createClient().rpc("my_joined_classrooms");
  if (error) throw error;
  return data;
}