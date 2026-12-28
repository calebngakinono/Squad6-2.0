import type { Database } from "@squad-six/shared";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

// Squad commitments through the app's own calls, against a LOCAL Supabase only (see api.integration.test.ts).
const url = process.env.SQUADS_IT_URL;
const key = process.env.SQUADS_IT_KEY;
const isLocal = !!url && /^http:\/\/(127\.0\.0\.1|localhost)/.test(url);

const current: { client: SupabaseClient<Database> | null } = { client: null };
vi.mock("@/lib/supabase", () => ({
  get supabase() {
    return current.client;
  },
}));

async function athlete(name: string) {
  const client = createClient<Database>(url!, key!, { auth: { persistSession: false } });
  const { data } = await client.auth.signUp({ email: `commit-${name}-${Date.now()}@example.com`, password: "test-password-123" });
  await client.rpc("complete_onboarding", {
    flow_version: 2, answers: {}, display_name: name, city_id: 5419384, home_timezone: "America/Denver", weekly_commitment: 3,
  });
  return { client, id: data.user!.id };
}

describe.skipIf(!isLocal)("squad commitments against local Supabase", () => {
  it("the captain sets them, others read them before joining, and anyone can report a rule", async () => {
    const api = await import("./commitments-api");
    const captain = await athlete("Cap");
    current.client = captain.client;
    const { data: squadId } = await captain.client.rpc("create_squad", { squad_name: `Commit ${Date.now() % 100000}`, squad_city_id: 5419384, squad_description: "" });

    expect(await api.loadCommitments(squadId!)).toEqual({ commitments: null, rules: [] });
    const version = await api.saveCommitments({
      weekly_workouts: 4, preferred_days: [1, 3], group_days: [6], rest_days: [7], schedule: "Mornings", reminders: true,
      rules: ["Complete four workouts each week.", "", "Let the squad know when you are unavailable."],
      consequence: "Whoever misses organizes our next group activity.",
    });
    expect(version).toBe(1);
    // The captain has agreed to what they wrote, and the squad can see that.
    const { loadSquadHome } = await import("./api");
    expect(await loadSquadHome(captain.id)).toMatchObject({ kind: "in-squad", squad: { members: [{ userId: captain.id, agreed: 1 }] } });
    expect((await api.loadMySquadsCommitments(captain.id)).commitments).toMatchObject({ weekly_workouts: 4, version: 1 });
    await expect(
      api.saveCommitments({ weekly_workouts: 4, preferred_days: [], group_days: [6], rest_days: [6], schedule: "", reminders: false, rules: [], consequence: "" }),
    ).rejects.toBeTruthy();

    const outsider = await athlete("Out");
    current.client = outsider.client;
    const seen = await api.loadCommitments(squadId!);
    expect(seen.commitments).toMatchObject({ weekly_workouts: 4, group_days: [6], rest_days: [7], schedule: "Mornings", version: 1 });
    expect(seen.rules.map((r) => [r.kind, r.body])).toEqual([
      ["consequence", "Whoever misses organizes our next group activity."],
      ["rule", "Complete four workouts each week."],
      ["rule", "Let the squad know when you are unavailable."],
    ]);
    await api.reportRule(seen.rules[0].id, "Too much pressure");
    await expect(api.agreeToCommitments(1)).rejects.toMatchObject({ message: "not_in_squad" });
    await expect(api.loadMySquadsCommitments(outsider.id)).rejects.toMatchObject({ message: "not_captain" });
    await expect(
      api.saveCommitments({ weekly_workouts: 1, preferred_days: [], group_days: [], rest_days: [], schedule: "", reminders: false, rules: [], consequence: "" }),
    ).rejects.toMatchObject({ message: "not_captain" });
  });
});
