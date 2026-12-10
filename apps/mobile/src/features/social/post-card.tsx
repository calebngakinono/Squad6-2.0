import { countLabel, timeAgo, type SocialAchievementCard, type SocialPost, type SocialWorkoutCard } from "@squad-six/shared";
import { useUnitSystem } from "@/features/settings/units";
import { router } from "expo-router";
import { memo, useEffect, useRef, useState } from "react";
import { Alert, Image, Pressable, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/badge";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { chooseAction } from "@/lib/action-sheet";
import { haptic } from "@/lib/haptics";
import { activityLabel, dayLabel } from "@/features/history/view";
import { formatDistance } from "@/features/workout/tracking/track";
import { useCertified, usePhotoUrl } from "@/features/photos/avatars";
import { useTheme } from "@/theme/theme";
import { borderWidth, layout, medal, minTouch, motion, radius, space } from "@/theme/tokens";
import { blockUser, deletePost, reportPost, socialErrorMessage, unfollowUser } from "./api";
import { like, patchFeeds } from "./use-feed";
import { CertifiedMark } from "@/components/certified-mark";

type Props = {
  post: SocialPost;
  /** In the feed the text is clipped and the card opens the post; on the post screen it's all shown. */
  full?: boolean;
  onDeleted?: () => void;
};

const MIN_RATIO = 4 / 5; // tallest a photo or video is shown (portrait)
const MAX_RATIO = 16 / 9; // widest

// One post, laid out like a results sheet: a lane line opens it, the athlete's name in condensed caps
// (volt when it's me), a workout's name as a big condensed headline with its numbers in ruled columns,
// the words, a photo or video full-bleed, then likes and comments under a hairline. Posts run edge to
// edge and are separated by the lane line, not boxed. Challenge tiers use the podium's metals.
export const PostCard = memo(function PostCard({ post, full = false, onDeleted }: Props) {
  const t = useTheme();
  const [expanded, setExpanded] = useState(full);
  const open = () => router.push({ pathname: "/social-post/[id]", params: { id: post.id } });
  const name = post.author_name || "Squad Six athlete";
  const certified = useCertified([post.author_id])[post.author_id] ?? false;

  const workout = post.workout;
  return (
    <View style={[styles.post, { borderTopColor: t.color.borderStrong }]}>
      <View style={[styles.head, styles.inset]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${name}${certified ? ", certified" : ""}, profile`}
          onPress={() => router.push({ pathname: "/athlete/[id]", params: { id: post.author_id } })}
          style={styles.author}
          hitSlop={4}
        >
          <Avatar name={name} path={post.author_avatar} size={36} tone={post.mine ? "accent" : "raised"} />
          <View style={styles.authorText}>
            <View style={styles.nameRow}>
              <T variant="heading" tone={post.mine ? "accent" : "text"} numberOfLines={1} style={styles.nameShrink}>
                {name}
              </T>
              {certified ? <CertifiedMark /> : null}
            </View>
            <T variant="caption" tone="textMuted" numberOfLines={1}>
              {[workout ? workoutDay(workout.local_date) : timeAgo(post.created_at, new Date()), post.author_city].filter(Boolean).join(" · ")}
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

      {workout ? <WorkoutHeadline card={workout} /> : null}

      {post.hidden && (
        <T variant="small" tone="warning" style={styles.inset}>
          Hidden from others while it&apos;s reviewed, after reports from the community.
        </T>
      )}

      {post.body ? (
        <Pressable style={styles.inset} disabled={full} onPress={() => (expanded ? open() : setExpanded(true))} accessibilityRole={full ? "text" : "button"}>
          <T numberOfLines={expanded ? undefined : 6}>{post.body}</T>
          {!expanded && post.body.length > 280 ? (
            <T variant="label" tone="link">
              More
            </T>
          ) : null}
        </Pressable>
      ) : null}

      {(post.kind === "photo" || post.kind === "video") && post.media_path ? <Media post={post} onLike={() => !post.liked_by_me && void like(post)} /> : null}
      {workout ? <WorkoutStats card={workout} mine={post.mine} /> : null}
      {post.achievement ? <AchievementTile card={post.achievement} /> : null}

      <Actions post={post} onComments={full ? undefined : open} />
    </View>
  );
});

async function postMenu(post: SocialPost, onDeleted?: () => void) {
  const name = post.author_name || "this athlete";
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
      Alert.alert("Thanks for reporting", "We'll take a look. You can also block this athlete so you don't see them.");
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

/** "Today", "Yesterday" or "Thu, Nov 27": the day the workout was done (the athlete's own calendar). */
function workoutDay(localDate: string): string {
  return dayLabel(localDate, new Date());
}

/** The workout's name, big: the activity in condensed caps, like the event on a results sheet. */
function WorkoutHeadline({ card }: { card: SocialWorkoutCard }) {
  return (
    <T variant="sign" style={styles.inset} numberOfLines={2}>
      {activityLabel(card.activity)}
    </T>
  );
}

/**
 * The numbers under the title in a labelled row: Time, Distance (only when the athlete chose to include
 * it), Points. A small line under it says when a workout did not count. All from the server's card.
 */
function WorkoutStats({ card, mine }: { card: SocialWorkoutCard; mine: boolean }) {
  const t = useTheme();
  const miles = useUnitSystem() === "us";
  const counted = card.outcome === "counted";
  const cells = [
    { label: "Time", value: duration(card.active_minutes) },
    ...(card.distance_m ? [{ label: "Distance", value: formatDistance(card.distance_m, miles) }] : []),
    ...(counted ? [{ label: "Points", value: `+${card.points}`, accent: mine }] : []),
  ];
  const note = counted ? null : card.outcome === "unverified" ? "Timer only, no points" : "Points pending";
  return (
    <View style={[styles.inset, styles.statsBlock]} accessible accessibilityLabel={`${activityLabel(card.activity)}. ${cells.map((c) => `${c.label} ${c.value}`).join(", ")}${note ? `. ${note}` : ""}`}>
      <View style={styles.stats}>
        {cells.map((c, i) => (
          <View key={c.label} style={[styles.stat, i > 0 && { borderLeftWidth: borderWidth.thin, borderLeftColor: t.color.border, paddingLeft: space.md }]}>
            <T variant="caption" tone="textMuted">
              {c.label.toUpperCase()}
            </T>
            <T variant="metric" numeric numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.4} style={c.accent ? { color: t.color.accentText } : undefined}>
              {c.value}
            </T>
          </View>
        ))}
      </View>
      {note ? (
        <T variant="caption" tone="textMuted">
          {note}
        </T>
      ) : null}
    </View>
  );
}

/** 42 → "42m", 95 → "1h 35m". */
const duration = (minutes: number) => {
  const m = Math.round(minutes);
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`;
};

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
      <T variant="metric" numeric style={{ color: t.color.boardFill }}>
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
    <View style={[styles.actions, { borderTopColor: t.color.border }]}>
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
  nameRow: { flexDirection: "row", alignItems: "center", gap: space.xs },
  nameShrink: { flexShrink: 1 },
  post: { paddingTop: space.md, gap: space.md, borderTopWidth: 2 },
  inset: { marginHorizontal: layout.gutter },
  head: { flexDirection: "row", alignItems: "center", gap: space.sm },
  author: { flex: 1, flexDirection: "row", alignItems: "center", gap: space.sm, minHeight: minTouch },
  authorText: { flex: 1, gap: 2 },
  iconButton: { width: 40, height: 40, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", marginRight: -space.sm },
  media: { overflow: "hidden", alignItems: "center", justifyContent: "center" },
  play: { width: 56, height: 56, borderRadius: 28, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center", paddingLeft: 3 },
  duration: { position: "absolute", right: space.sm, bottom: space.sm, paddingHorizontal: space.sm, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: "rgba(0,0,0,0.55)" },
  onScrim: { color: "#FFFFFF" },
  bigHeart: { position: "absolute" },
  board: { flexDirection: "row", alignItems: "center", gap: space.md, paddingVertical: space.md, paddingHorizontal: layout.gutter },
  boardText: { flex: 1, gap: 2 },
  statsBlock: { gap: space.sm },
  stats: { flexDirection: "row", gap: space.md },
  stat: { gap: 2, minWidth: 64, flexShrink: 1 },
  medal: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  actions: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth },
  action: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: space.xs, minHeight: minTouch },
});
