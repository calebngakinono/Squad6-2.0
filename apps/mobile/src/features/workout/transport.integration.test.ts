import type { Database } from "@squad-six/shared";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { matchAndAttach, type EvidenceProvider } from "./evidence/attach";
import type { PlatformWorkout } from "./evidence/match";
import { drain, type Command } from "./queue";

// The real transport + queue against a LOCAL Supabase only (see squads/api.integration.test.ts).
const url = process.env.SQUADS_IT_URL;
const key = process.env.SQUADS_IT_KEY;
const isLocal = !!url && /^http:\/\/(127\.0\.0\.1|localhost)/.test(url);

const current: { client: SupabaseClient<Database> | null } = { client: null };
vi.mock("@/lib/supabase", () => ({
  get supabase() {
    return current.client;
  },
}));

const uuid = () => crypto.randomUUID();

describe.skipIf(!isLocal)("workout transport against local Supabase", () => {
  let transport: typeof import("./transport");
  beforeAll(async () => {
    transport = await import("./transport");
    const client = createClient<Database>(url!, key!, { auth: { persistSession: false } });
    const { data } = await client.auth.signUp({ email: `wk-${Date.now()}@example.com`, password: "test-password-123" });
    current.client = client;
    await client.rpc("complete_onboarding", {
      flow_version: 2,
      answers: {},
      display_name: "W",
      city_id: 5419384,
      home_timezone: "America/Denver",
      weekly_commitment: 3,
    });
    expect(data.user).toBeTruthy();
  });

  it("starts a calisthenics workout as strength, named Calisthenics, and recovers the name", async () => {
    const t = transport.createTransport("test-device");
    const cid = uuid();
    const r = await drain([{ type: "start", id: cid, clientSessionId: cid, activity: "strength", at: Date.now(), variant: "calisthenics" }], { sessions: {}, sets: {} }, t);
    expect(r.rejected).toEqual([]);
    const open = await transport.fetchOpenWorkout();
    expect(open?.session).toMatchObject({ client_session_id: cid, activity: "strength", activity_name: "Calisthenics" });
    await drain([{ type: "transition", id: uuid(), clientSessionId: cid, kind: "cancel", at: Date.now() }], r.context, t);
  });

  it("syncs a queued strength workout, survives a lost response, and recovers from the server", async () => {
    const t = transport.createTransport("test-device");
    const cid = uuid();
    const now = Date.now();
    const setId = uuid();
    const pauseId = uuid();
    const queue: Command[] = [
      { type: "start", id: cid, clientSessionId: cid, activity: "strength", at: now - 20 * 60_000 },
      { type: "log_set", id: setId, clientSessionId: cid, exercise: "Squat", reps: 5, weightKg: 100, at: now - 15 * 60_000 },
      { type: "transition", id: pauseId, clientSessionId: cid, kind: "pause", at: now - 10 * 60_000 },
    ];
    let r = await drain(queue, { sessions: {}, sets: {} }, t);
    expect(r.rejected).toEqual([]);
    expect(r.context.sessions[cid]).toMatchObject({ state: "paused", version: 2 });

    // Recovery: what a fresh install would load.
    const open = await transport.fetchOpenWorkout();
    expect(open?.session.client_session_id).toBe(cid);
    expect(open?.events.map((e) => e.kind)).toEqual(["start", "pause"]);
    expect(open?.sets.map((s) => s.client_set_id)).toEqual([setId]);

    // The phone lost the pause response and re-sends it with the old version: no error, no duplicate.
    r = await drain(
      [{ type: "transition", id: pauseId, clientSessionId: cid, kind: "pause", at: now - 10 * 60_000 }],
      { sessions: { [cid]: { ...r.context.sessions[cid], version: 1 } }, sets: r.context.sets },
      t,
    );
    expect(r.rejected).toEqual([]);

    r = await drain(
      [
        { type: "transition", id: uuid(), clientSessionId: cid, kind: "resume", at: now - 5 * 60_000 },
        { type: "transition", id: uuid(), clientSessionId: cid, kind: "finish", at: now },
      ],
      r.context,
      t,
    );
    expect(r.context.sessions[cid]).toMatchObject({ state: "submitted" });
    // 20 → 10 min ago active (600 s) + 5 → 0 min ago active (300 s), give or take request timing.
    expect(r.context.sessions[cid].active_seconds).toBeGreaterThanOrEqual(899);
    expect(r.context.sessions[cid].active_seconds).toBeLessThanOrEqual(905);
    expect(await transport.fetchOpenWorkout()).toBeNull();
    // Scoring is switched off by default, so there is no score to show (never a made-up one).
    expect(await transport.fetchWorkoutScore(r.context.sessions[cid].id)).toBeNull();
  });

  it("logs a timed set and corrects a set without changing when it was logged", async () => {
    const t = transport.createTransport("test-device");
    const cid = uuid();
    const now = Date.now();
    const bench = uuid();
    const plank = uuid();
    const r = await drain(
      [
        { type: "start", id: cid, clientSessionId: cid, activity: "strength", at: now - 10 * 60_000 },
        { type: "log_set", id: bench, clientSessionId: cid, exercise: "Bench press", reps: 10, weightKg: 60, at: now - 8 * 60_000 },
        { type: "log_set", id: plank, clientSessionId: cid, exercise: "Plank", reps: null, durationS: 45, weightKg: null, at: now - 5 * 60_000 },
        { type: "update_set", id: uuid(), clientSessionId: cid, setId: bench, exercise: "Bench press", reps: 8, durationS: null, weightKg: 62.5 },
      ],
      { sessions: {}, sets: {} },
      t,
    );
    expect(r.rejected).toEqual([]);
    const open = await transport.fetchOpenWorkout();
    const byId = new Map(open!.sets.map((s) => [s.client_set_id, s]));
    expect(byId.get(plank)).toMatchObject({ reps: null, duration_s: 45 });
    expect(byId.get(bench)).toMatchObject({ reps: 8, weight_kg: 62.5 });
    // Still logged 8 minutes ago (within request timing), not at the moment of the correction.
    expect(now - Date.parse(byId.get(bench)!.effective_at)).toBeGreaterThan(7 * 60_000);
    await drain([{ type: "transition", id: uuid(), clientSessionId: cid, kind: "cancel", at: Date.now() }], r.context, t);
  });

  it("attaches a matching Apple Health workout once, labeled as synced, and never a hand-typed one", async () => {
    const t = transport.createTransport("test-device");
    const start = Date.now() - 30 * 60_000;
    const end = Date.now() - 60_000;
    const finishWorkout = async () => {
      const cid = uuid();
      const r = await drain(
        [
          { type: "start", id: cid, clientSessionId: cid, activity: "strength", at: start },
          { type: "transition", id: uuid(), clientSessionId: cid, kind: "finish", at: end },
        ],
        { sessions: {}, sets: {} },
        t,
      );
      expect(r.context.sessions[cid].state).toBe("submitted");
      return r.context.sessions[cid].id;
    };
    const serverId = await finishWorkout();
    expect((await transport.fetchWorkoutsAwaitingEvidence()).map((s) => s.id)).toContain(serverId);

    const watch: PlatformWorkout = {
      provider: "healthkit", id: `HK-${uuid()}`, sourceName: "Test Watch", bundleId: "com.apple.health.test", deviceName: "Apple Watch",
      activity: "traditionalStrengthTraining", start: start + 60_000, end: end - 60_000, userEntered: false, distanceM: null, energyKcal: 240.5,
    };
    const typed: PlatformWorkout = { ...watch, id: `HK-${uuid()}`, start, end, userEntered: true };
    const health = (workouts: PlatformWorkout[]): EvidenceProvider => ({
      findWorkouts: async () => workouts,
      heartRate: async (span) => Array.from({ length: 20 }, (_, i) => ({ t: span.start + i * 60_000, bpm: 110 + i })),
    });
    const span = { start, end };
    const attach = (id: string) => (e: Parameters<typeof transport.attachEvidence>[1]) => transport.attachEvidence(id, e);

    expect(await matchAndAttach(span, health([typed]), attach(serverId))).toEqual({ status: "none" });
    expect(await matchAndAttach(span, health([typed, watch]), attach(serverId))).toEqual({ status: "attached" });
    expect(await matchAndAttach(span, health([typed, watch]), attach(serverId))).toEqual({ status: "attached" }); // retry

    const [evidence] = await transport.fetchEvidence(serverId);
    expect(evidence).toMatchObject({ provider: "healthkit", source_name: "Test Watch", hr_avg: 119.5 });
    expect(evidence.overlap).toBeGreaterThan(0.9);
    const synced = (await transport.fetchWorkoutMetrics(serverId)).filter((m) => m.source === "healthkit");
    expect(synced.map((m) => m.metric).sort()).toEqual(["active_energy_kcal", "avg_heart_rate", "hr_coverage", "max_heart_rate", "platform_overlap"]);
    expect(synced.every((m) => m.provenance === "synced")).toBe(true);
    expect((await transport.fetchWorkoutsAwaitingEvidence()).map((s) => s.id)).not.toContain(serverId);

    // The same watch workout cannot back a second Squad Six workout.
    const second = await finishWorkout();
    expect(await matchAndAttach(span, health([watch]), attach(second))).toEqual({ status: "none" });
    expect(await transport.fetchEvidence(second)).toEqual([]);
  });

  it("reads the season's standings through the app's API (no points while scoring is off, never an error)", async () => {
    const standings = await import("@/features/standings/api");
    // This athlete chose Denver during onboarding and has no squad.
    expect(await standings.loadMyStandingsPlace()).toMatchObject({ city: "Denver", country_code: "US", country: "United States" });
    for (const scope of ["city", "country"] as const) {
      const me = (await standings.loadLeaderboard("athletes", scope, "this_season")).find((row) => row.is_me);
      expect(me).toMatchObject({ rank: null, points: 0, is_ranked: false, city: "Denver" });
      expect((await standings.loadLeaderboard("squads", scope, "this_season")).some((row) => row.is_me)).toBe(false);
    }
  });

  it("classifies a server refusal as rejected", async () => {
    const t = transport.createTransport("test-device");
    const cid = uuid();
    await drain([{ type: "start", id: cid, clientSessionId: cid, activity: "run", at: Date.now() }], { sessions: {}, sets: {} }, t);
    const other = uuid();
    const r = await drain([{ type: "start", id: other, clientSessionId: other, activity: "run", at: Date.now() }], { sessions: {}, sets: {} }, t);
    expect(r.rejected.map((x) => x.code)).toEqual(["active_workout_exists"]);
  });
});
