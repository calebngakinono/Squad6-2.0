import type { LeaderboardRow } from "@squad-six/shared";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Icon } from "@/components/icon";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { size, space, state } from "@/theme/tokens";
import { Mark, nameOf } from "./rows";
import { formatPoints, movementOf, type Race } from "./view";

type Props = { race: Race; squads: boolean; /** "of 61 athletes in Denver" */ among: string; onOpen: (id: string) => void };

/** Where I stand and what is close: my place, my points, and me between the one behind and the one ahead. */
export function MyPlace({ race, squads, among, onOpen }: Props) {
  const { color } = useTheme();
  const { me, ahead, behind, level, at } = race;
  const moved = movementOf(me);
  const name = nameOf(me, squads);
  const shares = level ? `Level with ${nameOf(level, squads)}` : null;
  const next = ahead ? `${ahead.words}${ahead.row ? ` ${nameOf(ahead.row, squads)}` : " the next place"}` : null;
  const last = behind ? `${behind.words} ${nameOf(behind.row, squads)}` : null;
  return (
    <View style={styles.all}>
      <PressScale
        accessibilityRole="button"
        accessibilityLabel={[`${squads ? `Your squad, ${name}` : name}: place ${me.rank} ${among}`, `${formatPoints(me.points)} points`, moved?.words, shares].filter(Boolean).join(". ")}
        onPress={() => onOpen(me.subject_id)}
        style={({ pressed }) => [styles.row, pressed && { opacity: state.pressedOpacity }]}
      >
        <T variant="rank" tone="accent" numberOfLines={1} style={styles.rank}>
          {me.rank?.toLocaleString("en-US")}
        </T>
        <View style={styles.text}>
          <View style={styles.head}>
            <View style={styles.text}>
              <T variant="headline" tone="accent" numberOfLines={2}>
                {name}
              </T>
              <T variant="small" tone="textSecondary" lineBreakStrategyIOS="push-out">
                {among}
              </T>
            </View>
            <View style={styles.total}>
              <T variant="metric" numeric style={styles.points}>
                {formatPoints(me.points)}
              </T>
              <T variant="caption" tone="textMuted">
                points
              </T>
            </View>
          </View>
          {moved ? (
            <View style={styles.moved}>
              <Icon name={moved.up ? "up" : "down"} size={11} color={moved.up ? color.success : color.textMuted} />
              <T variant="small" tone={moved.up ? "success" : "textMuted"} style={styles.shrink}>
                {moved.words}
              </T>
            </View>
          ) : null}
          {shares ? (
            <T variant="small" tone="textSecondary">
              {shares}
            </T>
          ) : null}
        </View>
      </PressScale>
      {at !== null && ahead?.row && behind ? (
        <View style={styles.chase}>
          <Chase me={me} ahead={ahead.row} behind={behind.row} at={at} squads={squads} />
          <View style={styles.sides}>
            <Neighbor words={behind.words} name={nameOf(behind.row, squads)} onPress={() => onOpen(behind.row.subject_id)} />
            <Neighbor words={ahead.words} name={nameOf(ahead.row, squads)} right onPress={() => onOpen(ahead.row!.subject_id)} />
          </View>
        </View>
      ) : (
        (next ?? last) && <T variant="button">{next ?? last}</T>
      )}
    </View>
  );
}

/** Who is next to me. Its picture on the line above belongs to the button. */
function Neighbor({ words, name, right = false, onPress }: { words: string; name: string; right?: boolean; onPress: () => void }) {
  const align = right ? "right" : "left";
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={`${words} ${name}`}
      onPress={onPress}
      hitSlop={{ top: END + space.sm, bottom: space.xs }}
      style={({ pressed }) => [styles.text, pressed && { opacity: state.pressedOpacity }]}
    >
      <T variant="button" numeric align={align}>
        {words}
      </T>
      <T variant="small" tone="textSecondary" align={align} numberOfLines={2}>
        {name}
      </T>
    </PressScale>
  );
}

const END = 28;
const ME = size.avatar.small;
const APART = space.xs;

type ChaseProps = { me: LeaderboardRow; ahead: LeaderboardRow; behind: LeaderboardRow; at: number; squads: boolean };

/** The three on one line, and the distances between them are the points. Between the two at its ends there is room for mine. */
function Chase({ me, ahead, behind, at, squads }: ChaseProps) {
  const { color } = useTheme();
  const [width, setWidth] = useState(0);
  const from = END + APART + ME / 2;
  const x = from + at * (width - 2 * from);
  return (
    <View style={styles.line} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {width > 0 ? (
        <>
          <View style={[styles.track, { left: END + APART, right: END + APART, backgroundColor: color.track }]} />
          <View style={[styles.track, { left: END + APART, width: x - END - APART, backgroundColor: color.accentText }]} />
          <View style={[styles.end, { left: 0 }]}>
            <Mark row={behind} squads={squads} size={END} />
          </View>
          <View style={[styles.end, { right: 0 }]}>
            <Mark row={ahead} squads={squads} size={END} />
          </View>
          <View style={[styles.me, { left: x - ME / 2 - 3, backgroundColor: color.background }]}>
            <Mark row={me} squads={squads} size={ME} />
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  all: { gap: space.md },
  row: { flexDirection: "row", gap: space.md, alignItems: "flex-start" },
  head: { flexDirection: "row", gap: space.inset, alignItems: "flex-start" },
  text: { flex: 1 },
  shrink: { flexShrink: 1 },
  // Its figures begin level with the name beside them.
  rank: { fontSize: 56, lineHeight: 58, marginTop: -space.xs },
  moved: { flexDirection: "row", alignItems: "center", gap: space.xs + space.xxs },
  total: { alignItems: "flex-end" },
  points: { fontSize: 30, lineHeight: 34 },
  chase: { gap: space.xs },
  line: { height: ME + 6, justifyContent: "center" },
  track: { position: "absolute", height: 3, borderRadius: 2 },
  end: { position: "absolute" },
  me: { position: "absolute", padding: 3, borderRadius: ME },
  sides: { flexDirection: "row", gap: space.lg },
});
