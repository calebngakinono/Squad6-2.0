import { useState, type ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { Easing, FadeInLeft, FadeInRight } from "react-native-reanimated";
import { Screen } from "@/components/screen";
import { Field } from "@/theme/theme";
import { layout, motion, space } from "@/theme/tokens";
import { Landscape } from "./landscape";

type Props = {
  /** Which step this is: a new one starts at the top and comes in from the side you are moving towards. Null while the steps are loading. */
  page: string | null;
  /** Steps that share a scene change in place: what they have in common stays on screen (the athlete in the training setup). */
  scene?: string;
  /** How far along the landscape it stands: 0 in the foothills, 1 at the sun. */
  walked: number;
  from?: "forward" | "back";
  /** Keeps the words under the header instead of at the foot of the screen. */
  high?: boolean;
  /** Keeps the picture in sight above words that would fill the screen: a share of its height. The rest scrolls. */
  sky?: number;
  top: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
};

/** The way a step comes in. Calm, eased movement only (Caleb, 2026-12-14). Reanimated follows the system's Reduce Motion setting. */
export const arriving = (from: "forward" | "back") =>
  (from === "back" ? FadeInLeft : FadeInRight).delay(motion.duration.instant).duration(motion.duration.slow).easing(Easing.out(Easing.cubic));

// The frame every step of a guided setup shares (account onboarding, the training program), on the navy field in light
// appearance too. The words stand at the foot of the screen, within reach of a thumb, and the landscape has the height
// they leave.
export function Stage({ page, scene, walked, from = "forward", high = false, sky = 0, top, footer, children }: Props) {
  const { height } = useWindowDimensions();
  const [horizon, setHorizon] = useState<number | null>(null);
  return (
    <Field>
      <Screen page={page ?? undefined} footer={footer} contentStyle={styles.content}>
        <Landscape at={walked} horizon={horizon} />
        {top}
        <View style={[{ minHeight: Math.max(space.lg, height * sky) }, !high && styles.grow]} />
        {/* The words wait a moment, so the ground is there before them. */}
        <Animated.View
          key={scene ?? page ?? "loading"}
          entering={arriving(from)}
          onLayout={page === null ? undefined : (e) => setHorizon(e.nativeEvent.layout.y)}
          style={styles.words}
        >
          {children}
        </Animated.View>
      </Screen>
    </Field>
  );
}

const styles = StyleSheet.create({
  content: { gap: 0 },
  grow: { flexGrow: 1 },
  words: { gap: layout.sectionGap },
});
