import type { SocialPost } from "@squad-six/shared";
import type { ReactElement } from "react";
import { ActivityIndicator, FlatList, Platform, RefreshControl, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAboveTabs } from "@/components/above-tabs";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { AbovePicture, useClearTop } from "@/components/picture-header";
import { SectionHeader } from "@/components/section-header";
import { useTheme } from "@/theme/theme";
import { layout, palette, space } from "@/theme/tokens";
import { PostCard } from "./post-card";
import type { useFeed } from "./use-feed";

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
};

// A long list of posts that only renders what's on screen and loads the next page near the end.
export function FeedList({ feed, header, picture, waiting = false, empty, trendingIntro, aboveTabBar = false }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { bottom, bar } = useAboveTabs(aboveTabBar);
  useClearTop(!!picture);
  const rows = waiting ? [] : (feed.rows ?? []);

  const renderItem = ({ item, index }: { item: SocialPost; index: number }) =>
    index === feed.trendingFrom ? (
      <View style={styles.gap}>
        <View style={[styles.gap, { paddingLeft: insets.left + layout.gutter, paddingRight: insets.right + layout.gutter }]}>
          <SectionHeader title="Trending" subtitle="Popular posts from the whole community this week" />
          {index === 0 && trendingIntro ? trendingIntro : null}
        </View>
        <PostCard post={item} />
      </View>
    ) : (
      <PostCard post={item} />
    );

  return (
    <>
      <FlatList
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
            {feed.error && !waiting ? <Notice message={feed.error} action={{ label: "Try again", onPress: () => void feed.refresh() }} /> : null}
            {feed.rows === null && !feed.error && !waiting ? <Loading label="Loading posts" /> : null}
          </View>
        }
        ListEmptyComponent={feed.rows !== null && !feed.error && !waiting ? <View style={{ paddingHorizontal: layout.gutter }}>{empty}</View> : undefined}
        ListFooterComponent={feed.loadingMore ? <ActivityIndicator style={styles.spinner} color={t.color.textMuted} accessibilityLabel="Loading more posts" /> : undefined}
        ItemSeparatorComponent={Separator}
        onEndReached={feed.loadMore}
        onEndReachedThreshold={0.6}
        refreshControl={
          <RefreshControl
            refreshing={feed.refreshing}
            onRefresh={() => void feed.refresh()}
            {...(picture && { tintColor: palette.field.accent, progressViewOffset: picture.top })}
          />
        }
        onScroll={picture?.onScroll}
        scrollEventThrottle={picture ? 32 : undefined}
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

const Separator = () => <View style={styles.separator} />;

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
  gap: { gap: layout.sectionGap },
  header: { paddingBottom: space.md },
  separator: { height: 0 },
  spinner: { paddingVertical: space.lg },
});
