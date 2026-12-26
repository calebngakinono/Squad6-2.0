import type { Database } from "@squad-six/shared";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

// The Hall of Fame and where the season is through the app's own calls, against a LOCAL Supabase only
// (see api.integration.test.ts). Championships themselves are covered by supabase/tests/season_archive.test.sql.
const url = process.env.SQUADS_IT_URL;
const key = process.env.SQUADS_IT_KEY;
const isLocal = !!url && /^http:\/\/(127\.0\.0\.1|localhost)/.test(url);

const current: { client: SupabaseClient<Database> | null } = { client: null };
vi.mock("@/lib/supabase", () => ({
  get supabase() {
    return current.client;
  },
}));

describe.skipIf(!isLocal)("Hall of Fame against local Supabase", () => {
  it("reads my city's and country's champions, and where a season and its month are", async () => {
    const api = await import("./api");
    const client = createClient<Database>(url!, key!, { auth: { persistSession: false } });
    await client.auth.signUp({ email: `hof-${Date.now()}@example.com`, password: "test-password-123" });
    current.client = client;
    // No city yet: nothing to show, no error.
    expect(await api.loadHallOfFame("city")).toEqual([]);
    await client.rpc("complete_onboarding", {
      flow_version: 2, answers: {}, display_name: "Hof", city_id: 5419384, home_timezone: "America/Denver", weekly_commitment: 3,
    });
    expect(Array.isArray(await api.loadHallOfFame("country"))).toBe(true);
    await expect(api.loadHallOfFame("world" as "city")).rejects.toBeTruthy();
    // Today's season and month are running. Whether they are official is always said.
    const now = await api.loadCompetition();
    expect(now.map(({ kind, status }) => [kind, status])).toEqual([["season", "active"], ["month", "active"]]);
    expect(now.every((p) => typeof p.ranked === "boolean" && typeof p.titles === "boolean")).toBe(true);
    // A day from the past names the ones it was in, and they are over.
    const then = await api.loadCompetition("2026-10-15");
    expect(then.map((p) => p.id)).toEqual(["2026-fall", "2026-10"]);
    expect(then.every((p) => ["closing", "final"].includes(p.status) && p.days_left === 0)).toBe(true);
  });
});
