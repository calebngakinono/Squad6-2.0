import type { WeekGoalRow } from "@squad-six/shared";
import { StyleSheet, View } from "react-native";
import { Avatar } from "@/components/avatar";
import { Icon } from "@/components/icon";
import { Notice } from "@/components/notice";
import { PressScale } from "@/components/press-scale";
import { Ring } from "@/components/ring";
import { T } from "@/components/screen-text";
import { elevationStyle, useTheme } from "@/theme/theme";
import { layout, motion, radius, space } from "@/theme/tokens";
import { useAvatarPaths } from "@/features/photos/avatars";
import { goalLabel, ringShare, weekSeats, type Seat } from "./view";

export { ringShare };

type Props = {
  /** null while loading. */
  rows: WeekGoalRow[] | null;
  inSquad: boolean;
  error: string | null;
  onRetry: () => void;
  /** Opens the squad's week in detail (the teammates' row). Absent without a squad. */
  onPress?: () => void;
  /** Opens my own season (my ring). */
  onMine?: () => void;
  /** Opens where the weekly goal is set; offered in place of my numbers while I have no goal. */
  onSetGoal?: () => void;
  /** My ring fills in last, after a beat (the finished-workout screen, when this workout added a day). */
  freshDay?: boolean;
};

// "This week", the top of Home: activity rings. A big ring for me (days this
// week against my goal) with the numbers beside it, then a ring per teammate with their initials inside,
// and dashed rings for open seats. The rings sweep in when the card appears. Counts only; nothing here
// earns or costs points, and nobody's ring is ever coloured as a warning.
export function WeekStrip({ rows, inSquad, error, onRetry, onPress, onMine, onSetGoal, freshDay = false }: Props) {
  const t = useTheme();
  const avatars = useAvatarPaths((rows ?? []).map((r) => r.user_id));
  if (error) return <Notice message={error} action={{ label: "Try again", onPress: onRetry }} />;

  const seats = rows ? weekSeats(rows, inSquad) : null;
  const me = rows?.find((r) => r.is_me);
  const others = (seats ?? []).filter((s) => !(s.kind === "member" && s.isMe));
  const teammates = rows?.filter((r) => !r.is_me) ?? [];
  const trained = teammates.filter((r) => r.days_this_week > 0).length;
  const reached = !!me && me.weekly_goal !== null && me.days_this_week >= me.weekly_goal;

  const headline = !me ? " " : me.weekly_goal === null ? `${me.days_this_week} ${me.days_this_week === 1 ? "day" : "days"}` : `${me.days_this_week}/${me.weekly_goal}`;
  const noGoal = me?.weekly_goal === null;
  const line = !me ? " " : reached ? "Goal reached this week" : noGoal ? "No weekly goal yet" : `${goalLabel(me.days_this_week, me.weekly_goal)} this week`;
  const squadLine = teammates.length > 0 ? `${trained} of ${teammates.length} teammates trained` : inSquad ? "Invite your squad to see their rings" : null;
  const mineAction = noGoal ? onSetGoal : onMine;
  const withRings = inSquad && others.length > 0;
  const pressedBg = (pressed: boolean) => ({ backgroundColor: pressed ? t.color.boardPressed : "transparent" });

  return (
    <View style={[styles.board, { backgroundColor: t.color.board }, elevationStyle(t.elevation.raised, t.color)]}>
      <PressScale
        accessible
        accessibilityRole={mineAction ? "button" : undefined}
        accessibilityLabel={!rows ? "This week, loading" : `This week. ${line}${noGoal && onSetGoal ? ". Set a weekly goal" : ""}`}
        accessibilityHint={!mineAction ? undefined : noGoal ? "Opens Settings" : "Opens your season and workouts"}
        disabled={!mineAction}
        onPress={mineAction}
        scaleTo={0.98}
        style={({ pressed }) => [styles.hero, styles.area, pressedBg(pressed)]}
      >
        <Ring
          size={ME}
          stroke={14}
          progress={me ? ringShare(me.days_this_week, me.weekly_goal) : 0}
          color={t.color.boardFill}
          track={t.color.boardTrack}
          delay={freshDay ? motion.duration.slow * 2 : motion.duration.base}
        >
          <T variant="metric" tone="onBoard" numeric>
            {headline}
          </T>
          <T variant="caption" tone="onBoardMuted">
            {me?.weekly_goal === null ? "this week" : "days"}
          </T>
        </Ring>
        <View style={styles.heroText}>
          <T variant="headline" tone="onBoard">
            {line}
          </T>
          {noGoal && onSetGoal ? (
            <View style={styles.goalLink}>
              <T variant="label" style={{ color: t.color.boardFill }}>
                Set a weekly goal
              </T>
              <Icon name="chevron.right" size={13} color={t.color.boardFill} />
            </View>
          ) : !withRings && squadLine ? (
            <T variant="small" tone="onBoardMuted">
              {squadLine}
            </T>
          ) : null}
        </View>
      </PressScale>

      {withRings && (
        <PressScale
          accessible
          accessibilityRole={onPress ? "button" : undefined}
          accessibilityLabel={squadLine ?? "Your squad this week"}
          accessibilityHint={onPress ? "Opens your squad" : undefined}
          disabled={!onPress}
          onPress={onPress}
          scaleTo={0.98}
          style={({ pressed }) => [styles.area, pressedBg(pressed)]}
        >
          <View style={[styles.squad, { borderTopColor: t.color.boardTrack }]}>
            {others.map((s, i) => (
              <SeatRing key={s.key} seat={s} order={i} avatarPath={s.kind === "member" ? (avatars[s.key] ?? null) : null} />
            ))}
          </View>
          {squadLine ? (
            <T variant="small" tone="onBoardMuted" align="center">
              {squadLine}
            </T>
          ) : null}
        </PressScale>
      )}
    </View>
  );
}

