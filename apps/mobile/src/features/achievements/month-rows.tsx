import { andList, type AchievementDefinition } from "@squad-six/shared";
import type { ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { ListRow } from "@/components/list-row";
import { PressScale } from "@/components/press-scale";
import { Print } from "@/components/print";
import { T } from "@/components/screen-text";
import { artworkFor } from "@/theme/prints";
import { layout, space, state } from "@/theme/tokens";
import { Face } from "./face";
import type { EarlierMonth, Won } from "./month";
import { useIsNew } from "./opened";
import { describe } from "./record";

/** Width of a print beside its words. */
const PRINT = 72;
const FACE = 48;

/** What the winner of an award is called here. */
export const winnerName = ({ winner, owner: { kind } }: Won, mine: boolean) => (mine && kind === "athlete" ? "You" : winner?.trim() || (kind === "squad" ? "A squad" : "An athlete"));

type Props = {
  of: Won;
  /** Mine, or my squad's: one that I haven't opened yet is still a first proof. */
  mine: boolean;
  /** Who has it, where that is more than its winner. */
  who?: string;
  line: string | null;
  /** Their picture. An award that several have in common shows none. */
  face?: boolean;
  onPress: () => void;
};

/** An award of a month: its print, and beside it who won it with what. */
export function AwardRow({ of, mine, who, line, face = true, onPress }: Props) {
  const { award, def, owner, winner } = of;
  const isNew = useIsNew();
  const large = useWindowDimensions().fontScale > layout.largeText;
  const waiting = mine && isNew(award);
  const artwork = artworkFor(def.artwork, award.period_id);
  const name = who ?? winnerName(of, mine);
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={[def.name, waiting && "New", !who && mine && owner.kind === "squad" ? `${name}, your squad` : name, line].filter(Boolean).join(". ")}
      accessibilityHint="Opens this award"
      onPress={onPress}
      style={({ pressed }) => [styles.row, large && styles.tall, pressed && { opacity: state.pressedOpacity }]}
    >
      {artwork ? <Print artwork={artwork} width={PRINT} inked={waiting ? 0 : 1} /> : null}
      <View style={styles.words}>
        <T variant="caption" tone="textMuted">
          {def.name}
          {waiting ? <T variant="caption" tone="accent">{"  New"}</T> : null}
        </T>
        <T variant="headline" tone={mine ? "accent" : "text"}>
          {name}
        </T>
        {line ? (
          <T variant="small" tone="textSecondary" numeric>
            {line}
          </T>
        ) : null}
      </View>
      {face && !large ? <Face owner={owner} name={winner} size={FACE} mine={mine} /> : null}
    </PressScale>
  );
}

/** An award that nobody has yet, and what it takes. It has no colors before it is won. */
export function GoalRow({ def, month, onPress }: { def: AchievementDefinition; month: string; onPress: () => void }) {
  const large = useWindowDimensions().fontScale > layout.largeText;
  const artwork = artworkFor(def.artwork, month);
  const line = describe(def, true);
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={`${def.name}. ${line}`}
      accessibilityHint="Opens this award"
      onPress={onPress}
      style={({ pressed }) => [styles.row, large && styles.tall, pressed && { opacity: state.pressedOpacity }]}
    >
      {artwork ? <Print artwork={artwork} width={PRINT} inked={0} /> : null}
      <View style={styles.words}>
        <T variant="headline">{def.name}</T>
        <T variant="small" tone="textSecondary">
          {line}
        </T>
      </View>
    </PressScale>
  );
}

/** A month before this one, with the faces of whoever won its two main awards. */
export function MonthRow({ month: { name, standing }, mine, divider, onPress }: { month: EarlierMonth; mine: (won: Won) => boolean; divider: boolean; onPress: () => void }) {
  const who = andList(standing.map((won) => winnerName(won, mine(won))));
  const faces: ReactNode = standing.map((won, i) => (
    <View key={won.award.id} style={i > 0 && styles.next}>
      <Face owner={won.owner} name={won.winner} size={36} mine={mine(won)} />
    </View>
  ));
  return <ListRow title={name} subtitle={who || undefined} leading={standing.length > 0 ? <View style={styles.faces}>{faces}</View> : undefined} divider={divider} accessibilityHint="Opens its awards" onPress={onPress} />;
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.md },
  // Large words stand much taller than the print beside them.
  tall: { alignItems: "flex-start" },
  words: { flex: 1, gap: space.xxs },
  faces: { flexDirection: "row" },
  next: { marginLeft: space.xs },
});
