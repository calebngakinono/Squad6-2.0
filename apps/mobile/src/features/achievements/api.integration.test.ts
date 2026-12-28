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

    await expect(api.setFeatured(me, { achievementId: crypto.randomUUID(), key: "workouts_1000", name: "x", artwork: "", period: null })).rejects.toMatchObject({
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

  it("reads what goes with an achievement on its page", async () => {
    const api = await import("./api");
    const history = await import("../history/api");
    const squads = await import("../squads/api");
    const client = createClient<Database>(url!, key!, { auth: { persistSession: false } });
    const { data } = await client.auth.signUp({ email: `ach-page-${Date.now()}@example.com`, password: "test-password-123" });
    const me = data.user!.id;
    current.client = client;
    await client.rpc("complete_onboarding", {
      flow_version: 2, answers: {}, display_name: "Ari", city_id: 5419384, home_timezone: "America/Denver", weekly_commitment: 3,
    });
    const defs = await api.loadDefinitions();
    const mine = { kind: "athlete", id: me } as const;

    expect(await api.loadAward("athlete", crypto.randomUUID())).toBeNull();
    expect(await api.loadAward("squad", crypto.randomUUID())).toBeNull();
    expect(await history.loadMyWorkoutOf(new Date().toISOString())).toBeNull();
    expect(await api.loadOwnerName(mine)).toBe("Ari");

    // The next one of the same kind, and how far I am.
    const next = (key: string, owner: { kind: "athlete" | "squad"; id: string } = mine) => api.loadNext(defs.get(key)!, api.loadCabinet(owner));
    expect(await next("workouts_5")).toMatchObject({ def: { key: "workouts_1" }, toward: { done: 0, total: 1, unit: "workouts" } });
    expect(await next("streak_8")).toMatchObject({ def: { key: "streak_4" }, toward: { done: 0, total: 4, unit: "weeks" } });
    expect(await next("founding_athlete")).toBeNull();
    // What was read is there at once for the next page.
    expect(api.knownCabinet(mine)?.earned).toEqual([]);
    expect(api.knownCabinet({ kind: "squad", id: me })).toBeNull();

    expect(await api.loadMyTeam()).toEqual({ squadId: null, ids: [] });
    expect(await api.loadHolders("workouts_1", null, [])).toEqual([]);
    const squadId = (await squads.squadApi.create(`Prints ${Date.now()}`, 5419384, ""))!;
    expect(await api.loadMyTeam()).toEqual({ squadId, ids: [me] });
    expect(await api.loadHolders("workouts_1", null, [me])).toEqual([]);
    expect(await api.loadHolders("perfect_month", "2026-11", [me])).toEqual([]);
    expect(await api.loadOwnerName({ kind: "squad", id: squadId })).toMatch(/^Prints /);
    expect(await next("squad_workouts_100", { kind: "squad", id: squadId })).toMatchObject({ def: { key: "squad_workouts_50" }, toward: null });
  });

  it("reads a month's awards of a place, and what is new", async () => {
    const api = await import("./api");
    const { areaOf } = await import("./month");
    const squads = await import("../squads/api");
    const client = createClient<Database>(url!, key!, { auth: { persistSession: false } });
    const { data } = await client.auth.signUp({ email: `ach-month-${Date.now()}@example.com`, password: "test-password-123" });
    const me = data.user!.id;
    current.client = client;
    await client.rpc("complete_onboarding", {
      flow_version: 2, answers: {}, display_name: "Ari", city_id: 5419384, home_timezone: "America/Denver", weekly_commitment: 3,
    });
    const squadId = (await squads.squadApi.create(`Prints ${Date.now()}`, 5419384, ""))!;

    const goals = await api.loadMonthlyGoals();
    expect(goals.map(({ key }) => key)).toEqual([
      "squad_of_the_month", "athlete_of_the_month", "most_improved_squad", "most_consistent", "unbroken_squad", "most_improved", "rookie_of_the_month", "perfect_month",
    ]);
    expect(goals.filter(({ exclusive }) => !exclusive).map(({ key }) => key)).toEqual(["unbroken_squad", "perfect_month"]);

    // A new athlete in a new squad has none of these. Others in the same city may.
    expect(await api.loadAwardsIn({ from: "2026-01-01T00:00:00Z" }, me, squadId)).toEqual([]);
    expect(await api.loadFullMonths([me], squadId, "2025-12")).toEqual([]);
    expect(await api.loadMonthlyAwards([], "2025-12")).toEqual([]);
    for (const places of [["city:5419384"], ["city:5419384", "country:US"]] as const) {
      const all = await api.loadMonthlyAwards(places, "2026-10");
      for (const { award, def, winner } of all) {
        expect(places).toContain(areaOf(award));
        expect(award.period_id! >= "2026-10").toBe(true);
        expect(def).toMatchObject({ kind: "monthly_award", exclusive: true });
        expect(winner).toBeTruthy();
      }
    }
  });
});
