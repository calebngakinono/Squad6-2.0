import { z } from "zod";
import { andList } from "./text";

// Squad commitments and custom rules (v2 workstream 6). Social only: nothing here earns or costs points,
// money or eligibility. The captain sets them with set_squad_commitments(); anyone signed in can read them.

export const SQUAD_MAX_RULES = 5;
export const SQUAD_RULE_MAX = 160;
export const SQUAD_SCHEDULE_MAX = 120;

/** ISO weekday numbers, 1 Monday … 7 Sunday. */
const day = z.number().int().min(1).max(7);
const days = z.array(day).max(7);

export const squadCommitmentsSchema = z.object({
  squad_id: z.string(),
  weekly_workouts: z.number().int().nullable(),
  preferred_days: days,
  group_days: days,
  rest_days: days,
  schedule: z.string().nullable(),
  reminders: z.boolean(),
  version: z.number().int(),
  updated_at: z.string(),
});
export type SquadCommitments = z.infer<typeof squadCommitmentsSchema>;

export const squadRuleSchema = z.object({
  id: z.string(),
  kind: z.enum(["rule", "consequence"]),
  body: z.string(),
  position: z.number().int(),
});
export type SquadRule = z.infer<typeof squadRuleSchema>;

/** What the captain sends (validated before it goes to set_squad_commitments). */
export const commitmentsInputSchema = z
  .object({
    weekly_workouts: z.number().int().min(1).max(7).nullable(),
    preferred_days: days,
    group_days: days,
    rest_days: days,
    schedule: z.string().trim().max(SQUAD_SCHEDULE_MAX),
    reminders: z.boolean(),
    rules: z.array(z.string().trim().max(SQUAD_RULE_MAX)).max(SQUAD_MAX_RULES),
    consequence: z.string().trim().max(SQUAD_RULE_MAX),
  })
  .refine((v) => !v.rest_days.some((d) => v.group_days.includes(d)), { message: "rest_and_group_day", path: ["rest_days"] })
  .refine((v) => [...v.rules.filter(Boolean), v.consequence].filter(Boolean).every((r) => r.length >= 3), {
    message: "rule_too_short",
    path: ["rules"],
  });
export type CommitmentsInput = z.infer<typeof commitmentsInputSchema>;

const NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** "Monday" for 1. */
export const dayName = (d: number) => NAMES[d - 1] ?? "";
export const dayShort = (d: number) => SHORT[d - 1] ?? "";

/** "Saturday", "Monday and Thursday", "Mon, Wed and Fri" (short names from three days on). */
export function dayList(list: readonly number[]): string {
  const sorted = [...new Set(list)].filter((d) => d >= 1 && d <= 7).sort((a, b) => a - b);
  const names = sorted.map(sorted.length >= 3 ? dayShort : dayName);
  return andList(names);
}

/** Whether a squad has set anything at all. */
export function hasCommitments(c: SquadCommitments | null, rules: readonly SquadRule[]): boolean {
  if (!c) return false;
  return (
    c.weekly_workouts !== null || c.preferred_days.length > 0 || c.group_days.length > 0 || c.rest_days.length > 0 || !!c.schedule || rules.length > 0
  );
}

/** What a squad has agreed on for a day. */
export type PlannedDay = "together" | "training" | "rest";
/** Monday to Sunday, null for a day nothing was said about. */
export type WeekPlan = (PlannedDay | null)[];

/** The squad's week. One thing for each day: a day they train together is a training day already. */
export const weekPlan = (c: Pick<SquadCommitments, "group_days" | "preferred_days" | "rest_days">): WeekPlan =>
  NAMES.map((_, i) => (c.group_days.includes(i + 1) ? "together" : c.rest_days.includes(i + 1) ? "rest" : c.preferred_days.includes(i + 1) ? "training" : null));

/** The same week the way it is saved. */
export function planDays(plan: WeekPlan): Pick<SquadCommitments, "group_days" | "preferred_days" | "rest_days"> {
  const of = (kind: PlannedDay) => plan.flatMap((day, i) => (day === kind ? [i + 1] : []));
  return { group_days: of("together"), preferred_days: of("training"), rest_days: of("rest") };
}

/** The week in words, one line for each thing it has: "Together on Saturday". */
export function planLines(plan: WeekPlan): { kind: PlannedDay; text: string }[] {
  const { group_days, preferred_days, rest_days } = planDays(plan);
  return [
    { kind: "together" as const, text: `Together on ${dayList(group_days)}`, days: group_days },
    { kind: "training" as const, text: `Training on ${dayList(preferred_days)}`, days: preferred_days },
    { kind: "rest" as const, text: `Rest on ${dayList(rest_days)}`, days: rest_days },
  ].flatMap(({ days, ...line }) => (days.length ? [line] : []));
}
