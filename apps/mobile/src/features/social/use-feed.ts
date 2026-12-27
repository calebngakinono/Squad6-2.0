import { FEED_START, mergePage, nextCursor, nextTimeCursor, type FeedCursor, type SocialPost } from "@squad-six/shared";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { loadErrorMessage } from "@/lib/errors";
import { loadFeedPage, PAGE, toggleLike, type FeedScope } from "./api";

// A paged feed. For you loads my squad and the people and squads I follow first, then trending; `trendingFrom` is the
// index of the first trending post, so the list can put a heading there. Likes update at once and are
// put back if the server refuses.

// Changes made anywhere (a like on the post screen, a deleted post, a block) reach every open feed.
type Patch = { id: string; post?: Partial<SocialPost>; remove?: boolean; removeAuthor?: string };
const patches = new Set<(p: Patch) => void>();
export const patchFeeds = (p: Patch) => patches.forEach((fn) => fn(p));

/** Bumped after posting, so feeds reload to show the new post. */
let version = 0;
const versionListeners = new Set<() => void>();
export function refreshFeeds() {
  version++;
  versionListeners.forEach((fn) => fn());
}
const useFeedVersion = () =>
  useSyncExternalStore(
    (fn) => {
      versionListeners.add(fn);
      return () => versionListeners.delete(fn);
    },
    () => version,
  );

/** A paged feed. `enabled` false holds off loading (a tab not opened yet). */
export function useFeed(scope: FeedScope, enabled = true) {
  const key = scope.kind === "author" || scope.kind === "squad" ? `${scope.kind}:${scope.id}` : scope.kind;
  const [rows, setRows] = useState<SocialPost[] | null>(null);
  const [trendingFrom, setTrendingFrom] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [done, setDone] = useState(false);
  const cursor = useRef<FeedCursor>(FEED_START);
  const rowsRef = useRef<SocialPost[] | null>(null);
  const trendingRef = useRef<number | null>(null);
  const busy = useRef(false);
  const feedVersion = useFeedVersion();

  const loadMore = useCallback(
    async (reset = false) => {
      if (busy.current && !reset) return;
      if (!reset && cursor.current.phase === "done") return;
      busy.current = true;
      if (reset) cursor.current = FEED_START;
      if (!reset) setLoadingMore(true);
      try {
        let got: SocialPost[] = [];
        let firstTrending: number | null = null;
        // One call usually; For you may need a second to move from following into trending.
        for (let i = 0; i < 2 && cursor.current.phase !== "done" && got.length < PAGE; i++) {
          const at = cursor.current;
          const page = await loadFeedPage(scope, at);
          if (at.phase === "trending" && firstTrending === null && page.length > 0) firstTrending = got.length;
          got = [...got, ...page];
          cursor.current = scope.kind === "foryou" ? nextCursor(at, page, PAGE) : nextTimeCursor(at, page, PAGE);
          if (scope.kind !== "foryou") break;
        }
        const base = reset || !rowsRef.current ? [] : rowsRef.current;
        const merged = mergePage(base, got);
        rowsRef.current = merged;
        setRows(merged);
        if (reset) trendingRef.current = null;
        if (firstTrending !== null && trendingRef.current === null) trendingRef.current = base.length + firstTrending;
        setTrendingFrom(trendingRef.current);
        setDone(cursor.current.phase === "done");
        setError(null);
      } catch (e) {
        setError(loadErrorMessage("posts", e));
      } finally {
        busy.current = false;
        setLoadingMore(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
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

  useEffect(() => {
    const fn = (p: Patch) => {
      const old = rowsRef.current;
      if (!old) return;
      const next = old.flatMap((r) =>
        (p.remove && r.id === p.id) || (p.removeAuthor && r.author_id === p.removeAuthor) ? [] : r.id === p.id ? [{ ...r, ...p.post }] : [r],
      );
      rowsRef.current = next;
      setRows(next);
    };
    patches.add(fn);
    return () => {
      patches.delete(fn);
    };
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await loadMore(true);
    setRefreshing(false);
  }, [loadMore]);

  return { rows, trendingFrom, error, loadingMore, refreshing, refresh, loadMore: () => void loadMore(false), done };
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
