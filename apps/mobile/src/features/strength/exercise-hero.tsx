import { useEventListener } from "expo";
import { useVideoPlayer, VideoView, type VideoPlayer } from "expo-video";
import { useEffect, useEffectEvent, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { getSupabaseConfig } from "@/lib/env";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { minTouch, motion, radius, size, space, state } from "@/theme/tokens";
import { MuscleCloseUp } from "./athlete/athlete";
import { CLOSE_UP } from "./athlete/worked";
import type { Exercise } from "./library";
import { videoFor, videoSources } from "./videos";

/** How long a clip may take to start (a stalled connection) before the next source, or giving up. */
const PATIENCE = 12_000;
/** The controls are drawn compact and take touches at full size. */
const SLOP = (minTouch - size.controlCompact) / 2;

// The top of an exercise, edge to edge: the athlete close up on the muscles it trains, and over that the demonstration
// once its first picture is there. So there is always something to see: before the clip has loaded, when it can't, and
// for exercises without one. The clip is silent and loops (it never stops the person's music). Another source for clips
// (a licensed library) only changes videos.ts.
export function ExerciseHero({ exercise }: { exercise: Pick<Exercise, "id" | "name" | "muscles"> }) {
  const t = useTheme();
  const video = videoFor(exercise.id);
  const sources = video ? videoSources(video, getSupabaseConfig().url) : [];
  // Each source gets a player of its own: our small copy first, then the original. Past the last one, it gave up.
  const [attempt, setAttempt] = useState(0);
  const source = sources[attempt];
  return (
    <View style={styles.frame}>
      <MuscleCloseUp muscles={exercise.muscles} />
      {source ? <Clip key={attempt} url={source.url} name={exercise.name} onFail={() => setAttempt(attempt + 1)} /> : null}
      {video && !source ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="The video didn't load. Try again"
          hitSlop={SLOP}
          onPress={() => setAttempt(0)}
          style={({ pressed }) => [styles.control, styles.corner, { backgroundColor: t.color.board }, pressed && styles.pressed]}
        >
          <T variant="label" tone="onBoardMuted">
            Video didn&apos;t load. <T variant="label" tone="onBoard">Try again</T>
          </T>
        </Pressable>
      ) : null}
    </View>
  );
}

function Clip({ url, name, onFail }: { url: string; name: string; onFail: () => void }) {
  const t = useTheme();
  // Under Reduce Motion it waits for a tap, on its first picture.
  const still = useReducedMotion();
  const [paused, setPaused] = useState(still);
  const [slow, setSlow] = useState(false);
  const [ready, setReady] = useState(false);
  const player = useVideoPlayer({ uri: url, useCaching: true }, (p) => {
    p.loop = true;
    p.muted = true;
    p.audioMixingMode = "mixWithOthers";
    if (!still) p.play();
  });
  useEventListener(player, "statusChange", ({ status }) => {
    if (status === "error") onFail();
  });
  const stalled = useEffectEvent(onFail);
  useEffect(() => {
    if (ready) return;
    const wait = setTimeout(stalled, PATIENCE);
    return () => clearTimeout(wait);
  }, [ready]);

  const shown = useSharedValue(0);
  const fade = useAnimatedStyle(() => ({ opacity: shown.get() }));
  const start = () => {
    setReady(true);
    shown.set(withTiming(1, { duration: motion.duration.slow }));
  };
  const toggle = () => {
    if (paused) player.play();
    else player.pause();
    setPaused(!paused);
  };
  const setSpeed = () => {
    haptic.select();
    setRate(player, slow ? 1 : 0.5);
    setSlow(!slow);
    if (paused) toggle();
  };

  return (
    <>
      <Animated.View style={[StyleSheet.absoluteFill, fade]}>
        <VideoView
          player={player}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          nativeControls={false}
          allowsPictureInPicture={false}
          allowsVideoFrameAnalysis={false}
          onFirstFrameRender={start}
        />
      </Animated.View>
      {ready ? (
        <Animated.View entering={FadeIn.duration(motion.duration.slow)} style={StyleSheet.absoluteFill}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${name}, demonstration video`}
            accessibilityHint={paused ? "Plays it" : "Pauses it"}
            onPress={toggle}
            style={[StyleSheet.absoluteFill, styles.center]}
          >
            {paused ? (
              <View style={[styles.play, { backgroundColor: t.color.board }]}>
                <Icon name="play.fill" size={size.icon.action} color={t.color.onBoard} />
              </View>
            ) : null}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: slow }}
            hitSlop={SLOP}
            onPress={setSpeed}
            style={({ pressed }) => [styles.control, styles.corner, { backgroundColor: slow ? t.color.accent : t.color.board }, pressed && styles.pressed]}
          >
            <T variant="label" tone={slow ? "onAccent" : "onBoard"}>
              Slow motion
            </T>
          </Pressable>
        </Animated.View>
      ) : (
        <View style={[styles.corner, styles.loading]} accessible accessibilityLabel="Loading the video">
          <ActivityIndicator color={t.color.textMuted} />
        </View>
      )}
    </>
  );
}

/** The player is a native object, not React state: its speed is set on it. */
function setRate(player: VideoPlayer, rate: number) {
  player.playbackRate = rate;
}

const styles = StyleSheet.create({
  frame: { aspectRatio: CLOSE_UP, overflow: "hidden" },
  center: { alignItems: "center", justifyContent: "center" },
  play: { width: 64, height: 64, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  corner: { position: "absolute", right: space.inset, bottom: space.inset },
  control: { justifyContent: "center", minHeight: size.controlCompact, paddingHorizontal: space.md, borderRadius: radius.pill },
  loading: { minHeight: size.controlCompact, justifyContent: "center", paddingHorizontal: space.md },
  pressed: { opacity: state.pressedOpacity },
});
