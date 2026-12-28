import { StyleSheet, View } from "react-native";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { radius, space } from "@/theme/tokens";
import { lengthOf } from "./look";

/** What tells a video's first picture from a photo: that it plays, and for how long. It lies over that picture. */
export function VideoMark({ seconds }: { seconds: number }) {
  return (
    <View pointerEvents="none" style={styles.over}>
      <View style={styles.play}>
        <Icon name="play.fill" size={22} color="#FFFFFF" />
      </View>
      <View style={styles.length}>
        <T variant="caption" style={styles.white} numeric>
          {lengthOf(seconds)}
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  over: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  play: { width: 56, height: 56, borderRadius: 28, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center", paddingLeft: 3 },
  length: { position: "absolute", right: space.sm, bottom: space.sm, paddingHorizontal: space.sm, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: "rgba(0,0,0,0.55)" },
  white: { color: "#FFFFFF" },
});
