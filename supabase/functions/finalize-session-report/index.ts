import { corsHeaders, json } from "../_shared/cors.ts";
import { requireUser } from "../_shared/supabase.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const { admin, user } = await requireUser(request);
    const { session_id, end_session } = await request.json();
    const { data: session } = await admin.from("class_sessions").select("id, class_id, status, classes!inner(teacher_id)").eq("id", session_id).single();
    if (!session || (session.classes as { teacher_id: string }).teacher_id !== user.id) return json({ error: "Access denied" }, 403);
    if (session.status !== "completed" && !(end_session === true && session.status === "active")) {
      return json({ error: "End the active classroom before generating its final report." }, 409);
    }
    const authorization = request.headers.get("Authorization")!;
    const userClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authorization } }, auth: { persistSession: false },
    });
    const { data, error } = await userClient.rpc("complete_session_report", { _session_id: session_id, _end_session: end_session === true });
    if (error) throw error;
    return json({ reports_generated: data });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Unexpected error" }, 400);
  }
});
