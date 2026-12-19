import type { Database } from "@squad-six/shared";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

// Achievements as the app reads them, against a LOCAL Supabase only (see squads/api.integration.test.ts).
// Awarding is tested in supabase/tests/achievements.test.sql.
const url = process.env.SQUADS_IT_URL;
const key = process.env.SQUADS_IT_KEY;
const isLocal = !!url && /^http:\/\/(127\.0\.0\.1|localhost)/.test(url);

const current: { client: SupabaseClient<Database> | null } = { client: null };
vi.mock("@/lib/supabase", () => ({
  get supabase() {
    return current.client;
  },
}));

describe.skipIf(!isLocal)("achievements against local Supabase", () => {
  it("reads definitions, starts empty, and refuses anything the server didn't award", async () => {
    const api = await import("./api");
    const settings = await import("../settings/api");
    const client = createClient<Database>(url!, key!, { auth: { persistSession: false } });
    const { data } = await client.auth.signUp({ email: `ach-${Date.now()}@example.com`, password: "test-password-123" });
    const me = data.user!.id;
    current.client = client;
    await client.rpc("complete_onboarding", {
      flow_version: 2, answers: {}, display_name: "Ari", city_id: 5419384, home_timezone: "America/Denver", weekly_commitment: 3,
    });

    const defs = await api.loadDefinitions();
    expect(defs.get("workouts_10")).toMatchObject({ kind: "milestone", subject: "athlete", criteria: { accepted_workouts: 10 } });
    expect(defs.get("founding_athlete")?.criteria).toEqual({ limit: 1000 });
    expect(await api.loadAthleteAchievements(me)).toEqual([]);
    expect(await api.loadAchievementProgress()).toEqual({ accepted_workouts: 0, weeks_in_a_row: 0 });
    expect(await api.loadMyFeatured(me)).toBeNull();

    await expect(api.setFeatured(me, { achievementId: crypto.randomUUID(), key: "workouts_1000", name: "x", artwork: "" })).rejects.toMatchObject({
      message: "achievement_not_found",
    });
    const { error } = await client
      .from("athlete_achievements")
      .insert({ user_id: me, definition_key: "workouts_1000", criteria_version: 1, award_key: `fake:${me}`, earned_at: new Date().toISOString() });
    expect(error).not.toBeNull();
    await api.setFeatured(me, null);

    await settings.settingsApi.setHideAchievements(me, true);
    expect((await settings.loadSettings(me)).hideAchievements).toBe(true);
    await settings.settingsApi.setHideAchievements(me, false);
  });
});
