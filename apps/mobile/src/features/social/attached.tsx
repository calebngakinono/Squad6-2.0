import { countLabel } from "@squad-six/shared";
import { useVideoPlayer, VideoView } from "expo-video";
import { useRef, useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { Icon } from "@/components/icon";
import { deviceToday } from "@/lib/today";
import { useTheme } from "@/theme/theme";
import { layout, minTouch, radius, size, space, state } from "@/theme/tokens";
import type { Enclosed } from "./compose";
import { shapeOf } from "./look";
import { PostedAchievement } from "./posted-achievement";
import { PostedSeason } from "./posted-season";
import { PostedWorkout } from "./posted-workout";
import { VideoMark } from "./video-mark";

const NAMES: Record<Enclosed["kind"], string> = { photo: "photo", video: "video", workout: "workout", achievement: "achievement", season: "season" };

/** From edge to edge, just as the post will show it. */
export function Attached({ what, onRemove }: { what: Enclosed; /** Without it, it has to stay. */ onRemove?: () => void }) {
  return (
    <View style={styles.bleed}>
      <Shown what={what} />
      {onRemove ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Remove the ${NAMES[what.kind]}`} onPress={onRemove} hitSlop={(minTouch - REMOVE) / 2} style={({ pressed }) => [styles.remove, pressed && styles.pressed]}>
          <Icon name="xmark" size={size.icon.detail} color="#FFFFFF" />
        </Pressable>
      ) : null}
    </View>
  );
}

function Shown({ what }: { what: Enclosed }) {
  const { color } = useTheme();
  switch (what.kind) {
    case "photo":
      return <Image source={{ uri: what.uri }} resizeMode="cover" accessibilityLabel="Your photo" accessibilityIgnoresInvertColors style={{ aspectRatio: shapeOf(what.width, what.height), backgroundColor: color.surfaceSunken }} />;
    case "video":
      return <LocalVideo key={what.uri} uri={what.uri} seconds={what.seconds} shape={shapeOf(what.width, what.height)} />;
    case "workout":
      // As the server will write it: with whole minutes, and without a distance.
      return <PostedWorkout card={{ ...what.card, active_minutes: Math.round(what.card.active_minutes), distance_m: undefined }} postedOn={deviceToday()} />;
    case "achievement":
      return <PostedAchievement card={what.card} />;
    case "season":
      return <PostedSeason card={what.card} />;
  }
}

/** The video from the phone, on its first picture like in the feed, and like there it plays full screen. */
function LocalVideo({ uri, seconds, shape }: { uri: string; seconds: number; shape: number }) {
  const { color } = useTheme();
  const view = useRef<VideoView>(null);
  const [playing, setPlaying] = useState(false);
  const player = useVideoPlayer(uri);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Your video, ${countLabel(Math.round(seconds), "second", "seconds")}. Plays full screen`}
      onPress={() => {
        setPlaying(true);
        void view.current?.enterFullscreen();
        player.play();
      }}
    >
      <View pointerEvents="none">
        <VideoView
          ref={view}
          player={player}
          nativeControls={false}
          contentFit={playing ? "contain" : "cover"}
          onFullscreenExit={() => {
            // Back to its first picture, which also starts it again.
            player.replay();
            player.pause();
            setPlaying(false);
          }}
          style={{ aspectRatio: shape, backgroundColor: color.surfaceSunken }}
        />
      </View>
      <VideoMark seconds={seconds} />
    </Pressable>
  );
}

const REMOVE = 28;
const styles = StyleSheet.create({
  bleed: { marginHorizontal: -layout.gutter },
  // Over any picture, so it brings its own ground.
  remove: { position: "absolute", top: space.inset, right: space.inset, width: REMOVE, height: REMOVE, borderRadius: radius.pill, backgroundColor: "rgba(0,0,0,0.55)", alignItems: "center", justifyContent: "center" },
  pressed: { opacity: state.pressedOpacity },
});
