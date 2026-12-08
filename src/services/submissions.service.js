import { supabase } from "../../../lib/supabase";

const BUCKET = "submissions";

// Ek assignment ki saari submissions (student ki detail ke sath)
export async function getSubmissionsForAssignment(assignmentId) {
  const { data, error } = await supabase
    .from("submissions")
    .select("*, student:students(name, student_code)")
    .eq("assignment_id", assignmentId)
    .order("submitted_at", { ascending: false });

  if (error) throw new Error(error.message);
  return data ?? [];
}

// File download/open karna (storage se signed URL le kar)
export async function openFile(filePath, fileName) {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(filePath, 60, { download: fileName });

  if (error) throw new Error(error.message);
  window.open(data.signedUrl, "_blank");
}