import type { ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { ATHLETE_BOX } from "./paths";
import { layout, space } from "@/theme/tokens";
import { Athlete } from "./athlete";

type Props = Omit<Parameters<typeof Athlete>[0], "height"> & {
  /** What the athlete stands next to: a short list of choices or sessions. */
  children: ReactNode;
  /** Lines the feet up with the end of a longer list, so the athlete stands on the same spot from one question to the next. */
  grounded?: boolean;
};

// A list with the athlete standing next to it, showing what the list says. With large text the words need the whole
// width, so the athlete steps out.
export function Beside({ children, grounded = false, ...athlete }: Props) {
  const { width, height, fontScale } = useWindowDimensions();
  const half = (Math.min(width, layout.maxWidth) - 2 * layout.gutter) / 2;
  const tall = Math.round(Math.min((half * ATHLETE_BOX.height) / ATHLETE_BOX.width, height * 0.46));
  return (
    <View style={styles.row}>
      <View style={styles.list}>{children}</View>
      {fontScale <= layout.largeText ? (
        <View style={[styles.athlete, grounded && styles.grounded]}>
          <Athlete height={tall} {...athlete} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", gap: space.inset },
  list: { flex: 1 },
  // The open hands reach into the gutter, which leaves the words a little more room.
  athlete: { marginRight: -space.inset },
  grounded: { alignSelf: "flex-end" },
});
