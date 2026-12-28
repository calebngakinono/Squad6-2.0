import { z } from "zod";
import { seasonIdSchema } from "./seasons";

// Social as the server returns it (supabase/migrations/*_social.sql). Posts are written only through
// the social functions; workout and achievement cards are the server's snapshot of the record, never
// numbers the poster typed. Pure, so the feed logic is unit-tested here.

export const SOCIAL_POST_MAX = 2000;
export const SOCIAL_COMMENT_MAX = 500;
export const SOCIAL_VIDEO_MAX_SECONDS = 60;
export const SOCIAL_VIDEO_MAX_BYTES = 30 * 1024 * 1024;

export const socialWorkoutCardSchema = z.object({
  activity: z.string(),
  /** The workout's own name when it has one ("Calisthenics", an import's "Pickleball"); else the activity's. */
  name: z.string().optional(),
  active_minutes: z.number(),
  local_date: z.string(),
  outcome: z.enum(["counted", "unverified", "other"]),
  points: z.number().int(),
  /** Only when the athlete chose to include it; validated GPS or a health-app record. */
  distance_m: z.number().optional(),
  /** How many sets each exercise of a Gym workout has, in their order: its own mountains. Cards from before 27 December have none. */
  sets: z.array(z.number().int().positive()).optional().catch(undefined),
});
export type SocialWorkoutCard = z.infer<typeof socialWorkoutCardSchema>;

/** A challenge level somebody reached. */
export const socialLevelCardSchema = z.object({
  challenge: z.string(),
  tier: z.string(),
  points: z.number().int(),
  week_start: z.string(),
});
export type SocialLevelCard = z.infer<typeof socialLevelCardSchema>;

/** An achievement of the person who posted it, or of their squad. The numbers behind it are on its own page. */
export const socialAchievementCardSchema = z.object({
  /** The award itself, which that page is for. */
  achievement: z.string(),
  name: z.string(),
  artwork: z.string(),
  earned_at: z.string(),
  /** The month or season it was won in, where it was won, and a founding athlete's number. */
  period_id: z.string().optional(),
  place: z.string().optional(),
  number: z.number().int().optional(),
  /** Whose it is, if it isn't their own. */
  squad: z.object({ id: z.string(), name: z.string() }).optional(),
});
export type SocialAchievementCard = z.infer<typeof socialAchievementCardSchema>;

const place = z.object({ name: z.string(), rank: z.number().int(), of: z.number().int() });

/** What of a season somebody can choose to show, as the server calls it: up to three numbers, and lines. */
export const SEASON_NUMBERS = ["workouts", "points", "minutes", "days", "athletes", "best"] as const;
export const SEASON_LINES = ["city", "country", "activity"] as const;

/** A season of the person who posted it, or of their squad: how it looked, and of the rest only what they chose. */
export const socialSeasonCardSchema = z.object({
  /** "2026-fall" */
  season: seasonIdSchema,
  /** It wasn't over yet. */
  running: z.boolean().optional(),
  /** Its weeks from the first one on, in percent of the best. How many workouts that were isn't said. */
  heights: z.array(z.number().int().min(0).max(100)),
  workouts: z.number().int().optional(),
  points: z.number().int().optional(),
  minutes: z.number().int().optional(),
  days: z.number().int().optional(),
  athletes: z.number().int().optional(),
  /** Workouts in the best week. */
  best: z.number().int().optional(),
  /** Titles and monthly awards that were won in it, the best first. */
  titles: z.array(z.object({ id: z.string(), name: z.string(), artwork: z.string() })).optional(),
  city: place.optional(),
  country: place.optional(),
  /** What was trained most. */
  activity: z.object({ key: z.string(), name: z.string().optional() }).optional(),
  /** Whose it is, if it isn't their own. */
  squad: z.object({ id: z.string(), name: z.string() }).optional(),
});
export type SocialSeasonCard = z.infer<typeof socialSeasonCardSchema>;

const num = z.coerce.number();

export const socialPostSchema = z
  .object({
    id: z.string(),
    author_id: z.string(),
    author_name: z.string().nullable(),
    author_avatar: z.string().nullable(),
    author_city: z.string().nullable(),
    kind: z.enum(["text", "photo", "video", "workout", "achievement"]),
    body: z.string().nullable(),
    visibility: z.enum(["everyone", "squad"]),
    media_path: z.string().nullable(),
    media_width: z.number().int().nullable(),
    media_height: z.number().int().nullable(),
    media_seconds: num.nullable(),
    poster_path: z.string().nullable(),
    card: z.unknown().nullable(),
    like_count: z.number().int(),
    comment_count: z.number().int(),
    liked_by_me: z.boolean(),
    mine: z.boolean(),
    hidden: z.boolean(),
    following_author: z.boolean(),
    created_at: z.string(),
  })
  .transform((p) => ({
    ...p,
    workout: p.kind === "workout" ? (socialWorkoutCardSchema.safeParse(p.card).data ?? null) : null,
    achievement: p.kind === "achievement" ? (socialAchievementCardSchema.safeParse(p.card).data ?? null) : null,
    level: p.kind === "achievement" ? (socialLevelCardSchema.safeParse(p.card).data ?? null) : null,
    season: p.kind === "achievement" ? (socialSeasonCardSchema.safeParse(p.card).data ?? null) : null,
  }));
export type SocialPost = z.output<typeof socialPostSchema>;

