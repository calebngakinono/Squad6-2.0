import type { Database } from "@squad-six/shared";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { PlatformWorkout } from "../evidence/match";

// The import flow end to end against a LOCAL Supabase only (see squads/api.integration.test.ts), with
// Apple Health, phone storage and notifications faked: detection offers a new watch workout once, adding
// it creates one imported workout, adding again (or a second app's copy) never makes a second one, and a
// deletion in Apple Health withdraws it.
const url = process.env.SQUADS_IT_URL;
const key = process.env.SQUADS_IT_KEY;
const isLocal = !!url && /^http:\/\/(127\.0\.0\.1|localhost)/.test(url);

const current: { client: SupabaseClient<Database> | null } = { client: null };
vi.mock("@/lib/supabase", () => ({
  get supabase() {
    return current.client;
  },
}));
const kv = new Map<string, string>();
vi.mock("expo-sqlite/kv-store", () => ({
  default: { getItemSync: (k: string) => kv.get(k) ?? null, setItemSync: (k: string, v: string) => void kv.set(k, v), removeItemSync: (k: string) => void kv.delete(k) },
}));
const notified: { id: string; title: string }[] = [];
vi.mock("@/lib/notifications", () => ({ notifyNow: async (n: { id: string; title: string }) => void notified.push(n) }));
vi.mock("react-native", () => ({ AppState: { currentState: "background", addEventListener: () => ({ remove() {} }) } }));

const now = Date.now();
// Record ids are unique per run: Apple Health ids are global, and an earlier run's ids stay in the database.
const run = Math.random().toString(36).slice(2, 8);
const rid = (name: string) => `${name}-${run}`;
const watchWorkout = (id: string, startMinAgo: number, minutes: number, bundleId = "com.ladder.app"): PlatformWorkout => ({
  provider: "healthkit",
  id,
  sourceName: bundleId === "com.ladder.app" ? "Ladder" : "Fitness",
  bundleId,
  deviceName: "Apple Watch",
  activity: "traditionalStrengthTraining",
  start: now - startMinAgo * 60_000,
  end: now - (startMinAgo - minutes) * 60_000,
  userEntered: false,
  distanceM: null,
  energyKcal: 300,
});
const health = { workouts: [] as PlatformWorkout[], deleted: [] as string[] };
vi.mock("../evidence/healthkit", () => ({
  appleHealthAvailable: () => true,
  watchWorkouts: () => () => {},
  workoutsSince: async () => ({ workouts: health.workouts, deleted: health.deleted, anchor: `a${Math.random()}` }),
  appleHealth: {
    heartRate: async (span: { start: number; end: number }) =>
      Array.from({ length: 45 }, (_, i) => ({ t: span.start + i * 60_000 + 30_000, bpm: 110 + (i % 20) })),
  },
}));

describe.skipIf(!isLocal)("importing Apple Health workouts against local Supabase", () => {
  let store: typeof import("./store");
  let uid: string;

  beforeAll(async () => {
    store = await import("./store");
    const client = createClient<Database>(url!, key!, { auth: { persistSession: false } });
    const { data } = await client.auth.signUp({ email: `imp-${Date.now()}@example.com`, password: "test-password-123" });
    current.client = client;
    await client.rpc("complete_onboarding", { flow_version: 2, answers: {}, display_name: "Imp", city_id: 5419384, home_timezone: "America/Denver", weekly_commitment: 3 });
    uid = data.user!.id;
    kv.set(`squadsix.health.apple.${uid}`, "on");
  });

  it("offers a new watch workout once, and adds it once", async () => {
    health.workouts = [watchWorkout(rid("HK-A"), 120, 45)];
    await store.syncImports(uid);
    expect(store.findPending(uid, rid("HK-A"))).toMatchObject({ squadActivity: "strength", title: "Strength training" });
    expect(notified.map((n) => n.title)).toEqual(["Workout detected"]);

    await store.syncImports(uid); // asked again by iOS: no second notification
    expect(notified).toHaveLength(1);

    const added = await store.importCandidate(uid, store.findPending(uid, rid("HK-A"))!);
    expect(added.status).toBe("imported");
    expect(store.findPending(uid, rid("HK-A"))).toBeUndefined();
    const { data } = await current.client!.from("workout_sessions").select("origin, state, active_seconds").eq("id", added.sessionId).single();
    expect(data).toMatchObject({ origin: "imported", state: "submitted", active_seconds: 2700 });
  });

  it("never makes a second workout for the same session (same record, or another app's copy)", async () => {
    const again = await store.importCandidate(uid, { ...watchWorkout(rid("HK-A"), 120, 45), squadActivity: "strength", title: "Strength training" });
    expect(again.status).toBe("already_recorded");
    // Apple Fitness also saved the same session: detection doesn't even offer it.
    health.workouts = [watchWorkout(rid("HK-B"), 118, 42, "com.apple.Fitness")];
    await store.syncImports(uid);
    expect(store.findPending(uid, rid("HK-B"))).toBeUndefined();
    const { count } = await current.client!.from("workout_sessions").select("id", { count: "exact", head: true }).eq("user_id", uid);
    expect(count).toBe(1);
  });

  it("forgets a dismissed workout, and withdraws one deleted from Apple Health", async () => {
    health.workouts = [watchWorkout(rid("HK-C"), 600, 30)];
    await store.syncImports(uid);
    store.dismissCandidate(uid, rid("HK-C"));
    await store.syncImports(uid);
    expect(store.findPending(uid, rid("HK-C"))).toBeUndefined();

    health.workouts = [];
    health.deleted = [rid("HK-A")];
    await store.syncImports(uid);
    const { data } = await current.client!.from("workout_sessions").select("state").eq("user_id", uid).single();
    expect(data?.state).toBe("abandoned");
  });
});
