import { createClient } from "@/lib/supabase/client";

export async function fetchMyClassrooms() {
  const supabase = createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("You need to be logged in.");

  const { data, error } = await supabase
    .from("classrooms")
    .select("id, name, join_code, created_at")
    .eq("owner_id", auth.user.id)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data;
}

// Creates a classroom. The database fills in join_code with a unique
export async function createClassroom(name) {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Give your classroom a name.");

  const supabase = createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("You need to be logged in.");

  const { data, error } = await supabase
    .from("classrooms")
    .insert({ name: trimmed, owner_id: auth.user.id })
    .select("id, name, join_code, created_at")
    .single();

  if (error) {
    if (error.message?.includes("must be a teacher")) {
      throw new Error("Only teacher accounts can create classrooms.");
    }
    throw error;
  }
  return data;
}