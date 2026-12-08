import { supabase } from "../../../services/supabase";
const BUCKET = "submissions";
const MAX_SIZE = 10 * 1024 * 1024; // 10 MB
const ALLOWED_EXT = [".pdf", ".doc", ".docx", ".ppt", ".pptx"];

export const ACCEPT = ALLOWED_EXT.join(",");

// File check: type aur size. Error message wapas deta hai, sahi ho to "".
export function validateFile(file) {
  const name = file.name.toLowerCase();
  if (!ALLOWED_EXT.some((ext) => name.endsWith(ext))) {
    return "Only PDF, Word or PowerPoint files are allowed.";
  }
  if (file.size > MAX_SIZE) return "File is too large (max 10 MB).";
  return "";
}

// Student ka record dhoondhna (logged-in user ki profile_id se)
async function findStudent(user) {
  const { data, error } = await supabase
    .from("students")
    .select("*")
    .eq("profile_id", user.id)
    .maybeSingle();
  if (error) throw error;
  if (data) return data;

  // Record nahi mila: database function se bana/link kar lo
  const { data: created, error: rpcErr } = await supabase.rpc("ensure_student_record");
  if (!rpcErr && created?.id) return created;

  // Fallback: seedha apni row banao (policy supabase_submissions.sql mein hai)
  const { data: ins, error: insErr } = await supabase
    .from("students")
    .insert({
      profile_id: user.id,
      student_code: "ST-" + String(user.id).replace(/-/g, "").slice(0, 6),
      name: user.name || user.email || "Student",
      dept: "Computer Science",
      semester: 1,
      status: "Active",
    })
    .select()
    .single();
  if (!insErr && ins) return ins;

  throw new Error(
    "Student record could not be created. Run supabase_submissions.sql in Supabase SQL Editor. Details: " +
      (rpcErr?.message || insErr?.message || "unknown")
  );
}

// Student ki enrolled courses ki assignments + uski apni submission
export async function getStudentAssignments(user) {
  const student = await findStudent(user);
  if (!student) return { student: null, rows: [] };

  const { data: enrolled, error: enrErr } = await supabase
    .from("enrollments")
    .select("course_id")
    .eq("student_id", student.id);
  if (enrErr) throw enrErr;

  const courseIds = (enrolled ?? []).map((e) => e.course_id);
  if (courseIds.length === 0) return { student, rows: [] };

  const { data: assignments, error: aErr } = await supabase
    .from("assignments")
    .select("*, course:courses(code, title, teacher:teachers(name))")
    .in("course_id", courseIds)
    .order("due_date", { ascending: true });
  if (aErr) throw aErr;

  const ids = (assignments ?? []).map((a) => a.id);
  let subs = [];
  if (ids.length) {
    const { data, error } = await supabase
      .from("submissions")
      .select("*")
      .eq("student_id", student.id)
      .in("assignment_id", ids);
    if (error) throw error;
    subs = data ?? [];
  }

  const rows = (assignments ?? []).map((a) => ({
    ...a,
    submission: subs.find((s) => s.assignment_id === a.id) ?? null,
  }));
  return { student, rows };
}

// Assignment submit ya purani submission replace karna
export async function submitAssignment({ assignment, student, file }) {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${assignment.id}/${student.id}/${Date.now()}-${safeName}`;

  const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: file.type || undefined,
  });
  if (upErr) throw upErr;

  const row = {
    assignment_id: assignment.id,
    student_id: student.id,
    file_name: file.name,
    file_path: path,
    file_size: file.size,
    submitted_at: new Date().toISOString(),
  };

  if (assignment.submission) {
    const old = assignment.submission;
    const { error } = await supabase.from("submissions").update(row).eq("id", old.id);
    if (error) throw error;
    await supabase.storage.from(BUCKET).remove([old.file_path]); // purani file hata do
  } else {
    const { error } = await supabase.from("submissions").insert(row);
    if (error) throw error;
  }
}

// Student apni submission delete kare
export async function removeSubmission(submission) {
  const { error: stErr } = await supabase.storage.from(BUCKET).remove([submission.file_path]);
  if (stErr) throw stErr;
  const { error } = await supabase.from("submissions").delete().eq("id", submission.id);
  if (error) throw error;
}

// Teacher: ek assignment ki saari submissions (student ki detail ke sath)
export async function getSubmissionsForAssignment(assignmentId) {
  const { data, error } = await supabase
    .from("submissions")
    .select("*, student:students(name, student_code)")
    .eq("assignment_id", assignmentId)
    .order("submitted_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

// File download/open karna (signed URL se)
export async function openFile(filePath, fileName) {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(filePath, 60, { download: fileName });
  if (error) throw error;
  window.open(data.signedUrl, "_blank");
}