export const socialCommentSchema = z.object({
  id: z.string(),
  author_id: z.string(),
  author_name: z.string().nullable(),
  author_avatar: z.string().nullable(),
  body: z.string(),
  created_at: z.string(),
  mine: z.boolean(),
  can_delete: z.boolean(),
});
export type SocialComment = z.infer<typeof socialCommentSchema>;

export const socialProfileSchema = z.object({
  id: z.string(),
  display_name: z.string().nullable(),
  avatar_path: z.string().nullable(),
  city: z.string().nullable(),
  joined_at: z.string(),
  posts: z.number().int(),
  followers: z.number().int(),
  following: z.number().int(),
  i_follow: z.boolean(),
  /** Only when they appear in the rankings (or it's me). */
  season_points: num.nullable(),
  squad_id: z.string().nullable(),
  squad_name: z.string().nullable(),
  i_blocked: z.boolean(),
  is_me: z.boolean(),
});
export type SocialProfile = z.infer<typeof socialProfileSchema>;

export const socialSquadSchema = z.object({
  id: z.string(),
  name: z.string(),
  city: z.string(),
  description: z.string().nullable(),
  members: z.number().int(),
  season_points: num,
  followers: z.number().int(),
  i_follow: z.boolean(),
  is_mine: z.boolean(),
});
export type SocialSquad = z.infer<typeof socialSquadSchema>;

export const socialFollowRowSchema = z.object({
  kind: z.enum(["person", "squad"]),
  id: z.string(),
  name: z.string().nullable(),
  avatar_path: z.string().nullable(),
  city: z.string().nullable(),
  i_follow: z.boolean(),
});
export type SocialFollowRow = z.infer<typeof socialFollowRowSchema>;

// The For you feed: posts from my squad and from the people and squads I follow (newest first), then trending posts.

export type FeedPhase = "following" | "trending" | "done";
export type FeedCursor = { phase: FeedPhase; beforeAt: string | null; beforeId: string | null; offset: number };
export const FEED_START: FeedCursor = { phase: "following", beforeAt: null, beforeId: null, offset: 0 };

/**
 * Where the next page starts after a page of `got` rows (of `size` asked). A short following page moves
 * on to trending; a short trending page ends the feed.
 */
export function nextCursor(cursor: FeedCursor, page: readonly { id: string; created_at: string }[], size: number): FeedCursor {
  if (cursor.phase === "following") {
    if (page.length < size) return { phase: "trending", beforeAt: null, beforeId: null, offset: 0 };
    const last = page[page.length - 1];
    return { ...cursor, beforeAt: last.created_at, beforeId: last.id };
  }
  if (cursor.phase === "trending") {
    return page.length < size ? { ...cursor, phase: "done" } : { ...cursor, offset: cursor.offset + page.length };
  }
  return cursor;
}

/** Newest-first feeds (city, a person, a squad): continue after the last row; done on a short page. */
export function nextTimeCursor(cursor: FeedCursor, page: readonly { id: string; created_at: string }[], size: number): FeedCursor {
  if (page.length < size) return { ...cursor, phase: "done" };
  const last = page[page.length - 1];
  return { ...cursor, beforeAt: last.created_at, beforeId: last.id };
}

/** Appends a page, dropping any post already shown (a post can move between pages while scrolling). */
export function mergePage<T extends { id: string }>(rows: readonly T[], page: readonly T[]): T[] {
  const seen = new Set(rows.map((r) => r.id));
  return [...rows, ...page.filter((p) => !seen.has(p.id))];
}

/** What a feed shows so far, and from which of its posts on they are trending: a heading stands in front of that one. */
export type Feed<T> = { rows: T[]; trendingFrom: number | null };

export function addPage<T extends { id: string }>({ rows, trendingFrom }: Feed<T>, page: readonly T[], trending: boolean): Feed<T> {
  const all = mergePage(rows, page);
  return { rows: all, trendingFrom: trendingFrom ?? (trending && all.length > rows.length ? rows.length : null) };
}

/** Something that changed about one post, or about all posts by an author: a like, a follow, or that they are gone. */
export type FeedPatch<T> = ({ id: string } | { author: string }) & { post?: Partial<T>; remove?: boolean };

/** The post after it, or null if it is gone. */
export function patchPost<T extends { id: string; author_id: string }>(post: T, patch: FeedPatch<T>): T | null {
  const meant = "id" in patch ? post.id === patch.id : post.author_id === patch.author;
  if (!meant) return post;
  return patch.remove ? null : { ...post, ...patch.post };
}

export function patchFeed<T extends { id: string; author_id: string }>({ rows, trendingFrom }: Feed<T>, patch: FeedPatch<T>): Feed<T> {
  const after = (posts: readonly T[]) => posts.flatMap((p) => patchPost(p, patch) ?? []);
  return { rows: after(rows), trendingFrom: trendingFrom === null ? null : after(rows.slice(0, trendingFrom)).length };
}

/** "now", "5m", "3h", "2d", then a date. */
export function timeAgo(iso: string, now: Date): string {
  const s = Math.max(0, Math.floor((now.getTime() - Date.parse(iso)) / 1000));
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** "1 like", "12 likes", "1.2k likes". */
export function countLabel(n: number, one: string, many: string): string {
  const v = n >= 1000 ? `${(Math.round(n / 100) / 10).toString()}k` : String(n);
  return `${v} ${n === 1 ? one : many}`;
}
