import { supabase } from "../../../services/supabase";

export const STAGES = [
  { key: "applied", label: "Applied" },
  { key: "interviewed", label: "Interviewed" },
  { key: "admitted", label: "Admitted" },
  { key: "enrolled", label: "Enrolled" },
];

export async function getApplications() {
  const { data, error } = await supabase
    .from("applications")
    .select("id, applicant_name, stage, created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function addApplication({ applicant_name, stage = "applied" }) {
  const { data, error } = await supabase
    .from("applications")
    .insert({ applicant_name: applicant_name.trim(), stage })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateApplicationStage(id, stage) {
  const { error } = await supabase.from("applications").update({ stage }).eq("id", id);
  if (error) throw error;
}

export async function deleteApplication(id) {
  const { error } = await supabase.from("applications").delete().eq("id", id);
  if (error) throw error;
}