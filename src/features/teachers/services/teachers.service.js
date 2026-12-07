import { supabase } from "../../../services/supabase";
import { createUserAccount } from "../../admin/services/accounts.service";

export async function getTeachers() {
  const { data, error } = await supabase
    .from("teachers")
    .select("id, name, dept, email, profile_id, created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

// Login account + teacher row dono ek saath banta hai (trigger row banata hai)
export async function addTeacher({ name, dept, email, password }) {
  return createUserAccount({ role: "teacher", name, dept, email, password });
}

export async function updateTeacher(id, { name, dept, email }) {
  const { error } = await supabase
    .from("teachers")
    .update({ name, dept, email: email || null })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteTeacher(id) {
  const { error } = await supabase.from("teachers").delete().eq("id", id);
  if (error) throw error;
}