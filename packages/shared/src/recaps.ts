import { z } from "zod";

// Season recaps (v2 workstream 9). The server adds up the season (season_recap, squad_season_recap); the app
// lets the athlete choose which of those numbers go on the picture they share. Nothing private is in a recap
// (no times, places, routes, heart rate, body or food data), and nothing is shown that wasn't chosen.

const rankFields = {
  city: z.string().nullable(),
  city_rank: z.number().int().nullable(),
  city_ranked: z.number().int().nullable(),
  country: z.string().nullable(),
  country_rank: z.number().int().nullable(),
  country_ranked: z.number().int().nullable(),
};

export const athleteRecapSchema = z.object({
  period_id: z.string(),
  period_name: z.string(),
  status: z.enum(["running", "provisional", "final"]),
  points: z.number().int(),
  workouts: z.number().int(),
  active_days: z.number().int(),
  active_minutes: z.number().int(),
  weeks_active: z.number().int(),
  best_week: z.number().int(),
  top_activity: z.string().nullable(),
  top_activity_name: z.string().nullable(),
  ...rankFields,
  titles: z.array(z.string()),
});
export type AthleteRecap = z.infer<typeof athleteRecapSchema>;

export const squadRecapSchema = z.object({
  period_id: z.string(),
  period_name: z.string(),
  status: z.enum(["running", "provisional", "final"]),
  squad_id: z.string(),
  squad_name: z.string(),
  members: z.number().int(),
  points: z.number().int(),
  workouts: z.number().int(),
  active_members: z.number().int(),
  active_minutes: z.number().int(),
  ...rankFields,
  titles: z.array(z.string()),
});
export type SquadRecap = z.infer<typeof squadRecapSchema>;

export type RecapField =
  | "points"
  | "workouts"
  | "days"
  | "minutes"
  | "best_week"
  | "members"
  | "top_activity"
  | "city_rank"
  | "country_rank"
  | "titles";

/** The switches on the recap screen, in card order. */
export const ATHLETE_RECAP_FIELDS: { key: RecapField; label: string }[] = [
  { key: "points", label: "Points" },
  { key: "workouts", label: "Workouts" },
  { key: "days", label: "Training days" },
  { key: "minutes", label: "Time trained" },
  { key: "best_week", label: "Best week" },
  { key: "top_activity", label: "What I trained most" },
  { key: "city_rank", label: "Rank in my city" },
  { key: "country_rank", label: "Rank in my country" },
  { key: "titles", label: "Awards and titles" },
];
export const SQUAD_RECAP_FIELDS: { key: RecapField; label: string }[] = [
  { key: "points", label: "Squad points" },
  { key: "workouts", label: "Workouts" },
  { key: "members", label: "Members who trained" },
  { key: "minutes", label: "Time trained" },
  { key: "city_rank", label: "Rank in our city" },
  { key: "country_rank", label: "Rank in our country" },
  { key: "titles", label: "Awards and titles" },
];
/** On until switched off. Ranks show the city's name, so they start off (the athlete decides). */
export const DEFAULT_RECAP_FIELDS: readonly RecapField[] = ["points", "workouts", "minutes", "best_week", "members", "titles"];

export type RecapCard = { figures: { value: string; label: string }[]; lines: string[] };

const n = (v: number) => v.toLocaleString("en-US");
const plural = (v: number, one: string, many: string) => `${n(v)} ${v === 1 ? one : many}`;

/** "3 h 5 min", "45 min". */
export function trainedTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${n(h)} h` : `${n(h)} h ${m} min`;
}

type AnyRecap = (AthleteRecap & { kind: "athlete" }) | (SquadRecap & { kind: "squad" });

/** Whether there is anything to show for a field (a rank needs a city and points). */
export function recapFieldAvailable(r: AnyRecap, field: RecapField): boolean {
  switch (field) {
    case "city_rank":
      return r.city_rank !== null && !!r.city;
    case "country_rank":
      return r.country_rank !== null && !!r.country;
    case "titles":
      return r.titles.length > 0;
    case "top_activity":
      return r.kind === "athlete" && r.top_activity !== null;
    case "days":
    case "best_week":
      return r.kind === "athlete" && r.workouts > 0;
    case "members":
      return r.kind === "squad";
    default:
      return true;
  }
}

/**
 * What the card shows: big figures, then lines, only for the chosen fields that have something to show.
 * `activityName` turns the top activity into words (the app's own labels).
 */
export function recapCard(r: AnyRecap, chosen: ReadonlySet<RecapField>, activityName: (activity: string, name: string | null) => string): RecapCard {
  const on = (f: RecapField) => chosen.has(f) && recapFieldAvailable(r, f);
  const figures: RecapCard["figures"] = [];
  const lines: string[] = [];
  if (on("points")) figures.push({ value: n(r.points), label: "points" });
  if (on("workouts")) figures.push({ value: n(r.workouts), label: r.workouts === 1 ? "workout" : "workouts" });
  if (r.kind === "athlete" && on("days")) figures.push({ value: n(r.active_days), label: r.active_days === 1 ? "training day" : "training days" });
  if (on("minutes")) figures.push({ value: trainedTime(r.active_minutes), label: "trained" });
  if (r.kind === "squad" && on("members")) figures.push({ value: `${r.active_members}/${r.members}`, label: "members trained" });
  if (r.kind === "athlete" && on("best_week")) lines.push(`Best week: ${plural(r.best_week, "workout", "workouts")}`);
  if (r.kind === "athlete" && on("top_activity")) lines.push(`Mostly ${activityName(r.top_activity!, r.top_activity_name)}`);
  if (on("city_rank")) lines.push(`#${r.city_rank} of ${n(r.city_ranked ?? 0)} in ${r.city}`);
  if (on("country_rank")) lines.push(`#${r.country_rank} of ${n(r.country_ranked ?? 0)} in ${r.country}`);
  if (on("titles")) lines.push(...r.titles);
  return { figures, lines };
}

/** The line under the season's name: how final these numbers are. */
export function recapStatusLine(status: AthleteRecap["status"]): string {
  return status === "running" ? "So far this season" : status === "provisional" ? "Provisional: the season is being closed" : "Final";
}
