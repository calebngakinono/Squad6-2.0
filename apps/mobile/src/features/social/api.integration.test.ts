import { FEED_START, nextCursor, seasonOf, type Database } from "@squad-six/shared";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it, vi } from "vitest";

// The app's Social API against a LOCAL Supabase only (see squads/api.integration.test.ts): proves the
// argument names the app sends match the database functions, and the rows parse.
const url = process.env.SQUADS_IT_URL;
const key = process.env.SQUADS_IT_KEY;
const isLocal = !!url && /^http:\/\/(127\.0\.0\.1|localhost)/.test(url);

const current: { client: SupabaseClient<Database> | null } = { client: null };
vi.mock("@/lib/supabase", () => ({
  get supabase() {
    return current.client;
  },
}));
// Native photo and video modules aren't available in Node; text posts don't use them.
vi.mock("@/features/photos/api", () => ({ photoUrl: vi.fn(), preparePhoto: vi.fn(), upload: vi.fn() }));
vi.mock("./video", () => ({ prepareVideo: vi.fn() }));
vi.mock("expo-crypto", () => ({ randomUUID: () => crypto.randomUUID() }));

async function signUp(name: string) {
  const client = createClient<Database>(url!, key!, { auth: { persistSession: false } });
  const { data } = await client.auth.signUp({ email: `${name}-${Date.now()}@example.com`, password: "test-password-123" });
  await client.rpc("complete_onboarding", { flow_version: 2, answers: {}, display_name: name, city_id: 5419384, home_timezone: "America/Denver", weekly_commitment: 3 });
  return { client, id: data.user!.id };
}

describe.skipIf(!isLocal)("social API against local Supabase", () => {
  let api: typeof import("./api");
  let ana: Awaited<ReturnType<typeof signUp>>;
  let ben: Awaited<ReturnType<typeof signUp>>;

  beforeAll(async () => {
    api = await import("./api");
    ana = await signUp("Ana");
    ben = await signUp("Ben");
  });

  it("posts, finds it in trending, likes, comments, follows and sees it under following", async () => {
    current.client = ana.client;
    const postId = await api.publish(ana.id, { body: "First 5k done!", visibility: "everyone", media: null });

    current.client = ben.client;
    // Ben follows nobody: For you goes straight to trending, where Ana's post is.
    const following = await api.loadFeedPage({ kind: "foryou" }, FEED_START);
    const trending = await api.loadFeedPage({ kind: "foryou" }, nextCursor(FEED_START, following, api.PAGE));
    expect(trending.map((p) => p.id)).toContain(postId);
    expect((await api.loadFeedPage({ kind: "city" }, FEED_START)).map((p) => p.id)).toContain(postId);

    expect(await api.toggleLike(postId)).toBe(true);
    await api.addComment(postId, "Nice one!");
    const post = await api.loadPost(postId);
    expect(post).toMatchObject({ like_count: 1, comment_count: 1, liked_by_me: true, author_name: "Ana" });
    expect((await api.loadComments(postId))[0]).toMatchObject({ body: "Nice one!", mine: true });

    await api.followUser(ana.id);
    expect((await api.loadFeedPage({ kind: "foryou" }, FEED_START)).map((p) => p.id)).toContain(postId);
    expect(await api.loadProfile(ana.id)).toMatchObject({ followers: 1, i_follow: true, posts: 1 });
    expect((await api.loadFollowList(ben.id, "following"))[0]).toMatchObject({ kind: "person", id: ana.id });
    expect((await api.loadFeedPage({ kind: "author", id: ana.id }, FEED_START))[0].following_author).toBe(true);
  });

  it("blocks and unblocks, and deletes", async () => {
    current.client = ben.client;
    await api.blockUser(ana.id);
    expect((await api.loadBlocked()).map((b) => b.id)).toEqual([ana.id]);
    expect(await api.loadFeedPage({ kind: "author", id: ana.id }, FEED_START)).toEqual([]);
    await api.unblockUser(ana.id);
    expect(await api.loadBlocked()).toEqual([]);

    current.client = ana.client;
    const [mine] = await api.loadFeedPage({ kind: "author", id: ana.id }, FEED_START);
    await api.deletePost(mine.id);
    expect(await api.loadPost(mine.id)).toBeNull();
  });

  it("turns server refusals into friendly messages", async () => {
    current.client = ana.client;
    const e = await api.publish(ana.id, { body: "hi", visibility: "squad", media: null }).catch((x: unknown) => x);
    expect(api.socialErrorMessage(e)).toBe("Join a squad to post just for your squad.");
    // Only what the server has given out can be shared.
    const none = await api.shareAchievement(crypto.randomUUID(), "", "everyone").catch((x: unknown) => x);
    expect(api.socialErrorMessage(none)).toBe("This achievement isn’t yours to share any more.");
    const { id: season } = seasonOf(new Date().toISOString().slice(0, 10));
    const empty = await api.shareSeason({ season, heights: [], workouts: 0 }, "", "everyone").catch((x: unknown) => x);
    expect(api.socialErrorMessage(empty)).toBe("There’s no workout in this season to share yet.");
    await expect(api.loadSquadPage("00000000-0000-0000-0000-000000000000")).rejects.toThrow("squad_not_found");
  });
});