function SeatRing({ seat, order, avatarPath }: { seat: Seat; order: number; avatarPath: string | null }) {
  const t = useTheme();
  if (seat.kind === "open") {
    return (
      <View style={styles.seat}>
        <Ring size={SEAT} stroke={5} progress={0} color={t.color.boardFill} track={t.color.onBoardMuted} dashed>
          <T variant="label" tone="onBoardMuted">
            +
          </T>
        </Ring>
        <T variant="caption" tone="onBoardMuted" numberOfLines={1}>
          Open
        </T>
      </View>
    );
  }
  return (
    <View style={styles.seat}>
      <Ring
        size={SEAT}
        stroke={5}
        progress={ringShare(seat.days, seat.goal)}
        color={seat.reached ? t.color.boardFill : t.color.onBoardMuted}
        track={t.color.boardTrack}
        delay={motion.duration.slow + order * motion.stagger}
      >
        {/* Their picture, or initials (which stop growing at 1.3x text size instead of spilling out). */}
        {avatarPath ? (
          <Avatar name={seat.name} letters={seat.initials} path={avatarPath} size={SEAT - 14} />
        ) : (
          <T variant="caption" tone="onBoard" maxFontSizeMultiplier={1.3}>
            {seat.initials}
          </T>
        )}
      </Ring>
      <T variant="caption" tone="onBoardMuted" numberOfLines={1}>
        {seat.name}
      </T>
    </View>
  );
}

/** A member's week in a row (Squad tab): a small ring. */
export function GoalPips({ days, goal }: { days: number; goal: number | null }) {
  const t = useTheme();
  const reached = goal !== null && days >= goal;
  return <Ring size={30} stroke={4} progress={ringShare(days, goal)} color={reached ? t.color.accent : t.color.accentText} track={t.color.track} />;
}

const ME = 112;
const SEAT = 46;

const styles = StyleSheet.create({
  // Each tappable area carries its own padding, so its pressed tint reaches close to the card's edge.
  board: { borderRadius: radius.card, borderCurve: "continuous", padding: layout.cardPadding - space.sm, gap: space.xs },
  area: { borderRadius: radius.tile, borderCurve: "continuous", padding: space.sm, gap: space.sm },
  hero: { flexDirection: "row", alignItems: "center", gap: space.md + space.xs },
  heroText: { flex: 1, gap: space.xs },
  goalLink: { flexDirection: "row", alignItems: "center", gap: space.xxs, minHeight: 24 },
  squad: { flexDirection: "row", justifyContent: "space-between", borderTopWidth: StyleSheet.hairlineWidth, paddingTop: space.md },
  seat: { alignItems: "center", gap: space.xs + 1, width: SEAT + space.sm },
});
