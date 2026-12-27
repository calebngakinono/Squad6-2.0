import { describe, expect, it } from "vitest";
import { countLabel, FEED_START, mergePage, nextCursor, nextTimeCursor, socialPostSchema, socialWorkoutCardSchema, timeAgo } from "./social";

const row = (id: string, at: string) => ({ id, created_at: at });

describe("For you feed paging", () => {
  it("pages through following, then moves to trending, then ends", () => {
    let c = nextCursor(FEED_START, [row("a", "2026-12-01T10:00:00Z"), row("b", "2026-12-01T09:00:00Z")], 2);
    expect(c).toMatchObject({ phase: "following", beforeAt: "2026-12-01T09:00:00Z", beforeId: "b" });
    c = nextCursor(c, [row("c", "2026-12-01T08:00:00Z")], 2);
    expect(c.phase).toBe("trending");
    c = nextCursor(c, [row("x", "t"), row("y", "t")], 2);
    expect(c).toMatchObject({ phase: "trending", offset: 2 });
    expect(nextCursor(c, [], 2).phase).toBe("done");
  });

  it("goes straight to trending when I follow nobody", () => {
    expect(nextCursor(FEED_START, [], 20).phase).toBe("trending");
  });

  it("ends a newest-first feed on a short page", () => {
    expect(nextTimeCursor(FEED_START, [row("a", "t")], 20).phase).toBe("done");
  });

  it("never shows the same post twice", () => {
    expect(mergePage([{ id: "a" }, { id: "b" }], [{ id: "b" }, { id: "c" }]).map((r) => r.id)).toEqual(["a", "b", "c"]);
  });
});

describe("posts", () => {
  const base = {
    id: "p", author_id: "u", author_name: "Ana", author_avatar: null, author_city: "Denver", body: null,
    visibility: "everyone", media_path: null, media_width: null, media_height: null, media_seconds: null, poster_path: null,
    like_count: 0, comment_count: 0, liked_by_me: false, mine: false, hidden: false, following_author: false,
    created_at: "2026-12-01T10:00:00Z",
  };

  it("reads a workout card from the server's snapshot", () => {
    const p = socialPostSchema.parse({ ...base, kind: "workout", card: { activity: "run", active_minutes: 40, local_date: "2026-12-01", outcome: "counted", points: 214 } });
    expect(p.workout).toMatchObject({ activity: "run", points: 214 });
    expect(p.workout?.distance_m).toBeUndefined();
  });

  it("tells an achievement from a challenge level", () => {
    const read = (card: object) => socialPostSchema.parse({ ...base, kind: "achievement", card });
    const title = read({ achievement: "a", name: "City Champion", artwork: "trophy:city-1", earned_at: "2026-12-15T07:00:00+00:00", period_id: "2026-fall", place: "Denver" });
    expect([title.achievement?.name, title.achievement?.squad, title.level]).toEqual(["City Champion", undefined, null]);
    const gold = read({ challenge: "Weekly tiers", tier: "gold", points: 120, week_start: "2026-12-21" });
    expect([gold.achievement, gold.level?.tier]).toEqual([null, "gold"]);
  });

  it("knows a season by its weeks, with nothing that wasn't chosen", () => {
    const read = (card: object) => socialPostSchema.parse({ ...base, kind: "achievement", card });
    const season = read({ season: "2026-fall", heights: [0, 33, 100], points: 2884, activity: { key: "strength", name: "Gym" } });
    expect(season).toMatchObject({ achievement: null, level: null, season: { season: "2026-fall", heights: [0, 33, 100], points: 2884 } });
    expect([season.season?.workouts, season.season?.titles, season.season?.city]).toEqual([undefined, undefined, undefined]);
    expect(read({ season: "2026-10", heights: [] }).season).toBeNull();
  });

  it("treats a broken card as missing rather than failing the feed", () => {
    expect(socialPostSchema.parse({ ...base, kind: "achievement", card: { nope: 1 } })).toMatchObject({ achievement: null, level: null, season: null });
  });

  it("reads a video's length sent as text", () => {
    expect(socialPostSchema.parse({ ...base, kind: "video", media_seconds: "12.5", card: null }).media_seconds).toBe(12.5);
  });
});

describe("labels", () => {
  const now = new Date("2026-12-01T12:00:00Z");
  it("says how long ago", () => {
    expect(timeAgo("2026-12-01T11:59:30Z", now)).toBe("now");
    expect(timeAgo("2026-12-01T11:55:00Z", now)).toBe("5m");
    expect(timeAgo("2026-12-01T09:00:00Z", now)).toBe("3h");
    expect(timeAgo("2026-11-29T12:00:00Z", now)).toBe("2d");
  });
  it("counts", () => {
    expect(countLabel(1, "like", "likes")).toBe("1 like");
    expect(countLabel(1234, "like", "likes")).toBe("1.2k likes");
  });
});

describe("workout cards", () => {
  const card = { activity: "strength", active_minutes: 45, local_date: "2026-12-18", outcome: "counted", points: 170 };
  it("carry the workout's own name when it has one", () => {
    expect(socialWorkoutCardSchema.parse({ ...card, name: "Calisthenics" }).name).toBe("Calisthenics");
  });
  it("still parse without one (Gym workouts, cards posted before names)", () => {
    expect(socialWorkoutCardSchema.parse(card).name).toBeUndefined();
  });
});
