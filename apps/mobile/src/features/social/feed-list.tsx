import type { SocialPost } from "@squad-six/shared";
import { useCallback, useRef, type ReactElement } from "react";
import { FlatList, Platform, RefreshControl, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAboveTabs } from "@/components/above-tabs";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { AbovePicture, useClearTop } from "@/components/picture-header";
import { SectionHeader } from "@/components/section-header";
import { isOffline, loadErrorMessage } from "@/lib/errors";
import { useShown } from "@/lib/use-page";
import { useTheme } from "@/theme/theme";
import { layout, palette, space } from "@/theme/tokens";
import { PostCard } from "./post-card";
import { useNewPost, type useFeed } from "./use-feed";

type Props = {
  aboveTabBar?: boolean;
  feed: ReturnType<typeof useFeed>;
  /** Above the posts (a profile, the composer prompt, the feed switch). */
  header?: ReactElement;
  /** It starts with a picture, right from the top edge (components/picture-header): how far down that header reaches. */
  picture?: { top: number; onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void };
  /** Whose posts they are isn't known yet, so nothing is said about them. */
  waiting?: boolean;
  /** Shown when there are no posts at all. */
  empty: ReactElement;
  /** Shown above the first trending post (For you only). */
  trendingIntro?: ReactElement;
  /** Posts of people one may not know yet: they can be followed from here. Trending posts always are. */
  toFollow?: boolean;
};

/** This close to its top a feed may change without anybody losing their place. */
const TOP = 300;

// A long list of posts that only renders what's on screen and loads the next page near the end.
export function FeedList({ feed, header, picture, waiting = false, empty, trendingIntro, toFollow = false, aboveTabBar = false }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { bottom, bar } = useAboveTabs(aboveTabBar);
  useClearTop(!!picture);
  const rows = waiting ? [] : (feed.rows ?? []);
  const { trendingFrom, freshen, failed } = feed;
  const at = useRef(0);
  const list = useRef<FlatList<SocialPost>>(null);
  useNewPost(() => list.current?.scrollToOffset({ offset: 0, animated: false }));
  useShown(
    useCallback(() => {
      if (at.current < TOP) freshen();
    }, [freshen]),
  );

  const renderItem = ({ item, index }: { item: SocialPost; index: number }) =>
    index === trendingFrom ? (
      <View style={styles.gap}>
        <View style={[styles.gap, { paddingLeft: insets.left + layout.gutter, paddingRight: insets.right + layout.gutter }]}>
          <SectionHeader title="Trending" subtitle="Popular posts from the whole community this week" />
          {index === 0 && trendingIntro ? trendingIntro : null}
        </View>
        <PostCard post={item} toFollow />
      </View>
    ) : (
      <PostCard post={item} toFollow={toFollow || (trendingFrom !== null && index > trendingFrom)} />
    );

  return (
    <>
      <FlatList
        ref={list}
        data={rows}
        keyExtractor={(p) => p.id}
        renderItem={renderItem}
        style={{ backgroundColor: t.color.background }}
        contentContainerStyle={[
          styles.content,
          // Posts run edge to edge, like an activity feed; the header and the empty state keep the gutter.
          { paddingTop: picture ? 0 : layout.gutter, paddingLeft: insets.left, paddingRight: insets.right, paddingBottom: bottom + layout.gutter },
        ]}
        ListHeaderComponent={
          <View style={[styles.gap, styles.header, { paddingHorizontal: layout.gutter }]}>
            {header}
            {picture ? <AbovePicture refreshing={feed.refreshing} /> : null}
            {failed && !failed.further && !waiting ? <Failed error={failed.error} what="posts" onRetry={() => void feed.refresh()} /> : null}
            {feed.rows === null && !failed && !waiting ? <Loading label="Loading posts" /> : null}
          </View>
        }
        ListEmptyComponent={feed.rows !== null && !failed && !waiting ? <View style={{ paddingHorizontal: layout.gutter }}>{empty}</View> : undefined}
        ListFooterComponent={
          feed.loadingMore ? (
            <Loading label="Loading more posts" />
          ) : failed?.further ? (
            <View style={styles.end}>
              <Failed error={failed.error} what="more posts" onRetry={feed.loadMore} />
            </View>
          ) : undefined
        }
        // Not by itself again after it failed: the message changes how long the list is, and with that it would ask for ever.
        onEndReached={failed ? undefined : feed.loadMore}
        onEndReachedThreshold={0.6}
        refreshControl={
          <RefreshControl
            refreshing={feed.refreshing}
            onRefresh={() => void feed.refresh()}
            {...(picture && { tintColor: palette.field.accent, progressViewOffset: picture.top })}
          />
        }
        onScroll={(e) => {
          at.current = e.nativeEvent.contentOffset.y;
          picture?.onScroll(e);
        }}
        scrollEventThrottle={32}
        keyboardShouldPersistTaps="handled"
        // Only on Android: on iOS it can leave image cards of different heights blank while scrolling.
        removeClippedSubviews={Platform.OS === "android"}
        initialNumToRender={4}
        windowSize={7}
      />
      {bar}
    </>
  );
}

/** Being offline is no fault of anybody's, so it is said calmly. */
const Failed = ({ error, what, onRetry }: { error: unknown; what: string; onRetry: () => void }) => (
  <Notice tone={isOffline(error) ? "info" : "danger"} message={loadErrorMessage(what, error)} action={{ label: "Try again", onPress: onRetry }} />
);

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
  end: { paddingHorizontal: layout.gutter, paddingVertical: space.md },
  gap: { gap: layout.sectionGap },
  header: { paddingBottom: space.md },
});
