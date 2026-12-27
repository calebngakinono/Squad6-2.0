import { countLabel, joinParts, SEP, timeAgo, type SocialPost } from "@squad-six/shared";
import { router } from "expo-router";
import { memo, useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Alert, Image, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { Avatar } from "@/components/avatar";
import { Icon } from "@/components/icon";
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
import { layout, minTouch, motion, radius, size, space, state } from "@/theme/tokens";
import { blockUser, deletePost, followUser, reportPost, socialErrorMessage, unfollowUser } from "./api";
import { like, patchFeeds } from "./use-feed";
import { NameMarks, useNameMarkLabels } from "@/components/name-marks";
import { PostedAchievement } from "./posted-achievement";
import { PostedLevel } from "./posted-level";
import { PostedSeason } from "./posted-season";
import { PostedWorkout } from "./posted-workout";

type Props = {
  post: SocialPost;
  /** In the feed the words are clipped and open the post; on the post's own page they are all there. */
  full?: boolean;
  /** Where people find each other (trending, their city): somebody they don't follow yet can be followed right here. */
  toFollow?: boolean;
  onDeleted?: () => void;
};

const MIN_RATIO = 4 / 5; // tallest a photo or video is shown (portrait)
const MAX_RATIO = 16 / 9; // widest
/** Two taps within this time (ms) are a double tap. */
const DOUBLE = 300;
/** Longer than a photo takes to open full screen. */
const OPENS = 1000;

// One post, always in the same order: who, the picture from edge to edge, what they say to it, and the likes and comments. A
// workout, a level, an achievement and a season are pictures too. Posts are kept apart by room and a thin line.
export const PostCard = memo(function PostCard({ post, full = false, toFollow = false, onDeleted }: Props) {
  const t = useTheme();
  const { workout, level, achievement, season } = post;
  const open = () => router.push({ pathname: "/social-post/[id]", params: { id: post.id } });
  const openComments = () => router.push({ pathname: "/social-post/[id]", params: { id: post.id, to: "comments" } });
  const name = nameOf(post);
  const media = (post.kind === "photo" || post.kind === "video") && !!post.media_path;
  const share = workout
    ? { label: "Share workout", onPress: () => openShare({ card: workout, name: activityLabel(workout.activity, workout.name) }) }
    : achievement
      ? { label: "Share achievement", onPress: () => openShareAchievement({ card: achievement, name, posted: true }) }
      : season
        ? { label: "Share season", onPress: () => openShareRecap({ name, posted: season }) }
        : undefined;
  return (
    <View style={[styles.post, !full && [styles.next, { borderTopColor: t.color.border }]]}>
      <Head post={post} toFollow={toFollow} onDeleted={onDeleted} />
      {post.hidden ? (
        <T variant="small" tone="warning" style={styles.inset}>
          Hidden from others while it’s reviewed, after reports from the community.
        </T>
      ) : null}
      {media ? <Media post={post} onLike={() => !post.liked_by_me && void like(post)} /> : null}
      {workout ? <PostedWorkout card={workout} postedOn={deviceToday(new Date(post.created_at))} onPress={full ? undefined : open} /> : null}
      {level ? <PostedLevel card={level} onPress={full ? undefined : open} /> : null}
      {achievement ? (
        <PostedAchievement
          card={achievement}
          onPress={() => router.push({ pathname: "/achievement/[id]", params: { id: achievement.achievement, kind: achievement.squad ? "squad" : undefined } })}
        />
      ) : null}
      {season ? <PostedSeason card={season} onPress={full ? undefined : open} /> : null}
      {post.body ? <Words body={post.body} alone={!media && !workout && !level && !achievement && !season} full={full} onOpen={open} /> : null}
      <Actions post={post} onComments={full ? undefined : openComments} share={post.mine ? share : undefined} />
    </View>
  );
});

const nameOf = (post: SocialPost) => post.author_name || "Squad Six athlete";

/** Who, when and where, and what can be done about the post. */
function Head({ post, toFollow, onDeleted }: { post: SocialPost; toFollow: boolean; onDeleted?: () => void }) {
  const t = useTheme();
  const name = nameOf(post);
  const marks = useNameMarkLabels([post.author_id])[post.author_id];
  const when = joinParts(timeAgo(post.created_at, new Date()), post.author_city);
  const squadOnly = post.visibility === "squad";
  const large = useWindowDimensions().fontScale > layout.largeText;
  const follow = toFollow && !post.mine ? <Follow post={post} below={large} /> : null;
  return (
    <>
      <View style={[styles.head, styles.inset]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={[name, marks, "profile"].filter(Boolean).join(", ")}
          accessibilityValue={{ text: [when.replace(SEP, ", "), squadOnly && "squad only"].filter(Boolean).join(", ") }}
          onPress={() => router.push({ pathname: "/athlete/[id]", params: { id: post.author_id } })}
          style={styles.author}
          hitSlop={4}
        >
          <Avatar name={name} path={post.author_avatar} size={size.avatar.small} tone={post.mine ? "accent" : "raised"} />
          <View style={styles.authorText}>
            <View style={styles.nameRow}>
              <T variant="label" tone={post.mine ? "accent" : "text"} numberOfLines={1} style={styles.shrink}>
                {name}
              </T>
              <NameMarks userId={post.author_id} />
            </View>
            <View style={styles.when}>
              <T variant="caption" tone="textMuted" numberOfLines={1} style={styles.shrink}>
                {when}
              </T>
              {squadOnly ? (
                <View style={styles.squadOnly}>
                  <Icon name="squad" size={15} color={t.color.textMuted} />
                  <T variant="caption" tone="textMuted">
                    Squad only
                  </T>
                </View>
              ) : null}
            </View>
          </View>
        </Pressable>
        {large ? null : follow}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Post options"
          hitSlop={8}
          onPress={() => void postMenu(post, onDeleted)}
          style={({ pressed }) => [styles.menu, pressed && { backgroundColor: t.color.surfacePressed }]}
        >
          <Icon name="ellipsis" size={18} color={t.color.textMuted} />
        </Pressable>
      </View>
      {large ? follow : null}
    </>
  );
}

/** Follows whoever wrote it, in one tap. It says so until the post is gone; whoever is followed already has nothing here. */
function Follow({ post, below }: { post: SocialPost; /** Under the name, which needs the whole line in large text. */ below: boolean }) {
  const [followed, setFollowed] = useState(false);
  const name = nameOf(post);
  if (post.following_author) {
    return followed ? (
      <T variant="label" tone="textMuted" style={below && styles.below}>
        Following
      </T>
    ) : null;
  }
  const follow = async () => {
    haptic.tap();
    setFollowed(true);
    patchFeeds({ author: post.author_id, post: { following_author: true } });
    try {
      await followUser(post.author_id);
      AccessibilityInfo.announceForAccessibility(`Following ${name}`);
    } catch (e) {
      patchFeeds({ author: post.author_id, post: { following_author: false } });
      Alert.alert(`Couldn’t follow ${name}`, socialErrorMessage(e));
    }
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Follow ${name}`}
      accessibilityHint="Their posts come first in your feed"
      onPress={() => void follow()}
      style={({ pressed }) => [styles.follow, below && styles.below, pressed && styles.pressed]}
    >
      <T variant="label" tone="accent">
        Follow
      </T>
    </Pressable>
  );
}

/** How many lines of long words a feed shows, under a picture and on their own. They are long when that saves a few, not for one. */
const CLIP = { picture: { lines: 3, long: 220 }, alone: { lines: 6, long: 400 } };
/** Up to here words that stand on their own are said a little louder. */
const SHORT = 100;

/** What somebody wrote. Long words wait for a tap, any others open the post. */
function Words({ body, alone, full, onOpen }: { body: string; alone: boolean; full: boolean; onOpen: () => void }) {
  const [expanded, setExpanded] = useState(full);
  const { lines, long } = alone ? CLIP.alone : CLIP.picture;
  const rows = body.split("\n").length;
  const clipped = !expanded && (body.length > long || rows > lines + 2);
  const short = alone && body.length <= SHORT && rows <= 3;
  return (
    <Pressable style={styles.inset} disabled={full} onPress={clipped ? () => setExpanded(true) : onOpen} accessibilityRole={full ? "text" : "button"} accessibilityHint={full ? undefined : clipped ? "Shows all of it" : "Opens this post"}>
      <T variant={short ? "statement" : "body"} numberOfLines={clipped ? lines : undefined}>
        {body}
      </T>
      {clipped ? (
        <T variant="label" tone="textMuted">
          More
        </T>
      ) : null}
    </Pressable>
  );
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
      const ok = await confirm("Delete this post?", "It’s removed for everyone, with its likes and comments.", "Delete");
      if (!ok) return;
      await deletePost(post.id);
      patchFeeds({ id: post.id, remove: true });
      onDeleted?.();
    } else if (choice === "unfollow") {
      await unfollowUser(post.author_id);
      patchFeeds({ author: post.author_id, post: { following_author: false } });
    } else if (choice === "report") {
      const ok = await confirm("Report this post?", "Squad Six reviews reported posts. After a few reports it’s hidden until then.", "Report");
      if (!ok) return;
      await reportPost(post.id);
      Alert.alert("Thanks for reporting", "We’ll take a look. You can also block this athlete so you don’t see them.");
    } else if (choice === "block") {
      const ok = await confirm(`Block ${name}?`, "You won’t see each other’s posts, comments or profiles. You can unblock them in Settings.", "Block");
      if (!ok) return;
      await blockUser(post.author_id);
      patchFeeds({ author: post.author_id, remove: true });
      onDeleted?.();
    }
  } catch (e) {
    Alert.alert("Couldn’t do that", socialErrorMessage(e));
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
  const openedAt = useRef(0);
  const opening = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(opening.current), []);
  const heart = useSharedValue(0);
  const heartStyle = useAnimatedStyle(() => ({ opacity: heart.value, transform: [{ scale: 0.6 + heart.value * 0.5 }] }));

  const open = () => {
    openedAt.current = Date.now();
    router.push({ pathname: "/media-viewer", params: { path: post.media_path!, kind: post.kind } });
  };
  const onPress = () => {
    const now = Date.now();
    // The second tap of somebody slower would open it twice.
    if (now - openedAt.current < OPENS) return;
    if (isVideo) return open();
    // A photo waits for a second tap, which likes it.
    clearTimeout(opening.current);
    if (now - lastTap.current >= DOUBLE) {
      lastTap.current = now;
      opening.current = setTimeout(open, DOUBLE);
      return;
    }
    lastTap.current = 0;
    haptic.tap();
    onLike();
    if (!reduced) heart.set(withSequence(withSpring(1, motion.spring.press), withTiming(0, { duration: 420 })));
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

function Actions({ post, onComments, share }: { post: SocialPost; /** Not on the post's own page, where they are right below. */ onComments?: () => void; share?: { label: string; onPress: () => void } }) {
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
          <Icon name={post.liked_by_me ? "heart.fill" : "heart"} size={24} color={post.liked_by_me ? t.color.accentText : t.color.text} />
        </Animated.View>
        {post.like_count > 0 ? (
          <T variant="label" tone={post.liked_by_me ? "accent" : "text"} numeric>
            {post.like_count.toLocaleString("en-US")}
          </T>
        ) : null}
      </Pressable>
      {onComments ? (
        <Pressable accessibilityRole="button" accessibilityLabel={countLabel(post.comment_count, "comment", "comments")} onPress={onComments} style={styles.action}>
          <Icon name="bubble.right" size={23} color={t.color.text} />
          {post.comment_count > 0 ? (
            <T variant="label" numeric>
              {post.comment_count.toLocaleString("en-US")}
            </T>
          ) : null}
        </Pressable>
      ) : null}
      {share ? (
        <Pressable accessibilityRole="button" accessibilityLabel={share.label} accessibilityHint="Shows it as a picture to send" onPress={share.onPress} style={[styles.action, styles.share]}>
          <Icon name="square.and.arrow.up" size={22} color={t.color.text} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // The likes and comments bring their own room below them.
  post: { paddingTop: space.md, paddingBottom: space.xs, gap: space.inset },
  next: { borderTopWidth: StyleSheet.hairlineWidth },
  inset: { marginHorizontal: layout.gutter },
  shrink: { flexShrink: 1 },
  pressed: { opacity: state.pressedOpacity },
  head: { flexDirection: "row", alignItems: "center", gap: space.sm },
  author: { flex: 1, flexDirection: "row", alignItems: "center", gap: space.inset, minHeight: minTouch },
  authorText: { flex: 1, gap: space.xxs },
  nameRow: { flexDirection: "row", alignItems: "center", gap: space.xs },
  when: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: space.sm },
  squadOnly: { flexDirection: "row", alignItems: "center", gap: space.xs },
  follow: { minHeight: minTouch, justifyContent: "center", paddingHorizontal: space.sm },
  below: { alignSelf: "flex-start", marginLeft: layout.gutter + size.avatar.small + space.inset, paddingHorizontal: 0 },
  menu: { width: 40, height: 40, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", marginRight: -space.sm },
  media: { overflow: "hidden", alignItems: "center", justifyContent: "center" },
  play: { width: 56, height: 56, borderRadius: 28, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center", paddingLeft: 3 },
  duration: { position: "absolute", right: space.sm, bottom: space.sm, paddingHorizontal: space.sm, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: "rgba(0,0,0,0.55)" },
  onScrim: { color: "#FFFFFF" },
  bigHeart: { position: "absolute" },
  // Their signs begin and end where the page's margins are.
  actions: { flexDirection: "row", gap: space.sm, marginHorizontal: layout.gutter - space.xs, marginTop: -space.sm },
  share: { marginLeft: "auto", justifyContent: "flex-end" },
  action: { flexDirection: "row", alignItems: "center", gap: space.xs, minHeight: minTouch, minWidth: minTouch, paddingHorizontal: space.xs },
});
