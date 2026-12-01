import { useEvent, useEventListener } from "expo";
import { useState } from "react";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { ActivityIndicator, Linking, StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { EmptyState } from "@/components/empty-state";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { openHowTo } from "@/features/strength/actions";
import { exerciseById } from "@/features/strength/library";
import { VIDEO_LICENSE, videoFor, videoSources, wgerPage } from "@/features/strength/videos";
import { getSupabaseConfig } from "@/lib/env";
import { useTheme } from "@/theme/theme";
import { radius, space } from "@/theme/tokens";

// A short clip of the exercise, opened from its card mid-workout. It loops silently and never stops the
// person's music. Credit (author, source, license) sits under it, as the license requires.
export default function ExerciseVideoScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const exercise = exerciseById(id);
  const video = videoFor(id);
  const t = useTheme();
  const sources = video ? videoSources(video, getSupabaseConfig().url) : [];
  // Our small copy first; if it isn't there (or fails), the original on wger.de.
  const [attempt, setAttempt] = useState(0);
  const player = useVideoPlayer(sources[0]?.url ?? null, (p) => {
    p.loop = true;
    p.muted = true;
    p.audioMixingMode = "mixWithOthers";
    p.play();
  });
  const { status } = useEvent(player, "statusChange", { status: player.status });
  useEventListener(player, "statusChange", ({ status: s }) => {
    if (s !== "error" || attempt >= sources.length - 1) return;
    const next = attempt + 1;
    setAttempt(next);
    player.replace(sources[next].url);
    player.play();
  });
  const failed = status === "error" && attempt >= sources.length - 1;

  if (!exercise || !video) {
    return (
      <Screen header>
        <Stack.Screen options={{ headerShown: true, title: "How to" }} />
        <EmptyState title="No video for this exercise" message="Search for one instead." action={{ label: "Back", onPress: () => router.back() }} />
      </Screen>
    );
  }

  return (
    <Screen header>
      <Stack.Screen options={{ headerShown: true, title: exercise.name, presentation: "modal" }} />
      <View style={[styles.frame, { backgroundColor: t.color.surfaceSunken }]}>
        <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="contain" nativeControls allowsPictureInPicture={false} />
        {(status === "loading" || (status === "error" && !failed)) && (
          <View style={styles.center} pointerEvents="none">
            <ActivityIndicator color={t.color.textMuted} />
          </View>
        )}
      </View>
      {failed ? (
        <Card>
          <T tone="textMuted">The video couldn&apos;t load. Check your connection, or search for one instead.</T>
          <Button label="Search for a video" variant="secondary" onPress={() => openHowTo(exercise.name)} />
        </Card>
      ) : (
        <T variant="small" tone="textMuted">{`Streams about ${Math.max(1, Math.round(sources[attempt].mb))} MB. Loops without sound, so your music keeps playing.`}</T>
      )}
      {exercise.tip ? <T>{exercise.tip}</T> : null}
      <T variant="caption" tone="textMuted">
        {`Video: “${video.wgerName}” by ${video.author}, from wger.de, licensed ${VIDEO_LICENSE.name}. ${video.hostedMb != null && attempt === 0 ? "Re-encoded smaller for phones; nothing else changed." : "Shown unchanged."}`}
      </T>
      <View style={styles.links}>
        <Button label="Video source" variant="ghost" onPress={() => void Linking.openURL(wgerPage(video))} />
        <Button label="License" variant="ghost" onPress={() => void Linking.openURL(VIDEO_LICENSE.url)} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  frame: { aspectRatio: 16 / 9, borderRadius: radius.card, borderCurve: "continuous", overflow: "hidden" },
  center: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center" },
  links: { flexDirection: "row", gap: space.sm },
});
