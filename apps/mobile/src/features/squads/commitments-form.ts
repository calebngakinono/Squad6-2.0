import { planDays, weekPlan, type CommitmentsInput, type PlannedDay, type WeekPlan } from "@squad-six/shared";
import type { Commitments } from "./commitments-api";

// What the captain is changing, between what the server has and what is sent back. Pure, so it is unit-tested.

export type CommitmentsForm = {
  weekly: number | null;
  plan: WeekPlan;
  schedule: string;
  rules: string[];
  consequence: string;
  reminders: boolean;
};

export function formOf({ commitments: c, rules }: Commitments): CommitmentsForm {
  const own = rules.filter((r) => r.kind === "rule").map((r) => r.body);
  return {
    weekly: c?.weekly_workouts ?? null,
    plan: weekPlan(c ?? { group_days: [], preferred_days: [], rest_days: [] }),
    schedule: c?.schedule ?? "",
    // An empty line to start with says what a rule is better than a button does.
    rules: own.length ? own : [""],
    consequence: rules.find((r) => r.kind === "consequence")?.body ?? "",
    reminders: c?.reminders ?? false,
  };
}

export const inputOf = (form: CommitmentsForm): CommitmentsInput => ({
  weekly_workouts: form.weekly,
  ...planDays(form.plan),
  schedule: form.schedule.trim(),
  rules: form.rules.map((r) => r.trim()).filter(Boolean),
  consequence: form.consequence.trim(),
  reminders: form.reminders,
});

/** A day means one thing: picking another takes its place, picking the same one again clears it. */
export const withDay = (plan: WeekPlan, day: number, kind: PlannedDay): WeekPlan => plan.map((was, i) => (i === day ? (was === kind ? null : kind) : was));

export const sameCommitments = (a: CommitmentsForm, b: CommitmentsForm): boolean => JSON.stringify(inputOf(a)) === JSON.stringify(inputOf(b));

/** Whether everybody is asked to agree again: the server's rule (set_squad_commitments), where the order of the rules doesn't count. */
export function asksAgain(before: CommitmentsForm, now: CommitmentsForm): boolean {
  const key = (form: CommitmentsForm) => {
    const { weekly_workouts, rules, consequence } = inputOf(form);
    const unique = rules.filter((rule, i) => rules.findIndex((r) => r.toLowerCase() === rule.toLowerCase()) === i).sort();
    return JSON.stringify([weekly_workouts, unique, consequence]);
  };
  return key(before) !== key(now);
}

/** Started, but not yet the three letters the server asks for. */
export const tooShort = (text: string): boolean => text.trim().length > 0 && text.trim().length < 3;
