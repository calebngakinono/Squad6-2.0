import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The diary's sync and save behaviour, with the server and phone storage faked. Nutrition felt slow because
// every screen that opened re-read the diary from the server, and every change rewrote it to storage at once.

const calls = vi.hoisted(() => ({ select: [] as string[], rpc: [] as string[], writes: 0 }));

vi.mock("expo-sqlite/kv-store", () => ({
  default: {
    getItemSync: () => null,
    setItemSync: () => {
      calls.writes++;
    },
  },
}));
vi.mock("@/lib/supabase", () => {
  // A query builder that records which table was read and answers with no rows.
  const builder = (table: string) => {
    const q: Record<string, unknown> = {};
    const chain = () => q;
    for (const m of ["select", "is", "gte", "lte", "eq", "order", "upsert"]) q[m] = chain;
    q.maybeSingle = () => Promise.resolve({ data: null, error: null });
    q.then = (resolve: (v: unknown) => void) => resolve({ data: [], error: null });
    calls.select.push(table);
    return q;
  };
  return {
    supabase: {
      from: builder,
      rpc: (name: string) => {
        calls.rpc.push(name);
        return Promise.resolve({ data: "server-id", error: null });
      },
      storage: { from: () => ({ remove: () => Promise.resolve({}) }) },
    },
  };
});

const tick = () => new Promise((r) => setTimeout(r, 0));

describe("diary sync and storage", async () => {
  const diary = await import("./diary");

  beforeEach(() => {
    calls.select = [];
    calls.rpc = [];
    calls.writes = 0;
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-11T12:00:00Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("reads the diary from the server once when several Nutrition screens open together", async () => {
    diary.openDiary("user-a");
    diary.openDiary("user-a");
    diary.openDiary("user-a");
    await tick();
    expect(calls.select.filter((t) => t === "meals")).toHaveLength(1);
    expect(calls.select.filter((t) => t === "nutrition_goals")).toHaveLength(1);
  });

  it("doesn't re-read on every screen within a minute, but does after", async () => {
    diary.openDiary("user-b");
    await tick();
    vi.setSystemTime(new Date("2026-12-11T12:00:30Z"));
    diary.openDiary("user-b");
    await tick();
    expect(calls.select.filter((t) => t === "meals")).toHaveLength(1);
    vi.setSystemTime(new Date("2026-12-11T12:02:00Z"));
    diary.openDiary("user-b");
    await tick();
    expect(calls.select.filter((t) => t === "meals")).toHaveLength(2);
  });

  it("pull to refresh always reads again", async () => {
    diary.openDiary("user-c");
    await tick();
    await diary.refreshAll("2026-12-11");
    expect(calls.select.filter((t) => t === "meals")).toHaveLength(2);
  });

  it("writes to phone storage once for a burst of changes, not once per change", async () => {
    diary.openDiary("user-d");
    await tick();
    calls.writes = 0;
    diary.setPrefs({ water: true });
    diary.setPrefs({ weight: true });
    diary.skipSetup(true);
    expect(calls.writes).toBe(0);
    await tick();
    expect(calls.writes).toBe(1);
  });

  it("a saved meal reaches phone storage before the screen moves on", async () => {
    diary.openDiary("user-e");
    await tick();
    calls.writes = 0;
    const r = diary.saveMeal({
      client_meal_id: "00000000-0000-4000-8000-000000000001",
      eaten_at: "2026-12-11T12:00:00.000Z",
      local_date: "2026-12-11",
      slot: "lunch",
      title: "Lunch",
      method: "manual",
      photo_path: null,
      note: null,
      items: [{ name: "Rice", amount: "100 g", grams: 100, kcal: 130, protein_g: 2.7, carbs_g: 28, fat_g: 0.3, source: "manual", source_ref: null, confidence: null, estimated: false }],
    });
    expect(r.ok).toBe(true);
    // Written before saveMeal returns: the meal waits on the phone until it's sent.
    expect(calls.writes).toBe(1);
  });
});
