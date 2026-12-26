import {
  achievementProgressSchema,
  nextAchievement,
  parseDefinitions,
  parseEarned,
  type AchievementDefinition,
  type AchievementProgress,
  type EarnedAchievement,
  type Toward,
} from "@squad-six/shared";
import { createIdLookup } from "@/features/photos/lookup";
import { people } from "@/features/squads/api";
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

export type CabinetOwner = { kind: "athlete" | "squad"; id: string };

/** One award, what it is, and whose. */
export type Award = { award: EarnedAchievement; def: AchievementDefinition; owner: CabinetOwner };

const known = new Map<string, Award>();

/** An award another page has read already, so its own page starts with it. */
export const knownAward = (id: string) => known.get(id);

/** These awards with what each of them is. One that this version of the app knows nothing about is left out. */
const withDefinitions = (rows: readonly EarnedAchievement[], defs: ReadonlyMap<string, AchievementDefinition>, owner: CabinetOwner): Award[] =>
  rows.flatMap((award) => {
    const def = defs.get(award.definition_key);
    if (!def) return [];
    const found = { award, def, owner };
    known.set(award.id, found);
    return [found];
  });

/**
 * What one finished workout earned besides points, for me and for the squad it counted for. The server dates an award with
 * the finish of the workout that reached it.
 */
export async function loadAwardsOf(workout: { ended_at: string }, userId: string, squadId: string | null): Promise<Award[]> {
  const [defs, mine, ours] = await Promise.all([
    loadDefinitions(),
    supabase.from("athlete_achievements").select(EARNED_COLUMNS).eq("user_id", userId).eq("earned_at", workout.ended_at).is("revoked_at", null),
    squadId ? supabase.from("squad_achievements").select(EARNED_COLUMNS).eq("squad_id", squadId).eq("earned_at", workout.ended_at) : null,
  ]);
  if (mine.error ?? ours?.error) throw mine.error ?? ours?.error;
  return [
    ...withDefinitions(parseEarned(mine.data), defs, { kind: "athlete", id: userId }),
    ...(squadId ? withDefinitions(parseEarned(ours?.data ?? []), defs, { kind: "squad", id: squadId }) : []),
  ].sort((a, b) => a.def.sort - b.def.sort);
}

const loadEarned = ({ kind, id }: CabinetOwner) => (kind === "athlete" ? loadAthleteAchievements(id) : loadSquadAchievements(id));

const cabinets = new Map<string, Cabinet>();

/** What another page has read of a cabinet already, so its own page starts with it. */
export const knownCabinet = ({ kind, id }: CabinetOwner) => cabinets.get(`${kind} ${id}`) ?? null;

// Whoever signs in next on this phone may not see all that I do.
supabase.auth.onAuthStateChange((event) => {
  if (event !== "SIGNED_OUT") return;
  known.clear();
  cabinets.clear();
});

/** Everything an athlete or a squad has won, with what each of them is. */
export async function loadCabinet(owner: CabinetOwner): Promise<Cabinet> {
  const [defs, earned] = await Promise.all([loadDefinitions(), loadEarned(owner)]);
  withDefinitions(earned, defs, owner);
  const cabinet = { defs, earned };
  cabinets.set(`${owner.kind} ${owner.id}`, cabinet);
  return cabinet;
}

/** One award, or null when it's gone or hidden from me. */
export async function loadAward(kind: CabinetOwner["kind"], id: string): Promise<Award | null> {
  const [defs, { data, error }] = await Promise.all([
    loadDefinitions(),
    kind === "athlete"
      ? supabase.from("athlete_achievements").select(`${EARNED_COLUMNS}, owner:user_id`).eq("id", id).is("revoked_at", null).maybeSingle()
      : supabase.from("squad_achievements").select(`${EARNED_COLUMNS}, owner:squad_id`).eq("id", id).maybeSingle(),
  ]);
  if (error) throw error;
  return data ? (withDefinitions(parseEarned([data]), defs, { kind, id: data.owner })[0] ?? null) : null;
}

/** What comes next in a row of milestones or weeks, with how far I am. A squad's workouts aren't counted for the app. */
export type Next = { def: AchievementDefinition; toward: Toward | null };

/** The next of this kind that isn't in this cabinet yet. Null when there is none, and for what comes only once. */
export async function loadNext({ kind, subject }: AchievementDefinition, cabinet: Promise<Cabinet>): Promise<Next | null> {
  if (kind !== "milestone" && kind !== "consistency") return null;
  const [{ defs, earned }, progress] = await Promise.all([cabinet, subject === "athlete" ? loadAchievementProgress() : null]);
  const has = new Set(earned.map((e) => e.definition_key));
  const row = [...defs.values()].filter((d) => d.kind === kind && d.subject === subject);
  if (progress) return nextAchievement(row, has, progress);
  const def = subject === "squad" ? row.find((d) => !has.has(d.key)) : undefined;
  return def ? { def, toward: null } : null;
}

/** My squad and who is in it, me too. Row-level security shows me no other one. */
export async function loadMyTeam(): Promise<{ squadId: string | null; ids: string[] }> {
  const { data, error } = await supabase.from("squad_members").select("squad_id, user_id").is("left_at", null);
  if (error) throw error;
  return { squadId: data[0]?.squad_id ?? null, ids: data.map((m) => m.user_id) };
}

export type Holder = { id: string; name: string | null };

/** Which of these athletes have an achievement, in their order. For a month's it has to be the same month. */
export async function loadHolders(key: string, periodId: string | null, ids: string[]): Promise<Holder[]> {
  if (ids.length === 0) return [];
  const have = supabase.from("athlete_achievements").select("user_id").eq("definition_key", key).in("user_id", ids).is("revoked_at", null);
  const [{ data, error }, names] = await Promise.all([periodId ? have.eq("period_id", periodId) : have, people(ids)]);
  if (error) throw error;
  return ids.filter((id) => data.some((e) => e.user_id === id)).map((id) => ({ id, name: names.get(id)?.name ?? null }));
}

/** What an athlete or a squad is called. */
export async function loadOwnerName({ kind, id }: CabinetOwner): Promise<string | null> {
  if (kind === "athlete") return (await people([id])).get(id)?.name ?? null;
  const { data, error } = await supabase.from("squads").select("name").eq("id", id).maybeSingle();
  if (error) throw error;
  return data?.name ?? null;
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
