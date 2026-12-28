// @vitest-environment node
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// The webhook route against a LOCAL Supabase only. Run with:
//   RC_IT_URL=http://127.0.0.1:25321 RC_IT_PUBLISHABLE=<local publishable key> RC_IT_SECRET=<local secret key> pnpm --filter @squad-six/web test
const url = process.env.RC_IT_URL;
const publishable = process.env.RC_IT_PUBLISHABLE;
const secret = process.env.RC_IT_SECRET;
const isLocal = !!url && !!publishable && !!secret && /^http:\/\/(127\.0\.0\.1|localhost)/.test(url);
const AUTH = "Bearer local-webhook-test-secret-0123456789";

describe.skipIf(!isLocal)("POST /api/revenuecat against local Supabase", () => {
  const saved = { ...process.env };
  beforeAll(() => {
    Object.assign(process.env, {
      NEXT_PUBLIC_SUPABASE_URL: url,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishable,
      SUPABASE_SECRET_KEY: secret,
      REVENUECAT_WEBHOOK_AUTH: AUTH,
    });
  });
  afterAll(() => {
    process.env = saved;
  });

  const post = async (body: unknown, auth = AUTH) => {
    const { POST } = await import("./route");
    return POST(new Request("http://localhost/api/revenuecat", { method: "POST", headers: { authorization: auth, "content-type": "application/json" }, body: JSON.stringify(body) }));
  };

  it("refuses a wrong secret, then records a purchase once", async () => {
    const athlete = createClient(url!, publishable!, { auth: { persistSession: false } });
    const { data } = await athlete.auth.signUp({ email: `rc-${Date.now()}@example.com`, password: "test-password-123" });
    const event = {
      id: `evt-${Date.now()}`,
      type: "INITIAL_PURCHASE",
      app_user_id: data.user!.id,
      event_timestamp_ms: Date.now(),
      expiration_at_ms: Date.now() + 30 * 86_400_000,
      entitlement_ids: ["nutrition"],
      product_id: "nutrition_monthly",
      store: "APP_STORE",
      environment: "PRODUCTION",
    };

    expect((await post({ event }, "Bearer wrong")).status).toBe(401);
    expect((await post({ nope: true })).status).toBe(400);

    const first = await post({ api_version: "1.0", event });
    expect(first.status).toBe(200);
    expect(await first.json()).toEqual({ outcome: "applied" });
    expect(await (await post({ api_version: "1.0", event })).json()).toEqual({ outcome: "duplicate" });

    const access = await athlete.rpc("nutrition_access");
    expect(access.data).toMatchObject({ member: true, subscriptions_live: false, daily_scans: 40 });
  });
});
