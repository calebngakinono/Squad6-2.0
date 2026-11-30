import type { WeekGoalRow } from "@squad-six/shared";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { Easing, ZoomIn } from "react-native-reanimated";
import { Notice } from "@/components/notice";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { layout, motion, radius, space, state } from "@/theme/tokens";
import { myGoalLine, pips, weekSeats, type Seat } from "./view";

type Props = {
  /** null while loading. */
  rows: WeekGoalRow[] | null;
  inSquad: boolean;
  error: string | null;
  onRetry: () => void;
  /** Opens the squad's week in detail. Absent without a squad. */
  onPress?: () => void;
  /** Fills my newest mark in (the finished-workout screen, when this workout added a day). */
  freshDay?: boolean;
};

// "This week" at the top of Home: the week board. A solid ink block with six seats (you first, then
// teammates, then open seats), each a column of bar segments, one per goal day. Counts only; nothing
// here earns or costs points.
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
    <Pressable
      accessible={!!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={onPress ? summary : undefined}
      accessibilityHint={onPress ? "Opens your squad's week" : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.board,
        { backgroundColor: pressed ? t.color.boardPressed : t.color.board },
        pressed && { transform: [{ scale: state.pressedScale }] },
      ]}
    >
      {/* The goal line in billboard type. Same height while loading, so nothing jumps when it arrives. */}
      <T variant="metric" tone="onBoard" accessibilityLabel={seats ? undefined : "Loading this week"}>
        {seats ? myGoalLine(me) || " " : " "}
      </T>
      <View style={[styles.seats, solo && styles.seatsSolo, styles.rule, { borderTopColor: t.color.boardTrack }]}>
        {list.map((s) => (
          <SeatView key={s.key} seat={s} loading={!seats} solo={solo} fresh={freshDay} />
        ))}
      </View>
    </Pressable>
  );
}

function placeholderSeats(inSquad: boolean): Seat[] {
  return Array.from({ length: inSquad ? 6 : 1 }, (_, i) => ({ kind: "open", key: `loading-${i}` }));
}

function SeatView({ seat, loading, solo, fresh }: { seat: Seat; loading: boolean; solo: boolean; fresh: boolean }) {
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
        // Only when today's mark is one of the marks (not past the goal, where all are already filled).
        freshIndex={fresh && seat.isMe && seat.days <= (seat.goal ?? seat.days) ? seat.days - 1 : undefined}
      />
      <View style={[styles.face, { backgroundColor: seat.isMe ? t.color.onBoard : t.color.boardTrack }]}>
        {/* The circle is fixed, so initials stop growing at 1.3x text size instead of spilling out. */}
        <T variant="caption" style={{ color: seat.isMe ? t.color.board : t.color.onBoard }} maxFontSizeMultiplier={1.3}>
          {seat.initials}
        </T>
      </View>
      <T variant="caption" tone={seat.isMe ? "onBoard" : "onBoardMuted"} numberOfLines={1}>
        {seat.name}
      </T>
    </View>
  );
}

/**
 * The week marks: one flat bar segment per goal day, solid for days trained, a quiet track for days
 * left. Vertical on the week board (filled from the bottom, like a level meter), horizontal in rows.
 * Decorative: the seat or row speaks the numbers. `bright` marks your own; `muted` sets someone else's
 * in grey where they stand next to yours on a light surface (onboarding's welcome); `onBoard` draws on the ink
 * board instead of a light surface. `freshIndex` (index into `marks`) fills in once: the day a
 * just-finished workout added.
 */
export function WeekMarks({
  marks,
  bright = false,
  vertical = false,
  onBoard = false,
  muted = false,
  freshIndex,
}: {
  marks: boolean[];
  bright?: boolean;
  vertical?: boolean;
  onBoard?: boolean;
  muted?: boolean;
  freshIndex?: number;
}) {
  const t = useTheme();
  const fill = onBoard ? (bright ? t.color.onBoard : t.color.onBoardMuted) : muted ? t.color.textMuted : bright ? t.color.text : t.color.accent;
  // Off the board, empty segments use the hairline grey: it shows on white, on soft-cloud cards and on a
  // highlighted row alike (the track grey matches the highlight and would vanish there).
  const empty = onBoard ? t.color.boardTrack : t.color.border;
  const ordered = vertical ? [...marks].reverse() : marks;
  return (
    <View style={vertical ? styles.marksV : styles.marksH} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {ordered.map((on, i) => {
        const index = vertical ? marks.length - 1 - i : i;
        const shape = vertical ? styles.markV : styles.markH;
        if (on && index === freshIndex) {
          // The empty segment is already there; the fill lands on it. Reanimated skips this under Reduce Motion.
          return (
            <View key={i} style={[shape, { backgroundColor: empty }]}>
              <Animated.View
                entering={ZoomIn.duration(motion.duration.slow).delay(motion.duration.base).easing(Easing.out(Easing.exp))}
                style={[StyleSheet.absoluteFill, { backgroundColor: fill }]}
              />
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
  board: { borderRadius: radius.none, padding: layout.cardPadding, gap: space.md },
  // Every seat stands on one shared baseline, so the six columns compare at a glance.
  seats: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", gap: space.xs },
  seatsSolo: { justifyContent: "flex-start" },
  rule: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: space.md },
  seat: { flex: 1, alignItems: "center", gap: space.xs + 1, minWidth: 0 },
  seatSolo: { flex: 0, minWidth: FACE + space.xl },
  face: { width: FACE, height: FACE, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", marginTop: space.xs },
  openFace: { borderWidth: 1.5, borderStyle: "dashed" },
  marksV: { gap: 3, alignItems: "center" },
  markV: { width: 22, height: 8, borderRadius: radius.none },
  marksH: { flexDirection: "row", gap: 3, alignItems: "center" },
  markH: { width: 14, height: 6, borderRadius: radius.none },
});
