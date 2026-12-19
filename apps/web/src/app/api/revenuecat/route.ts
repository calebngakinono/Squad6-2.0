import { createClient } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env";
import { authorized, webhookBodySchema, webhookSettings } from "@/lib/revenuecat";

// POST /api/revenuecat: RevenueCat's webhook for the Squad Six Nutrition subscription (src/lib/revenuecat.ts).
// Answers: 200 { outcome } once handled (including duplicates and events that aren't ours, so RevenueCat stops
// retrying), 401 wrong Authorization, 400 not an event, 503 off (not configured), 500 the database failed
// (RevenueCat retries).

const json = (status: number, body: unknown) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const settings = webhookSettings();
  if (!settings) return json(503, { error: "subscriptions_off" });
  if (!authorized(request.headers.get("authorization"), settings.auth)) return json(401, { error: "unauthorized" });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(400, { error: "bad_request" });
  }
  const parsed = webhookBodySchema.safeParse(body);
  if (!parsed.success) return json(400, { error: "bad_request" });

  const supabase = createClient(getPublicEnv().NEXT_PUBLIC_SUPABASE_URL, settings.secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.rpc("apply_revenuecat_event", { event: parsed.data.event });
  if (error) return json(500, { error: "failed" });
  return json(200, { outcome: data });
}
