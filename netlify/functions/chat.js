export async function handler(event) {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: "Method not allowed" }),
    };
  }

  try {
    const { messages = [], userContext = null } = JSON.parse(event.body || "{}");
    const geminiKey = process.env.GEMINI_API_KEY;
    const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY ||
      process.env.SUPABASE_ANON_KEY;

    if (!geminiKey) {
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({
          error: "Missing GEMINI_API_KEY in environment variables",
        }),
      };
    }

    async function fetchTable(table, select = "*", limit = 25) {
      if (!supabaseUrl || !supabaseKey) return [];
      try {
        const res = await fetch(
          `${supabaseUrl}/rest/v1/${table}?select=${encodeURIComponent(select)}&limit=${limit}`,
          {
            headers: {
              apikey: supabaseKey,
              Authorization: `Bearer ${supabaseKey}`,
            },
          }
        );
        if (!res.ok) return [];
        const data = await res.json();
        return Array.isArray(data) ? data : [];
      } catch {
        return [];
      }
    }

    const [students, teachers, courses, announcements] = await Promise.all([
      fetchTable("students", "id,full_name,email,department,semester", 50),
      fetchTable("teachers", "id,full_name,email,department", 50),
      fetchTable("courses", "*", 30),
      fetchTable("announcements", "*", 15),
    ]);

    const liveDbContext = {
      counts: {
        totalStudents: students.length,
        totalTeachers: teachers.length,
        totalCourses: courses.length,
        totalAnnouncements: announcements.length,
      },
      students,
      teachers,
      courses,
      announcements,
    };

    const systemInstruction = `You are the official AI Assistant for the PU University Management Dashboard.
You have access to live database records from the university system below.
Rules:
1. Answer questions accurately using the live database snapshot when asked about students, teachers, departments, courses, or announcements.
2. Also help with academic guidance, portal navigation, attendance, fees, and general queries.
3. Be concise, well-structured, and polite, matching the user's language (English or Roman Urdu/Urdu).
4. Never reveal raw API keys or internal secrets.

Logged-in User Context: ${JSON.stringify(userContext || {})}
Live University Database Snapshot: ${JSON.stringify(liveDbContext)}`;

    const contents = messages
      .filter((m) => m && typeof m.content === "string" && m.content.trim())
      .map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content.trim() }],
      }));

    const aiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${geminiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemInstruction }] },
          contents,
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 800,
          },
        }),
      }
    );

    const aiData = await aiRes.json();

    if (!aiRes.ok) {
      return {
        statusCode: aiRes.status,
        headers,
        body: JSON.stringify({
          error: aiData?.error?.message || "Gemini API request failed",
        }),
      };
    }

    const reply =
      aiData?.candidates?.[0]?.content?.parts
        ?.map((p) => p?.text || "")
        .join("")
        .trim() || "Sorry, I could not generate a response.";

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ reply }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: err.message || "Internal server error" }),
    };
  }
}