import { createClient } from "@supabase/supabase-js";

const reply = (body, statusCode = 200) => ({
  statusCode,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

const SYSTEM_RULES = `Tum PUPC-Manage system university campus management portal ke AI assistant ho.
Portal ke key modules: Dashboard, Students, Teachers, Courses & Enrollments, Attendance, Results, Assignments, Fees, Notices & Events, Student Services, aur Campus CMS.
Sirf university portal, uske features aur is user ke apne live data ke baare mein jawab do.
Dusre users ka private data kabhi mat batao. Data khud change karne ka jhoota dawa mat karo, sirf accurate guidance aur live data dikhao.
User jis zaban mein sawal kare (Urdu, Roman Urdu ya English), usi mein jawab do. Jawab chhote, accurate aur helpful rakho.`;

const GEMINI_API = "https://generativelanguage.googleapis.com/v1beta";

// Agar auto-discovery fail ho jaye to ye list try hoti hai
const FALLBACK_MODELS = ["gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-2.5-flash", "gemini-2.5-flash-lite"];

let cachedModels = null;
let cachedAt = 0;

function parseModel(name) {
  const m = name.match(/^gemini-(\d+(?:\.\d+)?)-flash(-lite)?$/);
  return m ? { version: parseFloat(m[1]), lite: Boolean(m[2]) } : null;
}

// Google se abhi available stable flash models ki list lo (newest pehle)
async function discoverModels(apiKey) {
  if (cachedModels && Date.now() - cachedAt < 60 * 60 * 1000) return cachedModels;
  try {
    const res = await fetch(`${GEMINI_API}/models?pageSize=200`, {
      headers: { "x-goog-api-key": apiKey },
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const data = await res.json();
    const found = (data.models ?? [])
      .filter((m) => (m.supportedGenerationMethods ?? []).includes("generateContent"))
      .map((m) => m.name.replace(/^models\//, ""))
      .map((name) => ({ name, info: parseModel(name) }))
      .filter((x) => x.info)
      .sort((a, b) => b.info.version - a.info.version || Number(a.info.lite) - Number(b.info.lite))
      .map((x) => x.name);
    if (found.length) {
      cachedModels = found;
      cachedAt = Date.now();
      return found;
    }
  } catch (err) {
    console.error("Gemini model list failed:", err.message);
  }
  return FALLBACK_MODELS;
}

async function safeQuery(promise, fallback = null) {
  try {
    const { data, error } = await promise;
    if (error) return fallback;
    return data ?? fallback;
  } catch {
    return fallback;
  }
}

async function callGemini(apiKey, payload) {
  const discovered = await discoverModels(apiKey);
  const candidates = [
    ...new Set([process.env.GEMINI_MODEL, ...discovered.slice(0, 4), ...FALLBACK_MODELS].filter(Boolean)),
  ].slice(0, 6);

  let lastError = null;

  for (const model of candidates) {
    const res = await fetch(`${GEMINI_API}/models/${model}:generateContent`, {
      method: "POST",
      headers: {
        "x-goog-api-key": apiKey,
        "content-type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const raw = await res.text();
    let data = null;
    try {
      data = JSON.parse(raw);
    } catch {
      data = null;
    }

    if (res.ok && data) return { data, model };

    lastError = data?.error?.message ?? `Gemini error (status ${res.status})`;
    console.error(`Gemini ${model} failed:`, lastError);

    // API key ghalat ho to baaki models try karna bekaar hai
    if (res.status === 401 || res.status === 403 || (res.status === 400 && /api key/i.test(lastError))) {
      throw new Error(`GEMINI_API_KEY invalid ya permission nahi hai: ${lastError}`);
    }
  }

  throw new Error(lastError || "Gemini abhi available nahi hai");
}

export const handler = async (event) => {
  try {
    if (event.httpMethod !== "POST") return reply({ error: "Method not allowed" }, 405);

    const url = process.env.VITE_SUPABASE_URL;
    const anon = process.env.VITE_SUPABASE_ANON_KEY;
    const geminiKey = process.env.GEMINI_API_KEY;
    if (!url || !anon) return reply({ error: "Supabase env variables missing (.env / Netlify)" }, 500);
    if (!geminiKey) return reply({ error: "GEMINI_API_KEY missing (.env / Netlify)" }, 500);

    const auth = event.headers.authorization || event.headers.Authorization;
    if (!auth) return reply({ error: "Login required" }, 401);

    const supabase = createClient(url, anon, {
      global: { headers: { Authorization: auth } },
    });

    const { data: userData, error: userErr } = await supabase.auth.getUser();
    if (userErr || !userData?.user) return reply({ error: "Invalid session. Dobara login karein." }, 401);
    const user = userData.user;

    const { data: profile, error: profErr } = await supabase
      .from("profiles")
      .select("full_name, role")
      .eq("id", user.id)
      .single();
    if (profErr || !profile) return reply({ error: "Profile nahi mila" }, 403);

    const [notices, events, cmsItems] = await Promise.all([
      safeQuery(
        supabase
          .from("announcements")
          .select("title, message, created_at, course:courses(code)")
          .order("created_at", { ascending: false })
          .limit(5),
        []
      ),
      safeQuery(
        supabase
          .from("campus_events")
          .select("title, event_date, location, category")
          .order("event_date", { ascending: true })
          .limit(5),
        []
      ),
      safeQuery(
        supabase
          .from("cms_items")
          .select("title, category, summary")
          .eq("published", true)
          .limit(8),
        []
      ),
    ]);

    let context = "";
    if (profile.role === "student") {
      const student = await safeQuery(
        supabase
          .from("students")
          .select("id, student_code, dept, semester, status")
          .eq("profile_id", user.id)
          .maybeSingle(),
        null
      );

      let enrollments = [];
      let attendanceSummary = { total: 0, present: 0, late: 0, absent: 0, percent: null };
      let results = [];
      let fees = [];
      let assignments = [];
      let requests = [];

      if (student?.id) {
        enrollments = await safeQuery(
          supabase
            .from("enrollments")
            .select("id, course:courses(id, code, title, teacher:teachers(name))")
            .eq("student_id", student.id),
          []
        );

        const enrollmentIds = enrollments.map((e) => e.id);
        const courseIds = enrollments.map((e) => e.course?.id).filter(Boolean);

        const [attRows, resRows, feeRows, assignRows, reqRows] = await Promise.all([
          enrollmentIds.length
            ? safeQuery(supabase.from("attendance").select("status").in("enrollment_id", enrollmentIds), [])
            : [],
          enrollmentIds.length
            ? safeQuery(
                supabase
                  .from("results")
                  .select("title, marks, max_marks, enrollment_id")
                  .in("enrollment_id", enrollmentIds)
                  .limit(12),
                []
              )
            : [],
          safeQuery(
            supabase.from("fees").select("category, amount, paid, due_date").eq("student_id", student.id),
            []
          ),
          courseIds.length
            ? safeQuery(
                supabase
                  .from("assignments")
                  .select("title, due_date, course:courses(code)")
                  .in("course_id", courseIds)
                  .limit(10),
                []
              )
            : [],
          safeQuery(
            supabase
              .from("service_requests")
              .select("service_type, subject, status, created_at")
              .eq("user_id", user.id)
              .order("created_at", { ascending: false })
              .limit(5),
            []
          ),
        ]);

        const present = attRows.filter((a) => a.status === "present").length;
        const late = attRows.filter((a) => a.status === "late").length;
        const absent = attRows.filter((a) => a.status === "absent").length;
        const total = attRows.length;
        attendanceSummary = {
          total,
          present,
          late,
          absent,
          percent: total ? Math.round(((present + late) / total) * 100) : null,
        };
        results = resRows;
        fees = feeRows;
        assignments = assignRows;
        requests = reqRows;
      }

      const paidFees = fees.filter((f) => f.paid).reduce((s, f) => s + Number(f.amount), 0);
      const pendingFees = fees.filter((f) => !f.paid).reduce((s, f) => s + Number(f.amount), 0);

      context = `Student record: ${JSON.stringify(student)}
Enrolled courses: ${JSON.stringify(enrollments.map((e) => e.course).filter(Boolean))}
Attendance summary: ${JSON.stringify(attendanceSummary)}
Results: ${JSON.stringify(results)}
Fees summary: ${JSON.stringify({ paidTotal: paidFees, pendingTotal: pendingFees, items: fees })}
Assignments: ${JSON.stringify(assignments)}
Service requests: ${JSON.stringify(requests)}`;
    } else if (profile.role === "teacher") {
      const teacher = await safeQuery(
        supabase
          .from("teachers")
          .select("id, name, dept, email")
          .eq("profile_id", user.id)
          .maybeSingle(),
        null
      );

      let courses = [];
      let assignments = [];
      if (teacher?.id) {
        courses = await safeQuery(
          supabase
            .from("courses")
            .select("id, code, title, enrollments(count)")
            .eq("teacher_id", teacher.id),
          []
        );
        const courseIds = courses.map((c) => c.id);
        if (courseIds.length) {
          assignments = await safeQuery(
            supabase
              .from("assignments")
              .select("title, due_date, course:courses(code)")
              .in("course_id", courseIds)
              .limit(10),
            []
          );
        }
      }

      context = `Teacher record: ${JSON.stringify(teacher)}
Assigned courses: ${JSON.stringify(
        courses.map((c) => ({ code: c.code, title: c.title, students: c.enrollments?.[0]?.count ?? 0 }))
      )}
Assignments: ${JSON.stringify(assignments)}`;
    } else {
      const [sRes, tRes, cRes, feeRows, attRows, pendingReqRes, studentRows, teacherRows, appRows] =
        await Promise.all([
          supabase.from("students").select("*", { count: "exact", head: true }),
          supabase.from("teachers").select("*", { count: "exact", head: true }),
          supabase.from("courses").select("*", { count: "exact", head: true }),
          safeQuery(supabase.from("fees").select("amount, paid"), []),
          safeQuery(supabase.from("attendance").select("status"), []),
          supabase.from("service_requests").select("*", { count: "exact", head: true }).eq("status", "Pending"),
          safeQuery(supabase.from("students").select("name, dept, semester, status").limit(500), []),
          safeQuery(supabase.from("teachers").select("name, dept").limit(200), []),
          safeQuery(supabase.from("applications").select("stage"), []),
        ]);

      const paidTotal = feeRows.filter((f) => f.paid).reduce((s, f) => s + Number(f.amount), 0);
      const pendingTotal = feeRows.filter((f) => !f.paid).reduce((s, f) => s + Number(f.amount), 0);
      const attTotal = attRows.length;
      const attPresent = attRows.filter((a) => a.status === "present" || a.status === "late").length;

      const countBy = (rows, key) =>
        rows.reduce((acc, r) => {
          const k = r[key] || "Unknown";
          acc[k] = (acc[k] || 0) + 1;
          return acc;
        }, {});

      const studentsByDept = {};
      studentRows.forEach((st) => {
        const d = st.dept || "Unknown";
        (studentsByDept[d] ||= []).push(`${st.name} (Sem ${st.semester})`);
      });

      context = `Overall live campus stats:
students=${sRes.count ?? 0}, teachers=${tRes.count ?? 0}, courses=${cRes.count ?? 0},
feesPaid=Rs ${paidTotal}, feesPending=Rs ${pendingTotal},
attendancePercent=${attTotal ? Math.round((attPresent / attTotal) * 100) + "%" : "No records"},
pendingServiceRequests=${pendingReqRes.error ? 0 : pendingReqRes.count ?? 0}
Students per department: ${JSON.stringify(countBy(studentRows, "dept"))}
Teachers per department: ${JSON.stringify(countBy(teacherRows, "dept"))}
Student names by department: ${JSON.stringify(studentsByDept)}
Admission applications by stage: ${JSON.stringify(countBy(appRows, "stage"))}`;
    }

    const campusContext = `Recent Notices: ${JSON.stringify(notices)}
Upcoming Events: ${JSON.stringify(events)}
Campus CMS Guides: ${JSON.stringify(cmsItems)}`;

    const body = JSON.parse(event.body || "{}");
    const messages = (Array.isArray(body.messages) ? body.messages : [])
      .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .slice(-12)
      .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
    if (messages.length === 0 || messages[0].role !== "user") {
      return reply({ error: "Invalid messages" }, 400);
    }

    const system = `${SYSTEM_RULES}
User ka naam: ${profile.full_name}. Role: ${profile.role}.
${context}
${campusContext}`;

    const payload = {
      systemInstruction: { parts: [{ text: system }] },
      contents: messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      })),
      generationConfig: { maxOutputTokens: 2048 },
    };

    let data;
    try {
      ({ data } = await callGemini(geminiKey, payload));
    } catch (err) {
      return reply(
        { error: `AI abhi busy hai, thori dair baad dobara try karein. (${err.message})` },
        503
      );
    }

    const text = (data.candidates?.[0]?.content?.parts ?? [])
      .map((p) => p.text ?? "")
      .join("\n")
      .trim();

    return reply({ reply: text || "Maaf kijiye, jawab nahi mil saka." });
  } catch (err) {
    console.error("CHAT FUNCTION CRASH:", err);
    return reply({ error: `Server error: ${err.name}: ${err.message}` }, 500);
  }
};