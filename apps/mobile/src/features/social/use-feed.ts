import { addPage, FEED_START, nextCursor, nextTimeCursor, patchFeed, type Feed, type FeedCursor, type FeedPatch, type SocialPost } from "@squad-six/shared";
import { useCallback, useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { loadFeedPage, PAGE, toggleLike, type FeedScope } from "./api";

// A paged feed. For you loads my squad and the people and squads I follow first, then trending; `trendingFrom` is the
// index of the first trending post, so the list can put a heading there. Likes update at once and are
// put back if the server refuses.

// Changes made anywhere (a like, a deleted post, a block) reach every open feed, and the page of the post itself.
const patches = new Set<(p: FeedPatch<SocialPost>) => void>();
export const patchFeeds = (p: FeedPatch<SocialPost>) => patches.forEach((fn) => fn(p));
export function useFeedPatches(onPatch: (p: FeedPatch<SocialPost>) => void) {
  const changed = useEffectEvent(onPatch);
  useEffect(() => {
    const fn = (p: FeedPatch<SocialPost>) => changed(p);
    patches.add(fn);
    return () => {
      patches.delete(fn);
    };
  }, []);
}

/** Bumped when other posts belong into the feeds than before, so they are read again. */
let version = 0;
const versionListeners = new Set<() => void>();
export function refreshFeeds() {
  version++;
  versionListeners.forEach((fn) => fn());
}
/** What the open lists do once I have posted something. */
const lists = new Set<() => void>();
/** My new post is at the top of the feeds: they are read again, and a list that is open goes there. */
export function showNewPost() {
  refreshFeeds();
  lists.forEach((toTop) => toTop());
}
export function useNewPost(toTop: () => void) {
  const go = useEffectEvent(toTop);
  useEffect(() => {
    const fn = () => go();
    lists.add(fn);
    return () => {
      lists.delete(fn);
    };
  }, []);
}
const useFeedVersion = () =>
  useSyncExternalStore(
    (fn) => {
      versionListeners.add(fn);
      return () => versionListeners.delete(fn);
    },
    () => version,
  );

/** Somebody who comes back to a feed after this long finds it read again. */
const OLD = 5 * 60_000;

/** A paged feed. `enabled` false holds off loading (a tab not opened yet). */
export function useFeed(scope: FeedScope, enabled = true) {
  const key = scope.kind === "author" || scope.kind === "squad" ? `${scope.kind}:${scope.id}` : scope.kind;
  const [feed, setFeed] = useState<Feed<SocialPost> | null>(null);
  /** What went wrong, and whether it was while reading further: that is said where the posts end, and not above them. */
  const [failed, setFailed] = useState<{ error: unknown; further: boolean } | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const cursor = useRef<FeedCursor>(FEED_START);
  const shown = useRef<Feed<SocialPost> | null>(null);
  /** Counts the times it was read from the top. What an earlier one still brings is of no use any more. */
  const reading = useRef(0);
  const busy = useRef(false);
  const readAt = useRef(0);
  const feedVersion = useFeedVersion();
  const show = useCallback((next: Feed<SocialPost>) => {
    shown.current = next;
    setFeed(next);
  }, []);

  const loadMore = useCallback(
    async (reset = false) => {
      if (!reset && (busy.current || cursor.current.phase === "done")) return;
      const mine = reset ? ++reading.current : reading.current;
      busy.current = true;
      if (reset) cursor.current = FEED_START;
      else {
        setLoadingMore(true);
        setFailed(null);
      }
      let next: Feed<SocialPost> = (!reset && shown.current) || { rows: [], trendingFrom: null };
      const enough = next.rows.length + PAGE;
      let further = !reset;
      try {
        // One call usually; For you may need a second to move from following into trending.
        for (let i = 0; i < 2 && cursor.current.phase !== "done" && next.rows.length < enough; i++) {
          const at = cursor.current;
          const page = await loadFeedPage(scope, at);
          if (mine !== reading.current) return;
          next = addPage(next, page, at.phase === "trending");
          cursor.current = scope.kind === "foryou" ? nextCursor(at, page, PAGE) : nextTimeCursor(at, page, PAGE);
          // What is here can be read while the trending ones are still on their way.
          if (next.rows.length > 0) {
            further = true;
            show(next);
            setFailed(null);
            setLoadingMore(cursor.current.phase === "trending" && at.phase === "following");
          }
          if (scope.kind !== "foryou") break;
        }
        show(next);
        setFailed(null);
        if (reset) readAt.current = Date.now();
      } catch (error) {
        if (mine === reading.current) setFailed({ error, further });
      } finally {
        if (mine === reading.current) {
          busy.current = false;
          setLoadingMore(false);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, show],
  );

  useEffect(() => {
    if (!enabled) return;
    let live = true;
    void Promise.resolve().then(() => {
      if (live) void loadMore(true);
    });
    return () => {
      live = false;
    };
  }, [loadMore, feedVersion, enabled]);

  useFeedPatches((p) => {
    if (shown.current) show(patchFeed(shown.current, p));
  });

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await loadMore(true);
    setRefreshing(false);
  }, [loadMore]);

  /** For whoever comes back to the top of it. Further down, new posts would push away what is being read. */
  const freshen = useCallback(() => {
    if (shown.current && Date.now() - readAt.current > OLD) void loadMore(true);
  }, [loadMore]);

  return { rows: feed?.rows ?? null, trendingFrom: feed?.trendingFrom ?? null, failed, loadingMore, refreshing, refresh, freshen, loadMore: () => void loadMore(false) };
}

/** Likes or unlikes at once; puts it back if the server refuses. */
export async function like(post: SocialPost) {
  const on = !post.liked_by_me;
  patchFeeds({ id: post.id, post: { liked_by_me: on, like_count: Math.max(0, post.like_count + (on ? 1 : -1)) } });
  try {
    const now = await toggleLike(post.id);
    if (now !== on) patchFeeds({ id: post.id, post: { liked_by_me: now, like_count: post.like_count + (now ? 1 : 0) - (post.liked_by_me ? 1 : 0) } });
  } catch {
    patchFeeds({ id: post.id, post: { liked_by_me: post.liked_by_me, like_count: post.like_count } });
  }
}
