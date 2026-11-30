import type { WeekGoalRow } from "@squad-six/shared";
import { StyleSheet, View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";
import { Notice } from "@/components/notice";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { elevationStyle, useTheme } from "@/theme/theme";
import { layout, motion, radius, space } from "@/theme/tokens";
import { myGoalLine, pips, weekSeats, type Seat } from "./view";

type Props = {
  /** null while loading. */
  rows: WeekGoalRow[] | null;
  inSquad: boolean;
  error: string | null;
  onRetry: () => void;
  /** Opens the squad's week in detail. Absent without a squad. */
  onPress?: () => void;
  /** Fills my newest mark in last, with a pop (the finished-workout screen, when this workout added a day). */
  freshDay?: boolean;
};

// "This week" at the top of Home: the week board. A deep teal-black card with a soft teal glow and six
// seats (you first, then teammates, then open seats), each a column of rounded marks, one per goal day.
// When it appears the filled marks rise seat by seat. Counts only; nothing here earns or costs points.
export function WeekStrip({ rows, inSquad, error, onRetry, onPress, freshDay = false }: Props) {
  const t = useTheme();
  const seats = rows ? weekSeats(rows, inSquad) : null;
  const me = rows?.find((r) => r.is_me);
  const list = seats ?? placeholderSeats(inSquad);
  const solo = list.length === 1;
  // As a button, VoiceOver reads the board as one element, so it carries the whole summary.
  const teammates = rows?.filter((r) => !r.is_me) ?? [];
  const summary = !rows
    ? "This week, loading"
    : [`This week. ${myGoalLine(me)}`, teammates.length > 0 && `${teammates.filter((r) => r.days_this_week > 0).length} of ${teammates.length} teammates have trained`]
        .filter(Boolean)
        .join(". ");

  if (error) return <Notice message={error} action={{ label: "Try again", onPress: onRetry }} />;

  return (
    <PressScale
      accessible={!!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={onPress ? summary : undefined}
      accessibilityHint={onPress ? "Opens your squad's week" : undefined}
      disabled={!onPress}
      onPress={onPress}
      scaleTo={0.98}
      style={({ pressed }) => [styles.board, { backgroundColor: pressed ? t.color.boardPressed : t.color.board }, elevationStyle(t.elevation.glow, t.color)]}
    >
      <View style={styles.top}>
        <T variant="caption" tone="onBoardMuted" style={styles.kicker}>
          THIS WEEK
        </T>
        {/* Same height while loading, so nothing jumps when it arrives. */}
        <T variant="metric" tone="onBoard" accessibilityLabel={seats ? undefined : "Loading this week"}>
          {seats ? myGoalLine(me) || " " : " "}
        </T>
      </View>
      <View style={[styles.seats, solo && styles.seatsSolo, styles.rule, { borderTopColor: t.color.boardTrack }]}>
        {list.map((s, i) => (
          <SeatView key={s.key} seat={s} order={i} loading={!seats} solo={solo} fresh={freshDay} />
        ))}
      </View>
    </PressScale>
  );
}

function placeholderSeats(inSquad: boolean): Seat[] {
  return Array.from({ length: inSquad ? 6 : 1 }, (_, i) => ({ kind: "open", key: `loading-${i}` }));
}

function SeatView({ seat, order, loading, solo, fresh }: { seat: Seat; order: number; loading: boolean; solo: boolean; fresh: boolean }) {
  const t = useTheme();
  if (seat.kind === "open") {
    // Open and loading seats are pictures only; the board's line says what matters.
    return (
      <View style={[styles.seat, solo && styles.seatSolo]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {!loading && <WeekMarks marks={[false, false]} vertical onBoard />}
        <View style={[styles.face, loading ? { backgroundColor: t.color.boardTrack } : [styles.openFace, { borderColor: t.color.onBoardMuted }]]} />
        <T variant="caption" tone="onBoardMuted" numberOfLines={1}>
          {loading ? " " : "Open"}
        </T>
      </View>
    );
  }
  return (
    <View style={[styles.seat, solo && styles.seatSolo]} accessible accessibilityLabel={seat.spoken}>
      <T variant="label" tone={seat.isMe ? "onBoard" : "onBoardMuted"} numeric>
        {seat.goal === null ? String(seat.days) : `${seat.days}/${seat.goal}`}
      </T>
      <WeekMarks
        marks={pips(seat.days, seat.goal)}
        bright={seat.isMe}
        vertical
        onBoard
        rise={order}
        // Only when today's mark is one of the marks (not past the goal, where all are already filled).
        freshIndex={fresh && seat.isMe && seat.days <= (seat.goal ?? seat.days) ? seat.days - 1 : undefined}
      />
      <View style={[styles.face, { backgroundColor: seat.isMe ? t.color.boardFill : t.color.boardTrack }]}>
        {/* The circle is fixed, so initials stop growing at 1.3x text size instead of spilling out. */}
        <T variant="caption" style={{ color: seat.isMe ? t.color.onAccent : t.color.onBoard }} maxFontSizeMultiplier={1.3}>
          {seat.initials}
        </T>
      </View>
      <T variant="caption" tone={seat.isMe ? "onBoard" : "onBoardMuted"} numberOfLines={1}>
        {seat.name}
      </T>
    </View>
  );
}

const pop = (delay: number) =>
  ZoomIn.springify().damping(motion.spring.settle.damping).stiffness(motion.spring.settle.stiffness).delay(delay);

/**
 * The week marks: one rounded segment per goal day, filled for days trained, a quiet track for days
 * left. Vertical on the week board (filled from the bottom, like a level meter), horizontal in rows.
 * Decorative: the seat or row speaks the numbers. `bright` marks your own (teal); `onBoard` draws on the
 * board instead of a card. `rise` (a seat's position) makes the filled marks pop in from the bottom,
 * seat after seat, when the board appears. `freshIndex` (index into `marks`) lands last with a bigger
 * delay: the day a just-finished workout added. Reanimated skips all of it under Reduce Motion.
 */
export function WeekMarks({
  marks,
  bright = false,
  vertical = false,
  onBoard = false,
  rise,
  freshIndex,
}: {
  marks: boolean[];
  bright?: boolean;
  vertical?: boolean;
  onBoard?: boolean;
  rise?: number;
  freshIndex?: number;
}) {
  const t = useTheme();
  const fill = onBoard ? (bright ? t.color.boardFill : t.color.onBoardMuted) : t.color.accent;
  const empty = onBoard ? t.color.boardTrack : t.color.track;
  const ordered = vertical ? [...marks].reverse() : marks;
  return (
    <View style={vertical ? styles.marksV : styles.marksH} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {ordered.map((on, i) => {
        const index = vertical ? marks.length - 1 - i : i;
        const shape = vertical ? styles.markV : styles.markH;
        const fresh = index === freshIndex;
        if (on && (rise !== undefined || fresh)) {
          // The empty segment is already there; the fill lands on it.
          const delay = fresh ? motion.duration.slow * 2 : motion.duration.base + (rise ?? 0) * motion.stagger + index * (motion.stagger / 2);
          return (
            <View key={i} style={[shape, { backgroundColor: empty }]}>
              <Animated.View entering={pop(delay)} style={[StyleSheet.absoluteFill, styles.round, { backgroundColor: fill }]} />
            </View>
          );
        }
        return <View key={i} style={[shape, { backgroundColor: on ? fill : empty }]} />;
      })}
    </View>
  );
}

/** A member's week in a row (Squad tab). */
export const GoalPips = ({ marks }: { marks: boolean[] }) => <WeekMarks marks={marks} />;

const FACE = 34;

const styles = StyleSheet.create({
  board: { borderRadius: radius.card, borderCurve: "continuous", padding: layout.cardPadding, gap: space.md },
  top: { gap: space.xxs },
  kicker: { letterSpacing: 1.2 },
  // Every seat stands on one shared baseline, so the six columns compare at a glance.
  seats: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", gap: space.xs },
  seatsSolo: { justifyContent: "flex-start" },
  rule: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: space.md },
  seat: { flex: 1, alignItems: "center", gap: space.xs + 1, minWidth: 0 },
  seatSolo: { flex: 0, minWidth: FACE + space.xl },
  face: { width: FACE, height: FACE, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", marginTop: space.xs },
  openFace: { borderWidth: 1.5, borderStyle: "dashed" },
  round: { borderRadius: 5 },
  marksV: { gap: 4, alignItems: "center" },
  markV: { width: 26, height: 10, borderRadius: 5 },
  marksH: { flexDirection: "row", gap: 4, alignItems: "center" },
  markH: { width: 14, height: 8, borderRadius: 4 },
});
