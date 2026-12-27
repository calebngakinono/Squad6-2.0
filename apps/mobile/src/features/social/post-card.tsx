import { countLabel, timeAgo, type SocialLevelCard, type SocialPost } from "@squad-six/shared";
import { router } from "expo-router";
import { memo, useEffect, useRef, useState } from "react";
import { Alert, Image, Pressable, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/badge";
import { Icon } from "@/components/icon";
import { Medal } from "@/components/medal";
import { T } from "@/components/screen-text";
import { chooseAction } from "@/lib/action-sheet";
import { haptic } from "@/lib/haptics";
import { openShareAchievement } from "@/features/achievements/share";
import { openShare } from "@/features/history/share";
import { openShareRecap } from "@/features/recaps/share";
import { activityLabel } from "@/features/history/view";
import { deviceToday } from "@/lib/today";
import { usePhotoUrl } from "@/features/photos/avatars";
import { useTheme } from "@/theme/theme";
import { layout, minTouch, motion, radius, space } from "@/theme/tokens";
import { blockUser, deletePost, reportPost, socialErrorMessage, unfollowUser } from "./api";
import { like, patchFeeds } from "./use-feed";
import { NameMarks, useNameMarkLabels } from "@/components/name-marks";
import { PostedAchievement } from "./posted-achievement";
import { PostedSeason } from "./posted-season";
import { PostedWorkout } from "./posted-workout";

type Props = {
  post: SocialPost;
  /** In the feed the text is clipped and the card opens the post; on the post screen it's all shown. */
  full?: boolean;
  onDeleted?: () => void;
};

const MIN_RATIO = 4 / 5; // tallest a photo or video is shown (portrait)
const MAX_RATIO = 16 / 9; // widest

// One post (Social v2, 2026-12-10). Reads like a photo feed, not a results sheet: the athlete's name in
// plain semibold (teal when it's me), then the picture straight under it, full-bleed, then likes and
// comments as compact icons on the left, then the caption. Text and workout posts keep their words and
// numbers up top. Posts are separated by space and a hairline, not heavy lane lines. An achievement is
// its print and a season its own landscape, both shown like a photo.
export const PostCard = memo(function PostCard({ post, full = false, onDeleted }: Props) {
  const t = useTheme();
  const [expanded, setExpanded] = useState(full);
  const open = () => router.push({ pathname: "/social-post/[id]", params: { id: post.id } });
  const name = post.author_name || "Squad Six athlete";
  const marks = useNameMarkLabels([post.author_id])[post.author_id];

  const { workout, achievement, season } = post;
  const hasMedia = (post.kind === "photo" || post.kind === "video") && !!post.media_path;
  const isPicture = hasMedia || achievement !== null || season !== null;
  const share = workout
    ? { label: "Share workout", onPress: () => openShare({ card: workout, done: {}, name: activityLabel(workout.activity, workout.name) }) }
    : achievement
      ? { label: "Share achievement", onPress: () => openShareAchievement({ card: achievement, name, posted: true }) }
      : season
        ? { label: "Share season", onPress: () => openShareRecap({ name, posted: season }) }
        : undefined;
  const body = post.body ? (
    <Pressable style={styles.inset} disabled={full} onPress={() => (expanded ? open() : setExpanded(true))} accessibilityRole={full ? "text" : "button"}>
      <T numberOfLines={expanded ? undefined : isPicture ? 3 : 6}>{post.body}</T>
      {!expanded && post.body.length > (isPicture ? 140 : 280) ? (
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
          accessibilityLabel={`${name}${marks ? `, ${marks}` : ""}, profile`}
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
              <NameMarks userId={post.author_id} />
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

      {isPicture ? null : body}

      {hasMedia ? <Media post={post} onLike={() => !post.liked_by_me && void like(post)} /> : null}
      {workout ? <PostedWorkout card={workout} postedOn={deviceToday(new Date(post.created_at))} /> : null}
      {achievement ? (
        <PostedAchievement
          card={achievement}
          onPress={() => router.push({ pathname: "/achievement/[id]", params: { id: achievement.achievement, kind: achievement.squad ? "squad" : undefined } })}
        />
      ) : null}
      {season ? <PostedSeason card={season} onPress={full ? undefined : open} /> : null}
      {post.level ? <LevelTile card={post.level} /> : null}

      <Actions post={post} onComments={full ? undefined : open} share={post.mine ? share : undefined} />
      {/* On a picture the words are its caption, under the likes, like any photo feed. */}
      {isPicture ? body : null}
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

/** A challenge level reached, with its medal. */
function LevelTile({ card }: { card: SocialLevelCard }) {
  const t = useTheme();
  const tier = card.tier.charAt(0).toUpperCase() + card.tier.slice(1);
  return (
    <View style={[styles.board, { backgroundColor: t.color.board }]} accessible accessibilityLabel={`${tier} in ${card.challenge}, ${card.points} points`}>
      <Medal level={card.tier} size={48} />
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

function Actions({ post, onComments, share }: { post: SocialPost; onComments?: () => void; share?: { label: string; onPress: () => void } }) {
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
      {share ? (
        <Pressable accessibilityRole="button" accessibilityLabel={share.label} accessibilityHint="Shows it as a picture to send" onPress={share.onPress} style={[styles.action, styles.share]}>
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
  actions: { flexDirection: "row", gap: space.sm, marginLeft: layout.gutter - space.xs, marginVertical: -space.xs },
  // Its sign ends where the page's margin begins.
  share: { marginLeft: "auto", marginRight: -space.xs, justifyContent: "flex-end" },
  action: { flexDirection: "row", alignItems: "center", gap: space.xs, minHeight: minTouch, minWidth: minTouch, paddingHorizontal: space.xs },
});
