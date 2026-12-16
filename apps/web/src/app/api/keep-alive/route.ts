import { createClient } from "@supabase/supabase-js";
import { supabaseKey, supabaseUrl } from "@/lib/env";

/**
 * Supabase's free plan pauses a project after 7 days without activity, which takes the app and the
 * WhatsApp bot down. A daily Vercel cron (see vercel.json) calls this route to make one tiny query.
 * The anonymous role cannot read tables, so it calls is_invited() (the same check the sign-in page
 * uses) with an address that can never be invited: the answer is always false, but it reads a table.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Forbidden", { status: 403 });
  }
  const supabase = createClient(supabaseUrl(), supabaseKey(), { auth: { persistSession: false } });
  const { error } = await supabase.rpc("is_invited", { email: "keep-alive@example.invalid" });
  if (error) {
    console.error("keep-alive query failed", error.message);
    return new Response("Error", { status: 500 });
  }
  return new Response("OK", { status: 200 });
}
