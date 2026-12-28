import { Pressable, StyleSheet, View } from "react-native";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { borderWidth, minTouch, radius, space, state } from "@/theme/tokens";
import { canDo, familySteps, needsLine, type Exercise, type Kit } from "./library";

const RAIL = 24;
const MARK = 20;

type Props = {
  /** The one being looked at. */
  exercise: Exercise;
  kit: Kit;
  /** Whether this person has cleared a step, from their own sets. */
  cleared: (e: Exercise) => boolean;
  onOpen: (e: Exercise) => void;
};

// The steps from the easiest version of a bodyweight movement to the hardest, with the ones this person has cleared.
export function LadderView({ exercise, kit, cleared, onOpen }: Props) {
  const t = useTheme();
  const steps = familySteps(exercise.progression!.family);
  return (
    <View>
      {steps.map((step, k) => {
        const here = step.id === exercise.id;
        const done = cleared(step);
        const needs = canDo(step, kit) ? null : `Needs ${needsLine(step).toLowerCase()}`;
        return (
          <Pressable
            key={step.id}
            accessibilityRole={here ? "text" : "button"}
            accessibilityLabel={[`Step ${k + 1} of ${steps.length}`, step.name, here && "this one", done && "cleared", needs].filter(Boolean).join(", ")}
            disabled={here}
            onPress={() => onOpen(step)}
            style={({ pressed }) => [styles.step, pressed && styles.pressed]}
          >
            <View style={styles.rail}>
              <View style={[styles.line, { backgroundColor: k > 0 ? t.color.track : "transparent" }]} />
              <View style={[styles.mark, done ? { backgroundColor: t.color.accent, borderColor: t.color.accent } : { borderColor: here ? t.color.accentText : t.color.borderStrong }]}>
                {done ? <Icon name="checkmark" size={11} color={t.color.onAccent} /> : here ? <View style={[styles.here, { backgroundColor: t.color.accentText }]} /> : null}
              </View>
              <View style={[styles.line, { backgroundColor: k < steps.length - 1 ? t.color.track : "transparent" }]} />
            </View>
            <View style={styles.words}>
              <T variant={here ? "headline" : "body"}>{step.name}</T>
              {needs ? (
                <T variant="small" tone="textMuted">
                  {needs}
                </T>
              ) : null}
            </View>
            {here ? null : <Icon name="chevron.right" size={14} color={t.color.textMuted} />}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: "row", alignItems: "center", gap: space.inset, minHeight: minTouch },
  rail: { width: RAIL, alignSelf: "stretch", alignItems: "center" },
  line: { flex: 1, width: borderWidth.thick },
  mark: { width: MARK, height: MARK, borderRadius: radius.pill, borderWidth: borderWidth.thick, alignItems: "center", justifyContent: "center" },
  here: { width: MARK / 2, height: MARK / 2, borderRadius: radius.pill },
  words: { flex: 1, paddingVertical: space.sm },
  pressed: { opacity: state.pressedOpacity },
});
