import { countLabel, timeAgo, type SocialAchievementCard, type SocialPost, type SocialWorkoutCard } from "@squad-six/shared";
import { router } from "expo-router";
import { memo, useEffect, useRef, useState } from "react";
import { Alert, Image, Pressable, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/badge";
import { Card } from "@/components/card";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { chooseAction } from "@/lib/action-sheet";
import { haptic } from "@/lib/haptics";
import { activityLabel } from "@/features/history/view";
import { formatDistance, usesMiles } from "@/features/workout/tracking/track";
import { usePhotoUrl } from "@/features/photos/avatars";
import { useTheme } from "@/theme/theme";
import { medal, minTouch, motion, radius, space } from "@/theme/tokens";
import { blockUser, deletePost, reportPost, socialErrorMessage, unfollowUser } from "./api";
import { like, patchFeeds } from "./use-feed";

type Props = {
  post: SocialPost;
  /** In the feed the text is clipped and the card opens the post; on the post screen it's all shown. */
  full?: boolean;
  onDeleted?: () => void;
};

const MIN_RATIO = 4 / 5; // tallest a photo or video is shown (portrait)
const MAX_RATIO = 16 / 9; // widest

// One post: who and when, the words, the photo, video, workout or achievement, then likes and comments.
// Built from the app's own pieces: a raised card, the avatar, the week board's deep teal for shared
// workouts, the podium's metals for challenge tiers.
export const PostCard = memo(function PostCard({ post, full = false, onDeleted }: Props) {
  const t = useTheme();
  const [expanded, setExpanded] = useState(full);
  const open = () => router.push({ pathname: "/social-post/[id]", params: { id: post.id } });
  const name = post.author_name || "Squad Six athlete";

  return (
    <Card>
      <View style={styles.head}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${name}'s profile`}
          onPress={() => router.push({ pathname: "/athlete/[id]", params: { id: post.author_id } })}
          style={styles.author}
          hitSlop={4}
        >
          <Avatar name={name} path={post.author_avatar} size={40} />
          <View style={styles.authorText}>
            <T variant="label" numberOfLines={1}>
              {name}
            </T>
            <T variant="small" tone="textMuted" numberOfLines={1}>
              {[post.author_city, timeAgo(post.created_at, new Date())].filter(Boolean).join(" · ")}
            </T>
          </View>
        </Pressable>
        {post.visibility === "squad" && <Badge label="Squad only" />}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Post options"
          hitSlop={8}
          onPress={() => void postMenu(post, onDeleted)}
          style={({ pressed }) => [styles.iconButton, pressed && { backgroundColor: t.color.surfacePressed }]}
        >
          <Icon name="ellipsis" size={18} color={t.color.textMuted} />
        </Pressable>
      </View>

      {post.hidden && (
        <T variant="small" tone="warning">
          Hidden from others while it&apos;s reviewed, after reports from the community.
        </T>
      )}

      {post.body ? (
        <Pressable disabled={full} onPress={() => (expanded ? open() : setExpanded(true))} accessibilityRole={full ? "text" : "button"}>
          <T numberOfLines={expanded ? undefined : 6}>{post.body}</T>
          {!expanded && post.body.length > 280 ? (
            <T variant="label" tone="accent">
              More
            </T>
          ) : null}
        </Pressable>
      ) : null}

      {(post.kind === "photo" || post.kind === "video") && post.media_path ? <Media post={post} onLike={() => !post.liked_by_me && void like(post)} /> : null}
      {post.workout ? <WorkoutTile card={post.workout} /> : null}
      {post.achievement ? <AchievementTile card={post.achievement} /> : null}

      <Actions post={post} onComments={full ? undefined : open} />
    </Card>
  );
});

async function postMenu(post: SocialPost, onDeleted?: () => void) {
  const name = post.author_name || "this person";
  const choice = await chooseAction(
    post.mine ? "Your post" : name,
    post.mine
      ? [{ label: "Delete post", value: "delete" as const, destructive: true }]
      : [
          ...(post.following_author ? [{ label: `Unfollow ${name}`, value: "unfollow" as const }] : []),
          { label: "Report post", value: "report" as const, destructive: true },
          { label: `Block ${name}`, value: "block" as const, destructive: true },
        ],
  );
  try {
    if (choice === "delete") {
      const ok = await confirm("Delete this post?", "It's removed for everyone, with its likes and comments.", "Delete");
      if (!ok) return;
      await deletePost(post.id);
      patchFeeds({ id: post.id, remove: true });
      onDeleted?.();
    } else if (choice === "unfollow") {
      await unfollowUser(post.author_id);
      patchFeeds({ id: post.id, post: { following_author: false } });
    } else if (choice === "report") {
      const ok = await confirm("Report this post?", "Squad Six reviews reported posts. After a few reports it's hidden until then.", "Report");
      if (!ok) return;
      await reportPost(post.id);
      Alert.alert("Thanks for reporting", "We'll take a look. You can also block this person so you don't see them.");
    } else if (choice === "block") {
      const ok = await confirm(`Block ${name}?`, "You won't see each other's posts, comments or profiles. You can unblock them in Settings.", "Block");
      if (!ok) return;
      await blockUser(post.author_id);
      patchFeeds({ id: post.id, removeAuthor: post.author_id });
      onDeleted?.();
    }
  } catch (e) {
    Alert.alert("Couldn't do that", socialErrorMessage(e) ?? "Check your connection and try again.");
  }
}

export function confirm(title: string, message: string, action: string): Promise<boolean> {
  return new Promise((resolve) =>
    Alert.alert(title, message, [
      { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
      { text: action, style: "destructive", onPress: () => resolve(true) },
    ]),
  );
}

/** A photo or a video's poster, shown at its own shape (between 4:5 and 16:9). Double-tap a photo to like it. */
function Media({ post, onLike }: { post: SocialPost; onLike: () => void }) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const isVideo = post.kind === "video";
  const url = usePhotoUrl("social-media", isVideo ? post.poster_path : post.media_path);
  const ratio = Math.min(MAX_RATIO, Math.max(MIN_RATIO, (post.media_width ?? 4) / (post.media_height ?? 3)));
  const lastTap = useRef(0);
  const mounted = useRef(true);
  useEffect(
    () => () => {
      mounted.current = false;
    },
    [],
  );
  const heart = useSharedValue(0);
  const heartStyle = useAnimatedStyle(() => ({ opacity: heart.value, transform: [{ scale: 0.6 + heart.value * 0.5 }] }));

  const onPress = () => {
    const now = Date.now();
    if (!isVideo && now - lastTap.current < 280) {
      lastTap.current = 0;
      haptic.tap();
      onLike();
      if (!reduced) heart.set(withSequence(withSpring(1, motion.spring.press), withTiming(0, { duration: 420 })));
      return;
    }
    lastTap.current = now;
    // A short wait tells a single tap from a double tap on photos; videos open at once.
    setTimeout(
      () => {
        if (!mounted.current || (!isVideo && lastTap.current !== now)) return;
        router.push({ pathname: "/media-viewer", params: { path: post.media_path!, kind: post.kind } });
      },
      isVideo ? 0 : 290,
    );
  };

  return (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel={isVideo ? `Video, ${Math.round(post.media_seconds ?? 0)} seconds. Plays full screen` : "Photo. Opens full screen. Double-tap to like"}
      onPress={onPress}
      style={[styles.media, { aspectRatio: ratio, backgroundColor: t.color.surfaceSunken }]}
    >
      {url ? <Image source={{ uri: url }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
      {isVideo && (
        <>
          <View style={styles.play}>
            <Icon name="play.fill" size={22} color="#FFFFFF" />
          </View>
          <View style={styles.duration}>
            <T variant="caption" style={styles.onScrim} numeric>
              {clock(post.media_seconds ?? 0)}
            </T>
          </View>
        </>
      )}
      <Animated.View pointerEvents="none" style={[styles.bigHeart, heartStyle]}>
        <Icon name="heart.fill" size={84} color="#FFFFFF" />
      </Animated.View>
    </Pressable>
  );
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

/** A shared workout on the week board's deep teal: points first, then what it was. */
function WorkoutTile({ card }: { card: SocialWorkoutCard }) {
  const t = useTheme();
  const miles = usesMiles(Intl.DateTimeFormat().resolvedOptions().locale);
  const counted = card.outcome === "counted";
  const details = [`${card.active_minutes} min`, card.distance_m ? formatDistance(card.distance_m, miles) : null].filter(Boolean).join(" · ");
  return (
    <View style={[styles.board, { backgroundColor: t.color.board }]} accessible accessibilityLabel={`${activityLabel(card.activity)}, ${details}. ${counted ? `${card.points} points` : "No points"}`}>
      <View style={styles.boardText}>
        <T variant="headline" tone="onBoard">
          {activityLabel(card.activity)}
        </T>
        <T variant="small" tone="onBoardMuted">
          {details}
        </T>
        <T variant="caption" tone="onBoardMuted">
          {counted ? "Counted workout" : card.outcome === "unverified" ? "Timer only, no points" : "Points pending"}
        </T>
      </View>
      {counted ? (
        <View style={styles.points}>
          <T variant="metric" numeric style={{ color: t.color.accent }}>
            {`+${card.points}`}
          </T>
          <T variant="caption" tone="onBoardMuted">
            points
          </T>
        </View>
      ) : null}
    </View>
  );
}

const TIER_METAL: Record<string, (typeof medal)[1 | 2 | 3]> = { gold: medal[1], silver: medal[2], bronze: medal[3] };

/** A challenge tier reached, in the podium's metal for that tier. */
function AchievementTile({ card }: { card: SocialAchievementCard }) {
  const t = useTheme();
  const metal = TIER_METAL[card.tier] ?? medal[1];
  const tier = card.tier.charAt(0).toUpperCase() + card.tier.slice(1);
  return (
    <View style={[styles.board, { backgroundColor: t.color.board }]} accessible accessibilityLabel={`${tier} in ${card.challenge}, ${card.points} points`}>
      <View style={[styles.medal, { backgroundColor: metal.mid, borderColor: metal.top, boxShadow: metal.glow }]}>
        <Icon name="medal.fill" size={22} color={metal.ink} />
      </View>
      <View style={styles.boardText}>
        <T variant="headline" tone="onBoard">{`${tier} reached`}</T>
        <T variant="small" tone="onBoardMuted" numberOfLines={2}>
          {card.challenge}
        </T>
      </View>
      <T variant="metric" numeric style={{ color: t.color.accent }}>
        {`+${card.points}`}
      </T>
    </View>
  );
}

function Actions({ post, onComments }: { post: SocialPost; onComments?: () => void }) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <View style={styles.actions}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={post.liked_by_me ? "Unlike" : "Like"}
        accessibilityValue={{ text: countLabel(post.like_count, "like", "likes") }}
        accessibilityState={{ selected: post.liked_by_me }}
        onPress={() => {
          haptic.select();
          if (!post.liked_by_me && !reduced) scale.set(withSequence(withTiming(1.25, { duration: 110 }), withSpring(1, motion.spring.press)));
          void like(post);
        }}
        style={styles.action}
      >
        <Animated.View style={pop}>
          <Icon name={post.liked_by_me ? "heart.fill" : "heart"} size={20} color={post.liked_by_me ? t.color.accentText : t.color.textMuted} />
        </Animated.View>
        <T variant="label" tone={post.liked_by_me ? "accent" : "textMuted"} numeric>
          {post.like_count > 0 ? String(post.like_count) : "Like"}
        </T>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={countLabel(post.comment_count, "comment", "comments")}
        disabled={!onComments}
        onPress={onComments}
        style={styles.action}
      >
        <Icon name="bubble.right" size={19} color={t.color.textMuted} />
        <T variant="label" tone="textMuted" numeric>
          {post.comment_count > 0 ? String(post.comment_count) : "Comment"}
        </T>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: space.sm },
  author: { flex: 1, flexDirection: "row", alignItems: "center", gap: space.sm, minHeight: minTouch },
  authorText: { flex: 1, gap: 2 },
  iconButton: { width: 40, height: 40, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", marginRight: -space.sm },
  media: { borderRadius: radius.tile, borderCurve: "continuous", overflow: "hidden", alignItems: "center", justifyContent: "center" },
  play: { width: 56, height: 56, borderRadius: 28, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center", paddingLeft: 3 },
  duration: { position: "absolute", right: space.sm, bottom: space.sm, paddingHorizontal: space.sm, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: "rgba(0,0,0,0.55)" },
  onScrim: { color: "#FFFFFF" },
  bigHeart: { position: "absolute" },
  board: { flexDirection: "row", alignItems: "center", gap: space.md, padding: space.md, borderRadius: radius.tile, borderCurve: "continuous" },
  boardText: { flex: 1, gap: 2 },
  points: { alignItems: "flex-end" },
  medal: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  actions: { flexDirection: "row", gap: space.lg, marginBottom: -space.xs },
  action: { flexDirection: "row", alignItems: "center", gap: space.xs, minHeight: minTouch - 8, paddingRight: space.xs },
});
