import { createClient } from "@supabase/supabase-js";

const reply = (body, statusCode = 200) => ({
  statusCode,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const handler = async (event) => {
  try {
    if (event.httpMethod !== "POST") return reply({ error: "Method not allowed" }, 405);

    const url = process.env.VITE_SUPABASE_URL;
    const anon = process.env.VITE_SUPABASE_ANON_KEY;
    const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !anon || !serviceRole) {
      return reply({ error: "Server env variables (Supabase URL/keys) missing hain." }, 500);
    }

    const auth = event.headers.authorization || event.headers.Authorization;
    if (!auth) return reply({ error: "Login required" }, 401);

    const caller = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const { data: { user } } = await caller.auth.getUser();
    if (!user) return reply({ error: "Invalid session" }, 401);
    const { data: me } = await caller.from("profiles").select("role").eq("id", user.id).single();
    if (me?.role !== "admin") return reply({ error: "Sirf admin account bana sakta hai" }, 403);

    const { role, name, dept, email, password, semester, record_id } = JSON.parse(event.body || "{}");
    if (!["teacher", "student"].includes(role)) return reply({ error: "Invalid role" }, 400);
    if (!name?.trim() || !email?.trim()) return reply({ error: "Name aur email zaroori hain" }, 400);
    if (typeof password !== "string" || password.length < 6) {
      return reply({ error: "Password kam az kam 6 characters ka hona chahiye" }, 400);
    }

    const admin = createClient(url, serviceRole, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // User banao: trigger khud profile + teacher/student row bana deta hai
    const { data, error } = await admin.auth.admin.createUser({
      email: email.trim(),
      password,
      email_confirm: true,
      user_metadata: {
        full_name: name.trim(),
        requested_role: role,
        dept: dept || "",
        semester: String(semester || 1),
      },
    });
    if (error) return reply({ error: error.message }, 400);
    const newId = data.user.id;

    // Pehle se bani hui row (bina login) ko is account se link karo
    if (record_id) {
      const table = role === "teacher" ? "teachers" : "students";
      await admin.from(table).delete().eq("profile_id", newId); // trigger wali duplicate hatao
      const patch = { profile_id: newId };
      if (role === "teacher") patch.email = email.trim();
      const { error: linkErr } = await admin.from(table).update(patch).eq("id", record_id);
      if (linkErr) {
        await admin.auth.admin.deleteUser(newId);
        return reply({ error: linkErr.message }, 500);
      }
    }

    return reply({ ok: true, profile_id: newId });
  } catch (err) {
    return reply({ error: err.message || "Server error" }, 500);
  }
};