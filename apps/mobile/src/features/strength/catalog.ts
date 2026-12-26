import { hasOwnGuide } from "./form";
import {
  BODYWEIGHT_EQUIPMENT,
  canDo,
  EQUIPMENT_LABEL,
  EXERCISES,
  FAMILY_LABEL,
  familySteps,
  isCompound,
  type Exercise,
  type Family,
  type Kit,
} from "./library";
import { videoFor } from "./videos";

// The exercise catalog's coverage report (docs/exercise-catalog.md): what every exercise has (a video,
// its own instructions, a set-up tip, a level, a place on a ladder) and where the gaps are. Generated from
// the library so it can't drift: catalog.test.ts fails when the committed report is out of date, and
// `pnpm exec vitest run catalog -u` (in apps/mobile) rewrites it.

const FAMILIES = Object.keys(FAMILY_LABEL) as Family[];

/** Bodyweight set-ups worth comparing: what each one can train on every ladder. */
const SETUPS: readonly { label: string; kit: Kit }[] = [
  { label: "No equipment", kit: [] },
  { label: "Pull-up bar", kit: ["pullup_bar"] },
  { label: "Pull-up bar + bands", kit: ["pullup_bar", "bands"] },
  { label: "Rings", kit: ["rings"] },
  { label: "Bar + dip bars", kit: ["pullup_bar", "dip_bars"] },
  { label: "Rings + bar + dip bars", kit: ["rings", "pullup_bar", "dip_bars"] },
  { label: "Everything", kit: BODYWEIGHT_EQUIPMENT },
];

/** The highest ladder step a set-up reaches, or 0 when it can't train that ladder at all. */
export function topStep(family: Family, kit: Kit): number {
  return Math.max(0, ...familySteps(family).filter((e) => canDo(e, kit)).map((e) => e.progression!.step));
}

const isBodyweight = (e: Exercise) => e.equipment.every((q) => (BODYWEIGHT_EQUIPMENT as readonly string[]).includes(q));
const pct = (n: number, d: number) => (d === 0 ? "–" : `${Math.round((n / d) * 100)}%`);
const yes = (b: boolean) => (b ? "✓" : "–");

export function catalogReport(): string {
  const groups = [
    { label: "Gym (needs gym equipment)", list: EXERCISES.filter((e) => !isBodyweight(e)) },
    { label: "Bodyweight / calisthenics", list: EXERCISES.filter(isBodyweight) },
  ];
  const all = EXERCISES;
  const row = (label: string, list: readonly Exercise[]) =>
    `| ${label} | ${list.length} | ${list.filter((e) => videoFor(e.id)).length} (${pct(list.filter((e) => videoFor(e.id)).length, list.length)}) | ${list.filter((e) => hasOwnGuide(e)).length} (${pct(list.filter((e) => hasOwnGuide(e)).length, list.length)}) | ${list.filter((e) => e.tip).length} | ${list.filter((e) => e.progression).length} |`;

  const out: string[] = [];
  out.push(
    "# Exercise catalog coverage",
    "",
    "Generated from `apps/mobile/src/features/strength/library.ts`, `form.ts` and `videos.json` by",
    "`catalog.ts`. Do not edit by hand: run `pnpm exec vitest run catalog -u` in `apps/mobile`",
    "(a test fails while this file is out of date).",
    "",
    "## Summary",
    "",
    "| Group | Exercises | Video | Own instructions | Set-up tip | On a ladder |",
    "|---|---|---|---|---|---|",
    ...groups.map((g) => row(g.label, g.list)),
    row("**All**", all),
    "",
    "Every exercise has instructions (steps and common mistakes): its own when the movement differs from",
    "its pattern, otherwise the pattern's shared guide. **Video** counts only licensed clips: all are from",
    "wger.de, CC BY-SA 4.0, credited in the app. No URL is ever made up; `videos.json` is the only list.",
    "",
    "## Videos: why bodyweight coverage is low",
    "",
    "All clips in `videos.json` were re-checked against wger.de's API on 2026-12-18 (address, license and",
    "author match). wger.de's whole library was checked the same day: 178 clips, all CC BY-SA 4.0. Only",
    "two are bodyweight exercises (pull-ups and dips, both already used), and there are no further exact",
    "matches for the gym exercises without a video. Closing the gap needs another licensed source:",
    "YMove was chosen on 2026-12-07 (`docs/exercise-media.md`) and is deferred until Caleb approves the",
    "subscription. Until then the app shows the muscles it works, the steps and the mistakes for those.",
    "",
    "On 2026-12-25 frames of every clip were compared with the exercise it plays for. One was wrong: the",
    "Romanian deadlift clip shows dumbbells, so it now belongs to the dumbbell version.",
    "",
    "## Bodyweight ladders",
    "",
    "Each step is harder than the one before; several exercises on one step reach the same difficulty with",
    "different equipment.",
    "",
  );
  for (const f of FAMILIES) {
    out.push(`### ${FAMILY_LABEL[f]}`, "", "| Step | Exercise | Needs | Level | Video |", "|---|---|---|---|---|");
    for (const e of familySteps(f)) {
      const needs = e.equipment.length ? e.equipment.map((q) => EQUIPMENT_LABEL[q]).join(" + ") : "Nothing";
      out.push(`| ${e.progression!.step} | ${e.name} | ${needs} | ${e.level} | ${yes(!!videoFor(e.id))} |`);
    }
    out.push("");
  }
  out.push(
    "## What each bodyweight set-up can train",
    "",
    "The highest ladder step reachable with that equipment (– means the ladder can't be trained at all).",
    "The program engine uses this to explain limits instead of prescribing equipment someone doesn't have.",
    "",
    `| Set-up | ${FAMILIES.map((f) => FAMILY_LABEL[f]).join(" | ")} |`,
    `|---|${FAMILIES.map(() => "---").join("|")}|`,
    ...SETUPS.map((s) => `| ${s.label} | ${FAMILIES.map((f) => topStep(f, s.kit) || "–").join(" | ")} |`),
    "",
    "With no equipment there is no vertical pull (pull-up ladder) and rows need a sturdy table; a pull-up",
    "bar or rings is the single most useful thing to add.",
    "",
    "## Every exercise",
    "",
    "| Exercise | Pattern | Type | Level | Needs | Video | Own instructions | Tip |",
    "|---|---|---|---|---|---|---|---|",
    ...all.map(
      (e) =>
        `| ${e.name} | ${e.pattern} | ${isCompound(e) ? "compound" : "isolation"}${e.unilateral ? ", one side" : ""} | ${e.level} | ${e.equipment.join(" + ") || "nothing"} | ${yes(!!videoFor(e.id))} | ${yes(hasOwnGuide(e))} | ${yes(!!e.tip)} |`,
    ),
    "",
  );
  return out.join("\n");
}
