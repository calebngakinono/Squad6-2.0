import type { Database } from "@squad-six/shared";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

// Season recaps through the app's own calls, against a LOCAL Supabase only (see squads/api.integration.test.ts).
// The numbers themselves are covered by supabase/tests/season_recaps.test.sql.
const url = process.env.SQUADS_IT_URL;
const key = process.env.SQUADS_IT_KEY;
const isLocal = !!url && /^http:\/\/(127\.0\.0\.1|localhost)/.test(url);

const current: { client: SupabaseClient<Database> | null } = { client: null };
vi.mock("@/lib/supabase", () => ({
  get supabase() {
    return current.client;
  },
}));

describe.skipIf(!isLocal)("season recaps against local Supabase", () => {
  it("reads my season and, once I have one, my squad's", async () => {
    const api = await import("./api");
    const client = createClient<Database>(url!, key!, { auth: { persistSession: false } });
    await client.auth.signUp({ email: `recap-${Date.now()}@example.com`, password: "test-password-123" });
    await client.rpc("complete_onboarding", {
      flow_version: 2, answers: {}, display_name: "Recap", city_id: 5419384, home_timezone: "America/Denver", weekly_commitment: 3,
    });
    current.client = client;

    const mine = await api.loadRecap("athlete", "this_season");
    expect(mine).toMatchObject({ kind: "athlete", status: "running", points: 0, workouts: 0 });
    // The weeks of the season so far, and nothing in them.
    expect(mine!.by_week.length).toBeGreaterThan(0);
    expect(mine!.by_week.every((k) => k === 0)).toBe(true);
    await expect(api.loadRecap("athlete", "2026-10")).rejects.toBeTruthy();

    const { data } = await client.auth.getUser();
    const me = data.user!.id;
    expect(await api.loadRecap("squad", "this_season")).toBeNull();
    expect(await api.loadMySquad(me)).toBeNull();

    const name = `Recap ${Date.now() % 100000}`;
    const { data: created } = await client.rpc("create_squad", { squad_name: name, squad_city_id: 5419384, squad_description: "" });
    expect(await api.loadRecap("squad", "last_season")).toMatchObject({ kind: "squad", members: 1, workouts: 0, squad_id: created });
    const squad = await api.loadMySquad(me);
    expect(squad).toMatchObject({ id: created, name });
    expect(Date.parse(squad!.since)).toBeLessThanOrEqual(Date.now() + 60_000);
  });
});
