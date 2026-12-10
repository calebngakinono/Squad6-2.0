import { countLabel, timeAgo, type SocialAchievementCard, type SocialPost, type SocialWorkoutCard } from "@squad-six/shared";
import { useUnitSystem } from "@/features/settings/units";
import { router } from "expo-router";
import { memo, useEffect, useRef, useState, type ComponentRef, type RefObject } from "react";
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
import { ACTIVITY_SYMBOL } from "@/features/workout/activity-symbol";
import type { Activity } from "@/features/workout/machine";
import { useCertified, usePhotoUrl } from "@/features/photos/avatars";
import { useTheme } from "@/theme/theme";
import { layout, medal, minTouch, motion, radius, space } from "@/theme/tokens";
import { blockUser, deletePost, reportPost, socialErrorMessage, unfollowUser } from "./api";
import { like, patchFeeds } from "./use-feed";
import { CertifiedMark } from "@/components/certified-mark";

type Props = {
  post: SocialPost;
  /** In the feed the text is clipped and the card opens the post; on the post screen it's all shown. */
  full?: boolean;
  onDeleted?: () => void;
};

type CardHandle = ComponentRef<typeof View>;

const MIN_RATIO = 4 / 5; // tallest a photo or video is shown (portrait)
const MAX_RATIO = 16 / 9; // widest

// One post (Social v2, 2026-12-10). Reads like a photo feed, not a results sheet: the athlete's name in
// plain semibold (teal when it's me), then the picture straight under it, full-bleed, then likes and
// comments as compact icons on the left, then the caption. Text and workout posts keep their words and
// numbers up top. Posts are separated by space and a hairline, not heavy lane lines. Challenge tiers
// use the podium's metals.
export const PostCard = memo(function PostCard({ post, full = false, onDeleted }: Props) {
  const t = useTheme();
  const [expanded, setExpanded] = useState(full);
  const open = () => router.push({ pathname: "/social-post/[id]", params: { id: post.id } });
  const name = post.author_name || "Squad Six athlete";
  const certified = useCertified([post.author_id])[post.author_id] ?? false;

  const workout = post.workout;
  // The result card, captured as a picture when I share my own workout.
  const cardRef = useRef<CardHandle>(null);
  const hasMedia = (post.kind === "photo" || post.kind === "video") && !!post.media_path;
  const body = post.body ? (
    <Pressable style={styles.inset} disabled={full} onPress={() => (expanded ? open() : setExpanded(true))} accessibilityRole={full ? "text" : "button"}>
      <T numberOfLines={expanded ? undefined : hasMedia ? 3 : 6}>{post.body}</T>
      {!expanded && post.body.length > (hasMedia ? 140 : 280) ? (
        <T variant="label" tone="link">
          More
        </T>
      ) : null}
    </Pressable>
  ) : null;
  return (
    <View style={[styles.post, { borderTopColor: t.color.border }]}>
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
              <T variant="label" tone={post.mine ? "accent" : "text"} numberOfLines={1} style={styles.nameShrink}>
                {name}
              </T>
              {certified ? <CertifiedMark /> : null}
            </View>
            <T variant="caption" tone="textMuted" numberOfLines={1}>
              {[timeAgo(post.created_at, new Date()), post.author_city].filter(Boolean).join(" · ")}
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
        <T variant="small" tone="warning" style={styles.inset}>
          Hidden from others while it&apos;s reviewed, after reports from the community.
        </T>
      )}

      {hasMedia ? null : body}

      {hasMedia ? <Media post={post} onLike={() => !post.liked_by_me && void like(post)} /> : null}
      {workout ? <WorkoutCard card={workout} cardRef={cardRef} /> : null}
      {post.achievement ? <AchievementTile card={post.achievement} /> : null}

      <Actions post={post} onComments={full ? undefined : open} onShare={workout && post.mine ? () => void shareCard(cardRef) : undefined} />
      {/* On a photo the words are its caption, under the likes, like any photo feed. */}
      {hasMedia ? body : null}
    </View>
  );
});

/**
 * My workout's result card as a picture, out through the system share sheet (Instagram Stories,
 * Messages, Photos…). Only my own posts: someone else's workout isn't mine to export. The modules are
 * loaded on tap so an older development build without them still opens; it just says sharing isn't there.
 */
