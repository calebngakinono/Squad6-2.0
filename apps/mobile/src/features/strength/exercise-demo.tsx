import { useEvent, useEventListener } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { getSupabaseConfig } from "@/lib/env";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, space } from "@/theme/tokens";
import { MUSCLE_LABEL, type Exercise } from "./library";
import { videoFor, videoSources } from "./videos";

// The demonstration at the top of an exercise: a silent clip that loops (it never stops the person's
// music), streamed from our small copy first and the original second. Tap to pause. When there is no
// clip, or it can't load, a calm panel takes its place, ruled top and bottom like a lane (the figure and
// the muscles it works) so the screen never shows a broken player. Swapping the clip source later (a licensed library) only changes
// videos.ts; this component stays.
export function ExerciseDemo({ exercise, onSearch }: { exercise: Pick<Exercise, "id" | "name" | "muscles"> | null; onSearch: () => void }) {
  const video = videoFor(exercise?.id);
  return video ? <Clip key={video.id} sources={videoSources(video, getSupabaseConfig().url)} name={exercise!.name} onSearch={onSearch} muscles={exercise!.muscles} /> : <Fallback muscles={exercise?.muscles ?? []} onSearch={onSearch} />;
}

function Clip({ sources, name, muscles, onSearch }: { sources: { url: string; mb: number }[]; name: string; muscles: readonly Exercise["muscles"][number][]; onSearch: () => void }) {
  const t = useTheme();
  const [attempt, setAttempt] = useState(0);
  const [paused, setPaused] = useState(false);
  const player = useVideoPlayer(sources[0]?.url ?? null, (p) => {
    p.loop = true;
    p.muted = true;
    p.audioMixingMode = "mixWithOthers";
    p.play();
  });
  const { status } = useEvent(player, "statusChange", { status: player.status });
  const [gaveUp, setGaveUp] = useState(false);
  const last = attempt >= sources.length - 1;
  // An error, or still loading after 12 seconds (a stalled connection): try the next source, then give up.
  const fail = () => {
    if (last) return setGaveUp(true);
    const next = attempt + 1;
    setAttempt(next);
    player.replace(sources[next].url);
    if (!paused) player.play();
  };
  useEventListener(player, "statusChange", ({ status: s }) => {
    if (s === "error") fail();
  });
  useEffect(() => {
    if (status !== "loading" || gaveUp) return;
    const t = setTimeout(fail, 12_000);
    return () => clearTimeout(t);
  });
  if (gaveUp) return <Fallback muscles={muscles} onSearch={onSearch} failed />;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name} demonstration video`}
      accessibilityHint={paused ? "Plays the video" : "Pauses the video"}
      onPress={() => {
        if (paused) player.play();
        else player.pause();
        setPaused(!paused);
      }}
      style={[styles.frame, { backgroundColor: t.color.surfaceSunken }]}
    >
      <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} allowsPictureInPicture={false} />
      {status === "loading" || status === "error" ? (
        <View style={styles.center} pointerEvents="none">
          <ActivityIndicator color={t.color.textMuted} />
        </View>
      ) : paused ? (
        <View style={styles.center} pointerEvents="none">
          <View style={[styles.play, { backgroundColor: t.color.board }]}>
            <Icon name="play.fill" size={22} color={t.color.onBoard} />
          </View>
        </View>
      ) : null}
    </Pressable>
  );
}

function Fallback({ muscles, onSearch, failed = false }: { muscles: readonly Exercise["muscles"][number][]; onSearch: () => void; failed?: boolean }) {
  const t = useTheme();
  return (
    <View style={[styles.fallback, { borderColor: t.color.borderStrong }]}>
      <Icon name="figure.strengthtraining.traditional" size={30} color={t.color.text} />
      {muscles.length > 0 ? (
        <T variant="label" align="center">
          {muscles.map((m) => MUSCLE_LABEL[m]).join(" · ")}
        </T>
      ) : null}
      <T variant="small" tone="textMuted" align="center">
        {failed ? "The video couldn't load." : "No demo video for this one yet."}
      </T>
      <Pressable accessibilityRole="link" onPress={onSearch} style={styles.search}>
        <T variant="label" tone="link">
          Search for a video
        </T>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { aspectRatio: 16 / 9, borderRadius: radius.tile, borderCurve: "continuous", overflow: "hidden" },
  // About as tall as the clip would be, so the screen doesn't jump; grows with larger text.
  fallback: { minHeight: 200, borderTopWidth: 2, borderBottomWidth: 2, alignItems: "center", justifyContent: "center", gap: space.xs, paddingVertical: space.md },
  search: { minHeight: minTouch, justifyContent: "center", paddingHorizontal: space.sm },
  center: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center" },
  play: { width: 56, height: 56, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
});
