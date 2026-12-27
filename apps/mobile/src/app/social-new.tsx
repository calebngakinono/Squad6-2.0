import { SOCIAL_POST_MAX } from "@squad-six/shared";
import { router, Stack } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEffect, useState } from "react";
import { Alert, Image, Pressable, StyleSheet, TextInput, View } from "react-native";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { Segmented } from "@/components/segmented";
import { haptic } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { deviceToday } from "@/lib/today";
import { loadSquadHome } from "@/features/squads/api";
import { PostedAchievement } from "@/features/social/posted-achievement";
import { PostedSeason } from "@/features/social/posted-season";
import { PostedWorkout } from "@/features/social/posted-workout";
import { publish, shareAchievement, shareSeason, shareWorkout, socialErrorMessage, type Visibility } from "@/features/social/api";
import { toPost } from "@/features/social/compose";
import { refreshFeeds } from "@/features/social/use-feed";
import { pickMedia, type MediaChoice } from "@/features/social/video";
import { useTheme } from "@/theme/theme";
import { layout, minTouch, radius, space } from "@/theme/tokens";

// Writing a post. Opened from Social (words, a photo or a short video), or with a finished workout, an achievement or a season
// (features/social/compose.ts), whose card the server builds from the record. Nothing is shared until the person taps Post.
export default function NewPostScreen() {
  const { session } = useSession();
  const userId = session!.user.id;
  const t = useTheme();
  const [body, setBody] = useState("");
  const [media, setMedia] = useState<MediaChoice | null>(null);
  const [visibility, setVisibility] = useState<Visibility>("everyone");
  const [inSquad, setInSquad] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sharing] = useState(toPost);

  useEffect(() => {
    loadSquadHome(userId).then((h) => setInSquad(h.kind === "in-squad"), () => setInSquad(false));
  }, [userId]);

  const canPost = !busy && (sharing !== null || media !== null || body.trim().length > 0);

  async function attach(source: "library" | "camera") {
    setError(null);
    try {
      const picked = await pickMedia(source);
      if (picked) setMedia(picked);
    } catch (e) {
      setError(socialErrorMessage(e) ?? "That photo or video couldn't be used. Try another one.");
    }
  }

  async function post() {
    if (!canPost) return;
    setBusy(media?.kind === "video" ? "Uploading video…" : media ? "Uploading photo…" : "Posting…");
    setError(null);
    try {
      const id =
        sharing?.kind === "workout"
          ? await shareWorkout(sharing.id, body, visibility)
          : sharing?.kind === "achievement"
            ? await shareAchievement(sharing.card.achievement, body, visibility)
            : sharing
              ? await shareSeason(sharing.card, body, visibility)
              : await publish(userId, { body, visibility, media });
      haptic.success();
      refreshFeeds();
      // The feed shows what was written there. Something posted from its own page opens as the post it became.
      if (sharing) router.replace({ pathname: "/social-post/[id]", params: { id } });
      else router.back();
    } catch (e) {
      setError(socialErrorMessage(e) ?? "Couldn't post that. Check your connection and try again.");
      setBusy(null);
    }
  }

  return (
    <Screen header footer={<Button label={busy ?? "Post"} busy={!!busy} disabled={!canPost} onPress={() => void post()} />}>
      <Stack.Screen options={{ title: sharing ? `Share this ${sharing.kind}` : "New post" }} />

      {sharing?.kind === "workout" ? (
        <View style={styles.posted}>
          {/* As the post will show it: with whole minutes, and without a distance. */}
          <PostedWorkout card={{ ...sharing.card, active_minutes: Math.round(sharing.card.active_minutes), distance_m: undefined }} postedOn={deviceToday()} />
        </View>
      ) : null}

      <TextInput
        value={body}
        onChangeText={setBody}
        placeholder={sharing ? "Add a caption (optional)" : "What did you train today? How did it feel?"}
        placeholderTextColor={t.color.textMuted}
        selectionColor={t.color.accent}
        multiline
        autoFocus={!sharing}
        maxLength={SOCIAL_POST_MAX}
        accessibilityLabel="Post text"
        style={[t.text("body"), styles.input, { color: t.color.text }]}
      />
      {body.length > SOCIAL_POST_MAX - 200 && (
        <T variant="caption" tone="textMuted" align="right">{`${SOCIAL_POST_MAX - body.length} left`}</T>
      )}

      {!sharing && (media ? <Attached media={media} onRemove={() => setMedia(null)} /> : (
        <View style={styles.attachRow}>
          <AttachButton icon="photo.on.rectangle" label="Photo or video" onPress={() => void attach("library")} />
          <AttachButton icon="camera" label="Camera" onPress={() => void attach("camera")} />
        </View>
      ))}

      {inSquad && (
        <Segmented<Visibility>
          label="Who can see it"
          options={[
            { value: "everyone", label: "Everyone" },
            { value: "squad", label: "My squad" },
          ]}
          value={visibility}
          onChange={setVisibility}
        />
      )}
      <T variant="caption" tone="textMuted">
        {visibility === "squad"
          ? "Only your squad sees this."
          : sharing
            ? "Everyone can see this."
            : "Everyone can see this. Location is removed from photos and videos."}
        {sharing?.kind === "workout" ? " Your route, heart rate and location are never part of it." : ""}
      </T>
      {error && <Notice message={error} tone="warning" />}
      {sharing && sharing.kind !== "workout" ? (
        <View style={styles.posted}>{sharing.kind === "season" ? <PostedSeason card={sharing.card} /> : <PostedAchievement card={sharing.card} />}</View>
      ) : null}
    </Screen>
  );
}