async function shareCard(ref: RefObject<CardHandle | null>) {
  if (!ref.current) return;
  haptic.tap();
  try {
    const [{ captureRef }, Sharing] = await Promise.all([import("react-native-view-shot"), import("expo-sharing")]);
    if (!(await Sharing.isAvailableAsync())) {
      Alert.alert("Sharing isn't available", "This phone can't open the share sheet right now.");
      return;
    }
    const uri = await captureRef(ref, { format: "png", quality: 1, result: "tmpfile" });
    await Sharing.shareAsync(uri, { mimeType: "image/png", UTI: "public.png" });
  } catch {
    Alert.alert("Couldn't share", "Update the app and try again.");
  }
}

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
  // A picture that can't load is left out rather than shown as a big empty box.
  const [failed, setFailed] = useState(false);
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

  if (failed) return null;
  return (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel={isVideo ? `Video, ${Math.round(post.media_seconds ?? 0)} seconds. Plays full screen` : "Photo. Opens full screen. Double-tap to like"}
      onPress={onPress}
      style={[styles.media, { aspectRatio: ratio, backgroundColor: t.color.surfaceSunken }]}
    >
      {url ? <Image source={{ uri: url }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors onError={() => setFailed(true)} /> : null}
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

/**
 * A finished workout as a result card worth sharing (2026-12-10): mint on paper, deep teal on dark, the
 * activity's figure in a teal disc, the time as the big number, distance beside it when the athlete
 * included it, points as a solid teal pill, a large faded figure behind and a small Squad Six mark.
 * Every number comes from the server's card; a workout that didn't count says so instead of a pill.
 */
function WorkoutCard({ card, cardRef }: { card: SocialWorkoutCard; cardRef?: RefObject<CardHandle | null> }) {
  const t = useTheme();
  const miles = useUnitSystem() === "us";
  const counted = card.outcome === "counted";
  const symbol = ACTIVITY_SYMBOL[card.activity as Activity] ?? ACTIVITY_SYMBOL.other;
  const name = activityLabel(card.activity);
  const time = duration(card.active_minutes);
  const distance = card.distance_m ? formatDistance(card.distance_m, miles) : null;
  const note = counted ? null : card.outcome === "unverified" ? "Timer only, no points" : "Points pending";
  return (
    <View
      ref={cardRef}
      collapsable={false}
      style={[styles.inset, styles.result, { backgroundColor: t.color.accentSoft }]}
      accessible
      accessibilityLabel={`${name}, ${workoutDay(card.local_date)}. Time ${time}${distance ? `, distance ${distance}` : ""}. ${counted ? `${card.points} points` : note}`}
    >
      <View pointerEvents="none" style={styles.watermark}>
        <Icon name={symbol} size={150} color={t.color.accentText} />
      </View>
      <View style={styles.resultHead}>
        <View style={[styles.disc, { backgroundColor: t.color.accent }]}>
          <Icon name={symbol} size={22} color={t.color.onAccent} />
        </View>
        <View style={styles.resultTitle}>
          <T variant="heading" numberOfLines={1}>
            {name}
          </T>
          <T variant="caption" tone="textMuted" numberOfLines={1}>
            {workoutDay(card.local_date)}
          </T>
        </View>
      </View>
      <View style={styles.figures}>
        <Figure value={time} label="Time" />
        {distance ? <Figure value={distance} label="Distance" /> : null}
      </View>
      <View style={styles.resultFoot}>
        {counted ? (
          <View style={[styles.pointsPill, { backgroundColor: t.color.accent }]}>
            <T variant="label" numeric style={{ color: t.color.onAccent }}>{`+${card.points} pts`}</T>
          </View>
        ) : (
          <T variant="caption" tone="textMuted">
            {note}
          </T>
        )}
        <T variant="caption" tone="accent" style={styles.brand}>
          SQUAD SIX
        </T>
      </View>
    </View>
  );
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.figure}>
      <T variant="display" numeric numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>
        {value}
      </T>
      <T variant="caption" tone="textMuted">
        {label}
      </T>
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

function Actions({ post, onComments, onShare }: { post: SocialPost; onComments?: () => void; onShare?: () => void }) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <View style={[styles.actions, styles.inset]}>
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
          <Icon name={post.liked_by_me ? "heart.fill" : "heart"} size={24} color={post.liked_by_me ? t.color.accentText : t.color.text} />
        </Animated.View>
        {post.like_count > 0 ? (
          <T variant="label" tone={post.liked_by_me ? "accent" : "text"} numeric>
            {String(post.like_count)}
          </T>
        ) : null}
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={countLabel(post.comment_count, "comment", "comments")}
        disabled={!onComments}
        onPress={onComments}
        style={styles.action}
      >
        <Icon name="bubble.right" size={23} color={t.color.text} />
        {post.comment_count > 0 ? (
          <T variant="label" numeric>
            {String(post.comment_count)}
          </T>
        ) : null}
      </Pressable>
      {onShare ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Share workout card" accessibilityHint="Opens the share sheet with a picture of this card" onPress={onShare} style={[styles.action, styles.share]}>
          <Icon name="square.and.arrow.up" size={22} color={t.color.text} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  nameRow: { flexDirection: "row", alignItems: "center", gap: space.xs },
  nameShrink: { flexShrink: 1 },
  post: { paddingTop: space.md, paddingBottom: space.lg, gap: space.sm, borderTopWidth: StyleSheet.hairlineWidth },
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
  result: { borderRadius: radius.card, padding: space.md, gap: space.md, overflow: "hidden" },
  watermark: { position: "absolute", right: -space.lg, bottom: -space.lg, opacity: 0.12 },
  resultHead: { flexDirection: "row", alignItems: "center", gap: space.sm },
  disc: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  resultTitle: { flex: 1, gap: 2 },
  figures: { flexDirection: "row", gap: space.xl },
  figure: { flexShrink: 1 },
  resultFoot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  pointsPill: { borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: space.xs },
  brand: { letterSpacing: 1.5 },
  medal: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  actions: { flexDirection: "row", gap: space.sm, marginLeft: layout.gutter - space.xs, marginVertical: -space.xs },
  share: { marginLeft: "auto", marginRight: layout.gutter - space.xs },
  action: { flexDirection: "row", alignItems: "center", gap: space.xs, minHeight: minTouch, minWidth: minTouch, paddingHorizontal: space.xs },
});
