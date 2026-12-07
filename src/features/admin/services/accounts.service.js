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

export const resetUserPassword = (profileId, password) =>
  callFn("admin-reset-password", { profile_id: profileId, password });

export const createUserAccount = (payload) => callFn("admin-create-user", payload);