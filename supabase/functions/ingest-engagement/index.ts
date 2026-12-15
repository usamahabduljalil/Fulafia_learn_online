import { corsHeaders, json } from "../_shared/cors.ts";
import { requireUser } from "../_shared/supabase.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    await requireUser(request);
    const payload = await request.json();
    if (!payload.window_id) return json({ error: "Refresh the classroom to update engagement tracking." }, 409);
    const client = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: request.headers.get("Authorization")! } }, auth: { persistSession: false },
    });
    const { data, error } = await client.rpc("record_engagement_window", { _payload: payload });
    if (error) return json({ error: error.message }, 400);
    return json(data);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Engagement upload failed" }, 400);
  }
});
