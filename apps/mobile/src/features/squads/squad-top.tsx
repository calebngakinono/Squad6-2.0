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
  /** Whose shield stands beside it. */
  squad: Pick<MySquad, "id" | "name"> | null;
  lamps: readonly Lamp[] | null;
  /** All of them have trained today. */
  dawn?: boolean;
  /** Under the name: how today is going, or who is in it. */
  line: string | null;
  /** Under that: the squad's city, for somebody who doesn't know it. */
  place?: string;
  /** Somebody is typing the name: it stays on one line, so that nothing below it moves. */
  typing?: boolean;
  today: string;
  header: number;
  onWords: (event: LayoutChangeEvent) => void;
};

/** The top of a page about one squad: its lanterns, its name on the near shore, and a line about it. */
export function SquadTop({ title, squad, lamps, dawn, line, place, typing = false, today, header, onWords }: Props) {
  const { width, fontScale } = useWindowDimensions();
  const compact = (title?.length ?? 0) > 20 || width < layout.compactWidth || fontScale > layout.largeText;
  return (
    <View style={styles.wide}>
      <LanternLake season={seasonTypeOf(today)} lamps={lamps} dawn={dawn} header={header} onWords={onWords}>
        {/* Another squad gets words of its own. While the keyboard closes, the old ones would slide into place, and a long
            name would lie under the shield until it wraps. */}
        <View key={squad?.id} style={styles.words}>
          <View style={styles.text}>
            {title ? (
              <T
                variant={compact && !typing ? "workoutCompact" : "workoutTitle"}
                accessibilityRole="header"
                {...(typing && { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.4 })}
              >
                {title}
              </T>
            ) : null}
            {line ? <T variant="headline">{line}</T> : null}
            {place ? <T tone="textSecondary">{place}</T> : null}
          </View>
          {squad ? (
            <View style={styles.shield}>
              <SquadAvatar squadId={squad.id} name={squad.name} size={size.avatar.profile} />
            </View>
          ) : null}
        </View>
      </LanternLake>
    </View>
  );
}

const styles = StyleSheet.create({
  // From edge to edge of the page.
  wide: { marginHorizontal: -layout.gutter },
  // Room for a name and its line from the start, so what follows doesn't move when they arrive.
  words: { flexDirection: "row", gap: space.md, minHeight: 88, paddingHorizontal: layout.gutter, paddingBottom: space.md },
  text: { flex: 1, gap: space.xs },
  // Level with the capitals beside it.
  shield: { paddingTop: space.sm },
});
