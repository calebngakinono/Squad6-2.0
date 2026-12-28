import type { Database } from "@squad-six/shared";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import type { Prefs } from "./prefs";

// The account copy of the strength preferences against a LOCAL Supabase only (see
// squads/api.integration.test.ts): saved and read back by the owner, invisible to anyone else.
const url = process.env.SQUADS_IT_URL;
const key = process.env.SQUADS_IT_KEY;
const isLocal = !!url && /^http:\/\/(127\.0\.0\.1|localhost)/.test(url);

const current: { client: SupabaseClient<Database> | null } = { client: null };
vi.mock("@/lib/supabase", () => ({
  get supabase() {
    return current.client;
  },
}));

async function signUp(name: string) {
  const client = createClient<Database>(url!, key!, { auth: { persistSession: false } });
  const { data, error } = await client.auth.signUp({ email: `${name}-${Date.now()}@example.com`, password: "test-password-123" });
  if (error) throw error;
  return { client, userId: data.user!.id };
}

const prefs: Prefs = { access: "dumbbells", level: "beginner", unit: "kg", setup: { mode: "plan", goal: "strength", days: 4, weekdays: [1, 2, 4, 5], minutes: 60, split: "auto", priorities: ["back"], limitations: ["knee"] }, progress: { index: 2, at: 1_700_000_000_000 }, method: "gym", equipment: [], overrides: { swaps: { bench_press: "db_bench_press" }, pain: [{ id: "dip", at: 1_700_000_000_000 }] } };

describe.skipIf(!isLocal)("strength preferences against local Supabase", () => {
  it("saves, reads back and replaces the owner's copy; others can't see or change it", async () => {
    const { fetchServerPrefs, pushServerPrefs } = await import("./prefs-api");
    const a = await signUp("prefs-a");
    const b = await signUp("prefs-b");

    current.client = a.client;
    expect(await fetchServerPrefs(a.userId)).toBeNull();
    const at = Date.parse("2026-12-02T10:00:00Z");
    await pushServerPrefs(a.userId, prefs, at);
    expect(await fetchServerPrefs(a.userId)).toEqual({ prefs, at });
    await pushServerPrefs(a.userId, { ...prefs, setup: { ...prefs.setup!, goal: "athletic" }, progress: null }, at + 1000);
    expect(await fetchServerPrefs(a.userId)).toMatchObject({ prefs: { setup: { goal: "athletic", priorities: ["back"] } }, at: at + 1000 });

    current.client = b.client;
    expect(await fetchServerPrefs(a.userId)).toBeNull();
    await expect(pushServerPrefs(a.userId, prefs, at + 5000)).rejects.toBeTruthy();

    current.client = a.client;
    expect((await fetchServerPrefs(a.userId))?.at).toBe(at + 1000);
  });
});
