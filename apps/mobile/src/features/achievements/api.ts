import {
  achievementProgressSchema,
  parseDefinitions,
  parseEarned,
  type AchievementDefinition,
  type AchievementProgress,
  type EarnedAchievement,
} from "@squad-six/shared";
import { createIdLookup } from "@/features/photos/lookup";
import { supabase } from "@/lib/supabase";
import type { Cabinet } from "./shelf";

// Achievements are awarded by the server; the app reads them and chooses which one to show next to my name.

const EARNED_COLUMNS = "id, definition_key, criteria_version, earned_at, period_id, scope, city_id, country_code, stats";

let definitions: Promise<Map<string, AchievementDefinition>> | null = null;

/** Everything that can be earned, by key (read once per app run). */
export function loadDefinitions(): Promise<Map<string, AchievementDefinition>> {
  const loading =
    definitions ??
    (async () => {
      const { data, error } = await supabase.from("achievement_definitions").select("*").eq("active", true).order("sort");
      if (error) throw error;
      return new Map(parseDefinitions(data).map((d) => [d.key, d] as const));
    })().catch((e: unknown) => {
      definitions = null;
      throw e;
    });
  definitions = loading;
  return loading;
}

/**
 * An athlete's achievements, newest first. Someone who hides their achievements shows none to others (the
 * database leaves them out); revoked awards are left out here.
 */
export async function loadAthleteAchievements(userId: string): Promise<EarnedAchievement[]> {
  const { data, error } = await supabase
    .from("athlete_achievements")
    .select(EARNED_COLUMNS)
    .eq("user_id", userId)
    .is("revoked_at", null)
    .order("earned_at", { ascending: false });
  if (error) throw error;
  return parseEarned(data);
}

export async function loadSquadAchievements(squadId: string): Promise<EarnedAchievement[]> {
  const { data, error } = await supabase
    .from("squad_achievements")
    .select(EARNED_COLUMNS)
    .eq("squad_id", squadId)
    .order("earned_at", { ascending: false });
  if (error) throw error;
  return parseEarned(data);
}

export type NewAward = { award: EarnedAchievement; def: AchievementDefinition; of: "athlete" | "squad" };

/**
 * What one finished workout earned besides points, for me and for the squad it counted for. The server dates an award with
 * the finish of the workout that reached it.
 */
export async function loadAwardsOf(workout: { ended_at: string }, userId: string, squadId: string | null): Promise<NewAward[]> {
  const [defs, mine, ours] = await Promise.all([
    loadDefinitions(),
    supabase.from("athlete_achievements").select(EARNED_COLUMNS).eq("user_id", userId).eq("earned_at", workout.ended_at).is("revoked_at", null),
    squadId ? supabase.from("squad_achievements").select(EARNED_COLUMNS).eq("squad_id", squadId).eq("earned_at", workout.ended_at) : null,
  ]);
  if (mine.error ?? ours?.error) throw mine.error ?? ours?.error;
  const known = (of: NewAward["of"]) => (award: EarnedAchievement) => {
    const def = defs.get(award.definition_key);
    return def ? [{ award, def, of }] : [];
  };
  return [...parseEarned(mine.data).flatMap(known("athlete")), ...parseEarned(ours?.data ?? []).flatMap(known("squad"))].sort((a, b) => a.def.sort - b.def.sort);
}

export type CabinetOwner = { kind: "athlete" | "squad"; id: string };

/** Everything an athlete or a squad has won, with what each of them is. */
export async function loadCabinet({ kind, id }: CabinetOwner): Promise<Cabinet> {
  const [defs, earned] = await Promise.all([loadDefinitions(), kind === "athlete" ? loadAthleteAchievements(id) : loadSquadAchievements(id)]);
  return { defs, earned };
}

/** One award with whose it is (the athlete or squad id), or null when it's gone or hidden from me. */
export async function loadAchievement(kind: "athlete" | "squad", id: string): Promise<(EarnedAchievement & { owner: string }) | null> {
  const { data, error } =
    kind === "athlete"
      ? await supabase.from("athlete_achievements").select(`${EARNED_COLUMNS}, owner:user_id`).eq("id", id).is("revoked_at", null).maybeSingle()
      : await supabase.from("squad_achievements").select(`${EARNED_COLUMNS}, owner:squad_id`).eq("id", id).maybeSingle();
  if (error) throw error;
  const [earned] = parseEarned(data ? [data] : []);
  return earned && data ? { ...earned, owner: data.owner } : null;
}

/** My accepted workouts and my current run of weeks with two or more. */
export async function loadAchievementProgress(): Promise<AchievementProgress | null> {
  const { data, error } = await supabase.rpc("achievement_progress");
  if (error) throw error;
  const parsed = achievementProgressSchema.safeParse(data?.[0]);
  return parsed.success ? parsed.data : null;
}

/** The achievement I show next to my name (null for none). */
export async function loadMyFeatured(userId: string): Promise<string | null> {
  const { data, error } = await supabase.from("profiles").select("featured_achievement_id").eq("id", userId).single();
  if (error) throw error;
  return data.featured_achievement_id;
}

export type FeaturedBadge = { achievementId: string; key: string; name: string; artwork: string };

// Featured badges by user id (featured_badges), looked up in batches like profile pictures.
const featured = createIdLookup<FeaturedBadge | null>(async (ids) => {
  const { data, error } = await supabase.rpc("featured_badges", { ids });
  if (error) throw error;
  return new Map(
    (data ?? []).map((r) => [r.user_id, { achievementId: r.achievement_id, key: r.definition_key, name: r.name, artwork: r.artwork }]),
  );
}, null);

/** These athletes' featured badges (missing until looked up, null for none or hidden). */
export const useFeaturedBadges = (ids: readonly (string | null | undefined)[]) => featured.use(ids);

/** Shows one of my achievements next to my name, or none. */
export async function setFeatured(userId: string, badge: FeaturedBadge | null): Promise<void> {
  // The function takes null for "none"; the generated types don't say so.
  const { error } = await supabase.rpc("set_featured_achievement", { achievement: (badge?.achievementId ?? null) as string });
  if (error) throw error;
  featured.remember(userId, badge);
}
