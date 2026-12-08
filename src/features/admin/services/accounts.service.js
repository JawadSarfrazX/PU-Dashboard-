import { supabase } from "../../../services/supabase";

async function callFn(name, body) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error("Session expired. Please sign in again.");

  const res = await fetch(`/.netlify/functions/${name}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify(body),
  });

  const raw = await res.text();
  let json = null;
  try {
    json = raw ? JSON.parse(raw) : null;
  } catch {
    json = null;
  }
  if (!json) throw new Error("Server unreachable. Run 'npx netlify dev' for local development.");
  if (!res.ok) throw new Error(json.error || "Request failed.");
  return json;
}

// Password reset seedha Supabase function se hota hai (Netlify ki zaroorat nahi)
export async function resetUserPassword(profileId, password) {
  const { error } = await supabase.rpc("admin_set_user_password", {
    p_profile_id: profileId,
    p_password: password,
  });
  if (error) throw new Error(error.message);
  return { ok: true };
}

export const createUserAccount = (payload) => callFn("admin-create-user", payload);