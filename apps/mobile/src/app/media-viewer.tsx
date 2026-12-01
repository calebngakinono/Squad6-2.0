import { router, useLocalSearchParams } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { usePhotoUrl } from "@/features/photos/avatars";
import { space } from "@/theme/tokens";

// A Social photo or video full screen on black. Videos play with sound and the system controls (they
// only load here, never in the feed). Close is at the top in reach of the thumb.
export default function MediaViewerScreen() {
  const { path, kind } = useLocalSearchParams<{ path?: string; kind?: string }>();
  const insets = useSafeAreaInsets();
  const url = usePhotoUrl("social-media", path);
  return (
    <View style={styles.fill}>
      {!url ? (
        <View style={styles.center}>
          {path ? <ActivityIndicator color="#FFFFFF" /> : <T style={styles.white}>Nothing to show.</T>}
        </View>
      ) : kind === "video" ? (
        <Player url={url} />
      ) : (
        <Image source={{ uri: url }} style={StyleSheet.absoluteFill} resizeMode="contain" accessibilityLabel="Photo" />
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close"
        onPress={() => router.back()}
        hitSlop={space.sm}
        style={[styles.close, { top: insets.top + space.sm }]}
      >
        <Icon name="xmark" size={16} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}

function Player({ url }: { url: string }) {
  const player = useVideoPlayer(url, (p) => {
    p.loop = true;
    p.play();
  });
  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="contain" nativeControls />;
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: "#000000" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  white: { color: "#FFFFFF" },
  close: { position: "absolute", left: space.md, width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.18)", alignItems: "center", justifyContent: "center" },
});
