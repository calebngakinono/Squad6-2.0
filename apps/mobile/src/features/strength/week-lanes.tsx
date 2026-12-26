import { Pressable, StyleSheet, View } from "react-native";
import Animated, { Easing, FadeIn, LinearTransition } from "react-native-reanimated";
import { T } from "@/components/screen-text";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { motion, size, space } from "@/theme/tokens";
import { estimateMinutes, sessionLine } from "./plan";
import type { ProgramSession } from "./program";

type Props = {
  /** The sessions in the order they come up (`comingSessions`): each with its place in the program and the day it falls on. */
  sessions: readonly { index: number; day: string | null; session: ProgramSession }[];
  /** Which one is open. */
  open: number;
  onOpen: (index: number) => void;
};

// The coming sessions, one under the other: every one in sight, the open one with what it holds.
export function WeekLanes({ sessions, open, onOpen }: Props) {
  const t = useTheme();
  return (
    <View>
      {sessions.map(({ index, day, session }, i) => {
        const expanded = i === open;
        const when = day ?? `Session ${index + 1}`;
        const holds = sessionLine(session.plan.items);
        const lasts = `About ${estimateMinutes(session.plan)} min`;
        return (
          <Animated.View
            key={i}
            layout={LinearTransition.duration(motion.duration.base).easing(Easing.out(Easing.cubic))}
            style={i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.color.border }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              accessibilityLabel={[when, session.label, ...(expanded ? [holds, lasts] : [])].join(", ")}
              onPress={() => {
                haptic.select();
                onOpen(i);
              }}
              style={({ pressed }) => [styles.lane, pressed && !expanded && { backgroundColor: t.color.surfacePressed }]}
            >
              <T variant="label" tone={expanded ? "accent" : "textMuted"}>
                {when}
              </T>
              <T variant="headline" tone={expanded ? "text" : "textSecondary"}>
                {session.label}
              </T>
              {expanded ? (
                <Animated.View entering={FadeIn.duration(motion.duration.slow)}>
                  <T variant="small" tone="textMuted">
                    {holds}
                  </T>
                  <T variant="small" tone="textMuted">
                    {lasts}
                  </T>
                </Animated.View>
              ) : null}
            </Pressable>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  lane: { justifyContent: "center", gap: space.xxs, minHeight: size.row + space.xs, paddingVertical: space.sm + space.xxs },
});