function AttachButton({ icon, label, onPress }: { icon: "photo.on.rectangle" | "camera"; label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.attach, { backgroundColor: pressed ? t.color.surfacePressed : t.color.surface, borderColor: t.color.border }]}
    >
      <Icon name={icon} size={20} color={t.color.text} />
      <T variant="label">{label}</T>
    </Pressable>
  );
}

function Attached({ media, onRemove }: { media: MediaChoice; onRemove: () => void }) {
  const t = useTheme();
  return (
    <View style={[styles.preview, { backgroundColor: t.color.surfaceSunken }]}>
      {media.kind === "photo" ? (
        <Image source={{ uri: media.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityLabel="Attached photo" />
      ) : (
        <LocalVideo uri={media.uri} />
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={media.kind === "photo" ? "Remove photo" : "Remove video"}
        onPress={() =>
          Alert.alert(media.kind === "photo" ? "Remove this photo?" : "Remove this video?", undefined, [
            { text: "Keep", style: "cancel" },
            { text: "Remove", style: "destructive", onPress: onRemove },
          ])
        }
        hitSlop={space.sm}
        style={styles.remove}
      >
        <Icon name="xmark" size={14} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}

/** The picked video, silent and paused on its first frame, playable with the controls. */
function LocalVideo({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => {
    p.muted = true;
    p.loop = true;
  });
  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls />;
}

const styles = StyleSheet.create({
  posted: { marginHorizontal: -layout.gutter },
  input: { minHeight: 120, textAlignVertical: "top", paddingVertical: space.sm },
  attachRow: { flexDirection: "row", gap: space.sm },
  attach: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: space.sm, minHeight: minTouch + 8, borderRadius: radius.tile, borderWidth: StyleSheet.hairlineWidth, borderCurve: "continuous" },
  preview: { aspectRatio: 4 / 5, borderRadius: radius.tile, borderCurve: "continuous", overflow: "hidden" },
  remove: { position: "absolute", top: space.sm, right: space.sm, width: 32, height: 32, borderRadius: 16, backgroundColor: "rgba(0,0,0,0.55)", alignItems: "center", justifyContent: "center" },
});
