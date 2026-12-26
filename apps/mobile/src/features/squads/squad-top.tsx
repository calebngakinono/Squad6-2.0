import { seasonTypeOf } from "@squad-six/shared";
import { StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from "react-native";
import { LanternLake, type Lamp } from "@/components/lantern-lake";
import { T } from "@/components/screen-text";
import { layout, size, space } from "@/theme/tokens";
import type { MySquad } from "./api";
import { SquadAvatar } from "./squad-photo";

type Props = {
  /** Null while nothing is known yet. */
  title: string | null;
  squad: MySquad | null;
  lamps: readonly Lamp[] | null;
  /** All of them have trained today. */
  dawn: boolean;
  /** Under the name: who has trained today. */
  line: string | null;
  today: string;
  header: number;
  onWords: (event: LayoutChangeEvent) => void;
};

/** The top of the Squad tab: the squad's lanterns, its name on the near shore, and how today is going. */
export function SquadTop({ title, squad, lamps, dawn, line, today, header, onWords }: Props) {
  const { width, fontScale } = useWindowDimensions();
  const compact = (title?.length ?? 0) > 20 || width < layout.compactWidth || fontScale > layout.largeText;
  return (
    <LanternLake season={seasonTypeOf(today)} lamps={lamps} dawn={dawn} header={header} onWords={onWords}>
      <View style={styles.words}>
        <View style={styles.text}>
          {title ? (
            <T variant={compact ? "workoutCompact" : "workoutTitle"} accessibilityRole="header">
              {title}
            </T>
          ) : null}
          {line ? <T variant="headline">{line}</T> : null}
        </View>
        {squad ? (
          <View style={styles.shield}>
            <SquadAvatar squadId={squad.id} name={squad.name} size={size.avatar.profile} />
          </View>
        ) : null}
      </View>
    </LanternLake>
  );
}

const styles = StyleSheet.create({
  // Room for a name and its line from the start, so what follows doesn't move when they arrive.
  words: { flexDirection: "row", gap: space.md, minHeight: 88, paddingHorizontal: layout.gutter, paddingBottom: space.md },
  text: { flex: 1, gap: space.xs },
  // Level with the capitals beside it.
  shield: { paddingTop: space.sm },
});
