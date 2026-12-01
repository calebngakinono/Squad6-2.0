import { SOCIAL_POST_MAX } from "@squad-six/shared";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEffect, useState } from "react";
import { Alert, Image, Pressable, StyleSheet, TextInput, View } from "react-native";
import { Button } from "@/components/button";
import { Choice } from "@/components/choice";
import { Icon } from "@/components/icon";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { Segmented } from "@/components/segmented";
import { haptic } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { activityLabel } from "@/features/history/view";
import { loadSquadHome } from "@/features/squads/api";
import { publish, shareAward, shareWorkout, socialErrorMessage, type Visibility } from "@/features/social/api";
import { refreshFeeds } from "@/features/social/use-feed";
import { pickMedia, type MediaChoice } from "@/features/social/video";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, space } from "@/theme/tokens";

// Writing a post. Opened from Social (words, a photo or a short video) or from a finished workout or a
// reached challenge tier (params), whose card the server builds from the record: nothing is shared
// until the person taps Post, and distance only if they tick it.
export default function NewPostScreen() {
  const params = useLocalSearchParams<{ workout?: string; activity?: string; minutes?: string; points?: string; gps?: string; award?: string; awardLabel?: string }>();
  const { session } = useSession();
  const userId = session!.user.id;
  const t = useTheme();
  const [body, setBody] = useState("");
  const [media, setMedia] = useState<MediaChoice | null>(null);
  const [visibility, setVisibility] = useState<Visibility>("everyone");
  const [inSquad, setInSquad] = useState(false);
  const [includeDistance, setIncludeDistance] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const sharing = params.workout ? "workout" : params.award ? "award" : null;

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
      if (params.workout) await shareWorkout(params.workout, body, visibility, includeDistance);
      else if (params.award) await shareAward(params.award, body, visibility);
      else await publish(userId, { body, visibility, media });
      haptic.success();
      refreshFeeds();
      router.back();
    } catch (e) {
      setError(socialErrorMessage(e) ?? "Couldn't post that. Check your connection and try again.");
      setBusy(null);
    }
  }

  return (
    <Screen header footer={<Button label={busy ?? "Post"} busy={!!busy} disabled={!canPost} onPress={() => void post()} />}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: sharing === "workout" ? "Share your workout" : sharing === "award" ? "Share your achievement" : "New post",
          presentation: "modal",
          headerLeft: () => (
            <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={space.sm} style={styles.headerButton}>
              <T variant="label" tone="accent">
                Cancel
              </T>
            </Pressable>
          ),
        }}
      />

      {sharing === "workout" && (
        <View style={[styles.share, { backgroundColor: t.color.board }]}>
          <T variant="headline" tone="onBoard">
            {activityLabel(params.activity ?? "")}
          </T>
          <T variant="small" tone="onBoardMuted">
            {[params.minutes ? `${params.minutes} min` : null, Number(params.points) > 0 ? `${params.points} points` : null].filter(Boolean).join(" · ")}
          </T>
          <T variant="caption" tone="onBoardMuted">
            Shared as recorded: activity, minutes and points. Never your route, heart rate or location.
          </T>
        </View>
      )}
      {sharing === "award" && (
        <View style={[styles.share, { backgroundColor: t.color.board }]}>
          <T variant="headline" tone="onBoard">
            {params.awardLabel ?? "Challenge tier reached"}
          </T>
        </View>
      )}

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

      {sharing === "workout" && params.gps === "1" && (
        <Choice label="Include the distance" selected={includeDistance} onPress={() => setIncludeDistance((v) => !v)} />
      )}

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
          ? "Only your squad's current members will see this, in Social. It won't appear in squad chat."
          : "Everyone on Squad Six can see this. Photos and videos are cleaned of location details first."}
      </T>
      {error && <Notice message={error} tone="warning" />}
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
      <Icon name={icon} size={20} color={t.color.accentText} />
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
  headerButton: { minHeight: minTouch, justifyContent: "center" },
  share: { padding: space.md, gap: space.xxs, borderRadius: radius.tile, borderCurve: "continuous" },
  input: { minHeight: 120, textAlignVertical: "top", paddingVertical: space.sm },
  attachRow: { flexDirection: "row", gap: space.sm },
  attach: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: space.sm, minHeight: minTouch + 8, borderRadius: radius.tile, borderWidth: StyleSheet.hairlineWidth, borderCurve: "continuous" },
  preview: { aspectRatio: 4 / 5, borderRadius: radius.tile, borderCurve: "continuous", overflow: "hidden" },
  remove: { position: "absolute", top: space.sm, right: space.sm, width: 32, height: 32, borderRadius: 16, backgroundColor: "rgba(0,0,0,0.55)", alignItems: "center", justifyContent: "center" },
});
