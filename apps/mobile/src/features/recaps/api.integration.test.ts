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

    const mine = await api.loadAthleteRecap("this_season");
    expect(mine).toMatchObject({ status: "running", points: 0, workouts: 0, titles: [] });
    expect(await api.loadSquadRecap("this_season")).toBeNull();
    await expect(api.loadAthleteRecap("2026-10")).rejects.toBeTruthy();

    await client.rpc("create_squad", { squad_name: `Recap ${Date.now() % 100000}`, squad_city_id: 5419384, squad_description: "" });
    const squad = await api.loadSquadRecap("last_season");
    expect(squad).toMatchObject({ members: 1, workouts: 0 });
  });
});
