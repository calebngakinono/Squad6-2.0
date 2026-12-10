import { useState } from "react";
import { Alert, Image, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { T } from "@/components/screen-text";
import { initials as initialsOf } from "@/features/goals/view";
import { reportProfilePhoto, reportSquadPhoto } from "@/features/photos/api";
import { usePhotoUrl } from "@/features/photos/avatars";
import { useTheme } from "@/theme/theme";
import { radius } from "@/theme/tokens";

type Props = {
  name: string | null;
  /** Initials to show instead of ones made from `name` (e.g. a row that says "You"). */
  letters?: string;
  /** Picture path; initials show without one, or until it loads. */
  path?: string | null;
  /** Whose picture: a person's (default) or a squad's. */
  kind?: "person" | "squad";
  size: number;
  /** Fill behind the initials: a soft teal with teal letters (accent), or raised graphite. Not the solid
   * teal of the action bar, which would make a picture look like a button. */
  tone?: "accent" | "raised";
  /** A ring around the picture (the podium's metals). */
  ringColor?: string;
  ringWidth?: number;
  /**
   * Someone else's picture: tapping it offers to report it (Apple requires a way to report what people
   * post). Off for my own and where the avatar sits inside something tappable.
   */
  reportable?: boolean;
  style?: StyleProp<ViewStyle>;
};

// A person's round picture, or their initials on a filled circle. Pictures are decorative for screen
// readers (the row around them already says who it is), except where they can be reported.
export function Avatar({ name, letters: given, path, kind = "person", size, tone = "raised", ringColor, ringWidth = 0, reportable = false, style }: Props) {
  const t = useTheme();
  const url = usePhotoUrl(kind === "squad" ? "squad-avatars" : "avatars", path);
  const what = kind === "squad" ? "squad photo" : "profile photo";
  const report = kind === "squad" ? reportSquadPhoto : reportProfilePhoto;
  const [failed, setFailed] = useState<string | null>(null);
  const showPhoto = !!url && failed !== url;
  const letters = given ?? initialsOf(name);
  const fontScale = size >= 64 ? "title" : size >= 40 ? "label" : "caption";

  const body = (
    <View
      style={[
        styles.circle,
        { width: size, height: size, backgroundColor: tone === "accent" ? t.color.accentSoft : t.color.surfaceRaised },
        ringColor ? { borderWidth: ringWidth || 2, borderColor: ringColor } : null,
        style,
      ]}
    >
      {showPhoto ? (
        <Image source={{ uri: url }} style={StyleSheet.absoluteFill} onError={() => setFailed(url)} accessibilityIgnoresInvertColors />
      ) : (
        <T variant={fontScale} tone={tone === "accent" ? "accent" : "text"} maxFontSizeMultiplier={1.3}>
          {letters}
        </T>
      )}
    </View>
  );

  if (!reportable || !path || !showPhoto) return body;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name ?? "Their"} ${what}`}
      accessibilityHint="Options for this photo, including report"
      onPress={() =>
        Alert.alert(`${name ?? "Their"} ${what}`, undefined, [
          {
            text: "Report photo",
            style: "destructive",
            onPress: () =>
              Alert.alert("Report this photo?", "Squad Six reviews reported photos and removes anything that breaks the rules. They aren't told who reported it.", [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Report",
                  style: "destructive",
                  onPress: () =>
                    report(path).then(
                      () => Alert.alert("Thanks for reporting", "We'll take a look."),
                      () => Alert.alert("Couldn't report it", "Try again in a minute."),
                    ),
                },
              ]),
          },
          { text: "Cancel", style: "cancel" },
        ])
      }
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circle: { borderRadius: radius.pill, alignItems: "center", justifyContent: "center", overflow: "hidden" },
});
