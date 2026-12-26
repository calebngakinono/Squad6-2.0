import { seasonTypeOf } from "@squad-six/shared";
import type { ComponentProps } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { LanternLake, type Lamp } from "@/components/lantern-lake";
import { TopWords } from "@/components/top-words";
import { layout, size } from "@/theme/tokens";
import type { MySquad } from "./api";
import { SquadAvatar } from "./squad-photo";

/** Its name, how today is going or who is in it, and its city for somebody who doesn't know it. */
type Props = Omit<ComponentProps<typeof TopWords>, "children"> & {
  /** Whose shield stands beside the name. */
  squad: Pick<MySquad, "id" | "name"> | null;
  lamps: readonly Lamp[] | null;
  /** All of them have trained today. */
  dawn?: boolean;
  today: string;
  header: number;
  onWords: (event: LayoutChangeEvent) => void;
};

/** The top of a page about one squad: its lanterns, its name on the near shore, and a line about it. */
export function SquadTop({ squad, lamps, dawn, today, header, onWords, ...words }: Props) {
  return (
    <View style={styles.wide}>
      <LanternLake season={seasonTypeOf(today)} lamps={lamps} dawn={dawn} header={header} onWords={onWords}>
        {/* Another squad gets words of its own. While the keyboard closes, the old ones would slide into place, and a long
            name would lie under the shield until it wraps. */}
        <TopWords key={squad?.id} {...words}>
          {squad ? <SquadAvatar squadId={squad.id} size={size.avatar.profile} /> : null}
        </TopWords>
      </LanternLake>
    </View>
  );
}

const styles = StyleSheet.create({
  // From edge to edge of the page.
  wide: { marginHorizontal: -layout.gutter },
});
