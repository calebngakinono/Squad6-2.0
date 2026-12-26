import { describe, expect, it } from "vitest";
import { ACCESS, canDo, exerciseById, kitFor, type BodyweightEquipment, type Kit } from "./library";
import { estimateMinutes, type LastTime } from "./plan";
import { buildProgram, splitOptions, weeklySets, type ProgramInput } from "./program";
import { dayLine, programDay } from "./schedule";
import { goalLabel, levelLabel } from "./setup";
import { avoidedBy, buildItem, EXERCISE_RANGE, historyKey, type BuildContext, type Level } from "./templates";

let n = 0;
const ctx = (): BuildContext => ({ level: "intermediate", unit: "kg", history: new Map(), newId: () => `id${n++}` });
const gym = ACCESS[0].equipment;
const bw = (...q: BodyweightEquipment[]): Kit => kitFor({ method: "bodyweight", access: "gym", equipment: q });
const program = (over: Partial<ProgramInput> = {}) =>
  buildProgram({ method: "gym", kit: gym, level: "intermediate", goal: "muscle", days: 4, minutes: 60, ...over }, ctx());
const ids = (p: ReturnType<typeof program>, k: number) => p.sessions[k].plan.items.map((i) => i.exerciseId);

describe("splits", () => {
  it("follows the usual split for each number of days", () => {
    const labels = (days: number) => program({ days }).sessions.map((x) => x.label);
    expect(labels(2)).toEqual(["Full body A", "Full body B"]);
    expect(labels(3)).toEqual(["Full body A", "Full body B", "Full body C"]);
    expect(labels(4)).toEqual(["Upper A", "Lower A", "Upper B", "Lower B"]);
    expect(labels(5)).toEqual(["Push A", "Pull A", "Legs A", "Upper B", "Lower B"]);
    expect(labels(6)).toEqual(["Push A", "Pull A", "Legs A", "Push B", "Pull B", "Legs B"]);
  });

  it("offers alternatives where they make sense, and every option trains each area twice a week", () => {
    expect(splitOptions(2)).toHaveLength(1);
    for (const days of [2, 3, 4, 5, 6]) {
      for (const o of splitOptions(days)) {
        const p = program({ days, split: o.split });
        expect(p.sessions).toHaveLength(days);
        const sessionsTraining = (pattern: string) => p.sessions.filter((x) => x.plan.items.some((i) => exerciseById(i.exerciseId)?.pattern === pattern)).length;
        for (const pattern of ["horizontal_push", "squat"]) expect(sessionsTraining(pattern) + sessionsTraining(pattern === "squat" ? "lunge" : "incline_push"), `${days} ${o.split} ${pattern}`).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it("varies A and B days instead of repeating the same session", () => {
    const p = program({ days: 6, level: "advanced", minutes: 90 });
    expect(ids(p, 0)).not.toEqual(ids(p, 3)); // Push A and Push B
    expect(ids(p, 1)).not.toEqual(ids(p, 4));
    expect(ids(p, 2)).not.toEqual(ids(p, 5));
    expect(ids(p, 0)[0]).not.toBe(ids(p, 3)[0]); // different lead lift
  });

  it("repeats a session that appears twice in the week exactly, so its numbers can progress", () => {
    const p = program({ days: 6, split: "upper_lower" });
    expect(ids(p, 0)).toEqual(ids(p, 4));
  });

  it("puts biceps on back days", () => {
    const p = program({ days: 6, minutes: 60 });
    for (const k of [1, 4]) expect(p.sessions[k].plan.items.some((i) => exerciseById(i.exerciseId)?.pattern === "biceps"), p.sessions[k].label).toBe(true);
  });
});

describe("sessions", () => {
  it("never needs equipment someone doesn't have, never repeats an exercise in a session, and fits the level", () => {
    const kits: [string, Kit][] = [["gym", gym], ["dumbbells", ACCESS[1].equipment], ["none", bw()], ["bar", bw("pullup_bar")], ["rings+bar+dips", bw("rings", "pullup_bar", "dip_bars")]];
    for (const [name, kit] of kits) {
      for (const level of ["beginner", "intermediate", "advanced"] as Level[]) {
        for (const days of [2, 3, 4, 5, 6]) {
          for (const minutes of [30, 60, 90]) {
            const p = program({ kit, level, days, minutes, method: name === "gym" || name === "dumbbells" ? "gym" : "bodyweight" });
            for (const x of p.sessions) {
              const label = `${name} ${level} ${days}d ${minutes}m ${x.label}`;
              expect(new Set(x.plan.items.map((i) => i.exerciseId)).size, label).toBe(x.plan.items.length);
              expect(x.plan.items.length, label).toBeLessThanOrEqual(EXERCISE_RANGE[level][1]);
              for (const i of x.plan.items) expect(canDo(exerciseById(i.exerciseId)!, kit), `${label} ${i.name}`).toBe(true);
              if (name === "gym") expect(x.plan.items.length, label).toBeGreaterThanOrEqual(EXERCISE_RANGE[level][0]);
            }
          }
        }
      }
    }
  });

  it("gives a full gym the level's range of exercises, more with more time", () => {
    const count = (level: Level, minutes: number) => program({ level, minutes, days: 4 }).sessions[0].plan.items.length;
    expect(count("beginner", 30)).toBe(4);
    expect(count("beginner", 60)).toBeGreaterThan(count("beginner", 30));
    expect(count("advanced", 90)).toBeGreaterThanOrEqual(8);
    for (const x of program({ level: "advanced", minutes: 60 }).sessions) expect(estimateMinutes(x.plan), x.label).toBeLessThanOrEqual(65);
  });

  it("emphasises priorities with an extra exercise and extra sets", () => {
    const plain = weeklySets(program());
    const chest = weeklySets(program({ priorities: ["chest"] }));
    expect(chest.chest! - plain.chest!).toBeGreaterThanOrEqual(4);
  });

  it("leaves out what a limitation rules out, and says why", () => {
    const p = program({ limitations: ["knee", "lower_back"] });
    for (const x of p.sessions) for (const i of x.plan.items) expect(avoidedBy({ id: i.exerciseId! }, ["knee", "lower_back"]), i.name).toBe(false);
    expect(p.notes.join(" ")).toMatch(/knee and lower back/);
    expect(p.notes.join(" ")).toMatch(/not medical advice|isn't medical advice/);
  });

  it("explains what bodyweight with no equipment can't train, and doesn't with a bar", () => {
    expect(program({ method: "bodyweight", kit: bw() }).notes.join(" ")).toMatch(/pull-up bar/);
    expect(program({ method: "bodyweight", kit: bw("pullup_bar") }).notes).toEqual([]);
  });

  it("says when the sessions run longer than asked", () => {
    const long = program({ level: "advanced", minutes: 30 });
    const longest = Math.max(...long.sessions.map((x) => estimateMinutes(x.plan)));
    expect(longest).toBeGreaterThanOrEqual(40);
    expect(long.notes[0]).toMatch(`about ${longest} minutes, longer than the 30 you picked: advanced sessions have at least 6 exercises`);
    // Five minutes either way is what "about" means.
    for (const level of ["beginner", "intermediate"] as const) expect(program({ level, minutes: 60 }).notes).toEqual([]);
  });

  it("is deterministic: the same answers give the same program", () => {
    const strip = (p: ReturnType<typeof program>) => p.sessions.map((x) => x.plan.items.map((i) => [i.exerciseId, i.sets.length, i.target]));
    expect(strip(program({ days: 5 }))).toEqual(strip(program({ days: 5 })));
  });
});

// Sample programs for the test profiles in the 2026-12-18 brief, written to docs/program-samples.md (the
// test fails while the file is out of date; `pnpm exec vitest run program -u` rewrites it).
const DAY = 86_400_000;
const MON = new Date(2026, 11, 14, 9); // a Monday morning

type Profile = { id: string; who: string; input: ProgramInput; weekdays: number[] };
const PROFILES: Profile[] = [
  { id: "A", who: "Beginner, full gym, 3 days, 45 min, general fitness", input: { method: "gym", kit: gym, level: "beginner", goal: "general", days: 3, minutes: 45 }, weekdays: [1, 3, 5] },
  { id: "B", who: "Intermediate, full gym, 5 days, 75 min, build muscle", input: { method: "gym", kit: gym, level: "intermediate", goal: "muscle", days: 5, minutes: 75 }, weekdays: [1, 2, 3, 5, 6] },
  { id: "C", who: "Advanced, full gym, 6 days, 90 min, strength", input: { method: "gym", kit: gym, level: "advanced", goal: "strength", days: 6, minutes: 90 }, weekdays: [1, 2, 3, 4, 5, 6] },
  { id: "D", who: "Beginner, bodyweight, 3 days, no equipment", input: { method: "bodyweight", kit: bw(), level: "beginner", goal: "general", days: 3, minutes: 45 }, weekdays: [1, 3, 5] },
  { id: "E", who: "Intermediate, calisthenics, 5 days, pull-up bar and bands", input: { method: "bodyweight", kit: bw("pullup_bar", "bands"), level: "intermediate", goal: "muscle", days: 5, minutes: 60 }, weekdays: [1, 2, 3, 5, 6] },
  { id: "F", who: "Advanced, calisthenics, rings, bar and dip bars, 4 days", input: { method: "bodyweight", kit: bw("rings", "pullup_bar", "dip_bars"), level: "advanced", goal: "strength", days: 4, minutes: 75 }, weekdays: [1, 2, 4, 5] },
  { id: "G", who: "Returning: intermediate, full gym, 4 days, last workout 30 days ago", input: { method: "gym", kit: gym, level: "intermediate", goal: "muscle", days: 4, minutes: 60, priorities: ["back"], limitations: ["shoulder"] }, weekdays: [1, 2, 4, 5] },
];

function sampleDoc(): string {
  const out = [
    "# Sample programs (test profiles A–H, plus ladders)",
    "",
    "Generated by `apps/mobile/src/features/strength/program.test.ts` from the real program engine; do not edit",
    "by hand (`pnpm exec vitest run program -u` in `apps/mobile` rewrites it). Weights are blank on purpose:",
    "the app only ever fills in weights from what the person lifted before. Rules and sources:",
    "[`training-programming.md`](training-programming.md).",
    "",
  ];
  for (const p of PROFILES) {
    const prog = buildProgram(p.input, { ...ctx(), level: p.input.level });
    out.push(`## ${p.id}. ${p.who}`, "", `${levelLabel(p.input.level)} · ${goalLabel(p.input.goal)} · ${prog.splitLabel} · ${p.input.minutes} min`, "");
    if (p.input.priorities?.length || p.input.limitations?.length) out.push(`Priorities: ${p.input.priorities?.join(", ") || "none"}. Going easy on: ${p.input.limitations?.join(", ") || "nothing"}.`, "");
    prog.sessions.forEach((x, k) => {
      const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      out.push(`**${days[p.weekdays[k]]} · ${x.label}** (${x.plan.items.length} exercises, about ${estimateMinutes(x.plan)} min)`, "");
      for (const i of x.plan.items) {
        const unit = i.measure === "time" ? " s" : "";
        out.push(`- ${i.name}: ${i.sets.length} × ${i.target![0]}–${i.target![1]}${unit}, rest ${i.restS} s`);
      }
      out.push("");
    });
    const volume = Object.entries(weeklySets(prog)).map(([m, v]) => `${m} ${v}`).join(", ");
    out.push(`Weekly direct sets per muscle: ${volume}`, "");
    for (const note of prog.notes) out.push(`> ${note}`, "");
    if (p.id === "G") {
      const day = programDay({ weekdays: p.weekdays, finishes: [MON.getTime() - 30 * DAY], setupAt: MON.getTime() - 60 * DAY, now: MON });
      out.push(`Opening the app on a Monday: ${prog.sessions[0].label}. "${dayLine(day, MON)}"`, "");
    }
  }
  out.push(
    "## H. Imports runs only (no Gym setup)",
    "",
    "No program is built and nothing asks for one. Runs recorded by a watch or another app come in from Apple",
    "Health with their own name (\"Run\"), points, leaderboard credit, history and squad activity exactly as",
    "before; Home shows the \"Start your training program\" card as an option, never a requirement.",
    "",
    "## A week in the schedule (profile A, Mon/Wed/Fri)",
    "",
  );
  const sched = PROFILES[0];
  const schedSessions = buildProgram(sched.input, ctx()).sessions;
  const at = (d: number, h = 18) => new Date(2026, 11, 14 + d, h).getTime();
  const cases: [string, number[], number][] = [
    ["Monday, first time", [], 0],
    ["Tuesday after Monday's session", [at(0)], 1],
    ["Wednesday", [at(0)], 2],
    ["Wednesday evening, trained", [at(0), at(2)], 2],
    ["Saturday, Friday missed", [at(0), at(2)], 5],
    ["Monday, Friday missed", [at(0), at(2)], 7],
  ];
  for (const [label, finishes, d] of cases) {
    const now = new Date(2026, 11, 14 + d, 20);
    const day = programDay({ weekdays: sched.weekdays, finishes, setupAt: at(0, 7), now });
    const line = dayLine(day, now);
    out.push(`- ${label}: ${schedSessions[finishes.length % schedSessions.length].label}.${line ? ` "${line}"` : ""}`);
  }
  out.push("", ...ladderWeeks(), ...progressionWeeks());
  return out.join("\n");
}

/**
 * Twelve weeks of profile D with a SIMULATED athlete (not real data): every session they do one more rep
 * than the app suggests on every set, and hold five seconds longer. Shows the ladder moving up on its own.
 */
function ladderWeeks(): string[] {
  const p = PROFILES[3];
  const history = new Map<string, LastTime>();
  const out = [
    "## I. Calisthenics ladders over twelve weeks (profile D, simulated athlete)",
    "",
    "A simulated athlete, not real data: every session they do one more rep than suggested on every set",
    "(holds: five seconds longer). Moves up a ladder are marked ↑. Full body A each week:",
    "",
  ];
  for (let week = 1; week <= 12; week++) {
    const prog = buildProgram(p.input, { ...ctx(), level: p.input.level, history });
    prog.sessions.forEach((x, k) => {
      if (k === 0) {
        const line = x.plan.items
          .map((i) => `${i.coach?.some((c) => c.tone === "up") ? "↑ " : ""}${i.name} ${i.sets.length}×${i.sets[0].reps ?? `${i.sets[0].seconds} s`}`)
          .join(", ");
        out.push(`- Week ${week}: ${line}`);
      }
      for (const i of x.plan.items) {
        history.set(historyKey(i.name), {
          at: week * 7 + k,
          sets: i.sets.map((s) => ({ reps: s.reps == null ? null : s.reps + 1, seconds: s.seconds == null ? null : s.seconds + 5, weightKg: null })),
        });
      }
    });
  }
  const notes = buildProgram(p.input, { ...ctx(), level: p.input.level, history })
    .sessions.flatMap((x) => x.plan.items.filter((i) => i.coach?.some((c) => c.tone === "info")).map((i) => `${i.name}: ${i.coach!.find((c) => c.tone === "info")!.text}`));
  if (notes.length > 0) out.push("", "What the cards say after week 12 where the ladder stops:", "", ...[...new Set(notes)].map((n) => `- ${n}`));
  out.push("");
  return out;
}

describe("sample programs", () => {
  it("keeps docs/program-samples.md up to date", async () => {
    await expect(sampleDoc()).toMatchFileSnapshot("../../../../../docs/program-samples.md");
  });
});

/**
 * A SIMULATED lifter (not real data) on profile B's bench press, twice a week: steady success, two sessions
 * that fall short, missed sessions, a month away, and coming back. Shows every adaptive rule on one lift.
 */
function progressionWeeks(): string[] {
  const bench = exerciseById("bench_press")!;
  const history = new Map<string, LastTime>();
  const out = [
    "## J. Adaptive progression on one lift (profile B's bench press, simulated lifter)",
    "",
    "A simulated lifter, not real data. Intermediate, build muscle: main lift 4 × 6–10. They start at 60 kg.",
    "Each line is what the app suggests that day, the card's explanation, then what they did.",
    "",
  ];
  type Outcome = "top" | "plus1" | "short";
  const script: [number, Outcome, string][] = [
    [0, "plus1", ""],
    [3, "top", ""],
    [4, "plus1", ""],
    [3, "top", ""],
    [4, "short", ""],
    [3, "short", ""],
    [4, "plus1", ""],
    [10, "plus1", "missed two sessions"],
    [30, "plus1", "a month away"],
    [3, "plus1", ""],
  ];
  let day = 0;
  for (const [gap, outcome, why] of script) {
    day += gap;
    const now = Date.UTC(2026, 0, 5) + day * DAY;
    const item = buildItem(bench, "main", { level: "intermediate", unit: "kg", goal: "muscle", history, newId: () => "x", now });
    const weight = item.sets[0].weightKg ?? 60;
    const [lo, hi] = item.target!;
    const done = item.sets.map((s, k) => {
      const reps = outcome === "top" ? hi : outcome === "short" ? (k < 2 ? lo : lo - 2) : Math.min(hi, (s.reps ?? lo) + 1);
      return { reps, seconds: null, weightKg: weight };
    });
    const suggested = `${item.sets.length} × ${item.sets[0].reps} @ ${item.sets[0].weightKg == null ? "weight left blank (they enter 60 kg)" : `${weight} kg`}`;
    const note = item.coach?.map((c) => c.text).join(" ") ?? (item.progressed ? "Up 2.5 kg: you reached the top of the range on every set last time." : "");
    out.push(
      `- Day ${day}${why ? ` (after ${why})` : ""}: suggested ${suggested}.${note ? ` *${note}*` : ""} Did ${done.map((d) => d.reps).join("/")} reps.`,
    );
    const prev = history.get(historyKey(bench.name));
    history.set(historyKey(bench.name), { at: now, sets: done, ...(prev ? { before: { at: prev.at, sets: prev.sets } } : {}) });
  }
  out.push(
    "",
    "Missed sessions on their own change nothing: the next session waits, with the same numbers. Only a gap of 14",
    "days or more on an exercise counts as a break.",
    "",
  );
  return out;
}
