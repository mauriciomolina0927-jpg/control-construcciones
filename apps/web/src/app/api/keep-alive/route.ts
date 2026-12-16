import { createClient } from "@supabase/supabase-js";
import { supabaseKey, supabaseUrl } from "@/lib/env";

/**
 * Supabase's free plan pauses a project after 7 days without activity, which takes the app and the
 * WhatsApp bot down. A daily Vercel cron (see vercel.json) calls this route to make one tiny query.
 * Row-level security returns no rows to this anonymous client; the query still counts as activity.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Forbidden", { status: 403 });
  }
  const supabase = createClient(supabaseUrl(), supabaseKey(), { auth: { persistSession: false } });
  const { error } = await supabase.from("houses").select("id").limit(1);
  if (error) {
    console.error("keep-alive query failed", error.message);
    return new Response("Error", { status: 500 });
  }
  return new Response("OK", { status: 200 });
}
