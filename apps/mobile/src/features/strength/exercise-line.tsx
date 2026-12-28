import { joinParts, spoken } from "@squad-six/shared";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { Icon, type IconName } from "@/components/icon";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { layout, radius, size, space, state } from "@/theme/tokens";
import { MusclePicture } from "./athlete/athlete";
import { MUSCLE_LABEL, type Exercise } from "./library";
import { videoFor } from "./videos";

/** The square picture in front of an exercise. */
export const PICTURE = 56;

/** What an exercise trains, with a play mark when there is a video of it. The plain athlete for one people made themselves. */
export function ExercisePicture({ exercise }: { exercise: Exercise | undefined }) {
  const t = useTheme();
  return (
    <View>
      <MusclePicture muscles={exercise?.muscles ?? []} side={PICTURE} />
      {videoFor(exercise?.id) ? (
        <View style={[styles.play, { backgroundColor: t.color.background }]}>
          <Icon name="play.fill" size={10} color={t.color.text} />
        </View>
      ) : null}
    </View>
  );
}

type Props = {
  name: string;
  /** Undefined for one people made themselves. */
  exercise: Exercise | undefined;
  detail?: string;
  /** Writes the main muscle in front of the detail, in a list that isn't sorted by muscle. (Read aloud either way.) */
  showMuscle?: boolean;
  /** Something about it for this person, in words: "In this workout". A new best stands in gold. */
  note?: string;
  best?: boolean;
  /** A number to read down the list by, and its unit. */
  value?: readonly [figure: string, unit?: string];
  icon: Extract<IconName, "plus" | "checkmark.circle.fill" | "chevron.right" | "arrow.left.arrow.right">;
  onPress: () => void;
  hint: string;
  /** Picked already, in a list where several can be. */
  selected?: boolean;
  /** Opens the exercise from its picture, where the rest of the line does something else. */
  onPicture?: () => void;
  divider?: boolean;
};

// One exercise in a list to look through or choose from: the library, a swap, what is similar to another.
export function ExerciseLine({ name, exercise, detail, showMuscle, note, best, value, icon, onPress, hint, selected, onPicture, divider = true }: Props) {
  const t = useTheme();
  const large = useWindowDimensions().fontScale > layout.largeText;
  const muscles = exercise?.muscles.map((m) => MUSCLE_LABEL[m]) ?? [];
  const below = joinParts(showMuscle && muscles[0], detail);
  const picture = <ExercisePicture exercise={exercise} />;
  const figure = value ? (
    <View style={styles.value}>
      <T variant="metric" numeric>
        {value[0]}
      </T>
      {value[1] ? (
        <T variant="caption" tone="textMuted">
          {value[1]}
        </T>
      ) : null}
    </View>
  ) : null;
  return (
    <View style={[styles.row, divider && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: t.color.border }]}>
      {onPicture ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`How to do ${name}`} onPress={onPicture} style={({ pressed }) => [styles.picture, pressed && styles.pressed]}>
          {picture}
        </Pressable>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[name, value?.join(" "), muscles.join(", "), detail && spoken(detail), note].filter(Boolean).join(". ")}
        accessibilityHint={hint}
        accessibilityState={{ selected }}
        onPress={onPress}
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}
      >
        {onPicture ? null : <View style={styles.picture}>{picture}</View>}
        <View style={styles.words}>
          <T variant="headline">{name}</T>
          {below ? (
            <T variant="small" tone="textMuted">
              {below}
            </T>
          ) : null}
          {note ? (
            <T variant="small" tone={best ? "achievement" : "textSecondary"}>
              {note}
            </T>
          ) : null}
          {/* Beside large words it would leave them so little room that they break in the middle. */}
          {large ? figure : null}
        </View>
        {large ? null : figure}
        <View style={styles.icon}>
          <Icon name={icon} size={ICON[icon]} color={icon === "chevron.right" ? t.color.textMuted : t.color.accentText} />
        </View>
      </Pressable>
    </View>
  );
}

const ICON: Record<Props["icon"], number> = { plus: size.icon.action, "checkmark.circle.fill": size.icon.navigation + 2, "chevron.right": size.icon.detail - 2, "arrow.left.arrow.right": size.icon.action };

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  picture: { paddingVertical: space.inset, paddingRight: space.inset },
  play: { position: "absolute", right: -5, bottom: -5, width: 22, height: 22, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  main: { flex: 1, flexDirection: "row", alignItems: "center", minHeight: PICTURE + 2 * space.inset },
  words: { flex: 1, gap: space.xxs, paddingVertical: space.sm, paddingRight: space.sm },
  value: { flexDirection: "row", alignItems: "baseline", gap: space.xs },
  icon: { minWidth: size.icon.navigation + 2, alignItems: "center" },
  pressed: { opacity: state.pressedOpacity },
});
