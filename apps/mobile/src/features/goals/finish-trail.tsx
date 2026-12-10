import type { WeekGoalRow } from "@squad-six/shared";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Card } from "@/components/card";
import { Ring } from "@/components/ring";
import { T } from "@/components/screen-text";
import { useSession } from "@/lib/session";
import { loadSquadHome } from "@/features/squads/api";
import { useTheme } from "@/theme/theme";
import { motion, space } from "@/theme/tokens";
import { loadWeekGoals } from "./api";
import { finishTrailLine, goalLabel, isNewDay, myGoalLine, ringShare } from "./view";

type Props = {
  /** The workout is still recording or paused: the moment to read my day count "before". */
  open: boolean;
  /** Finished and fully on the server, so this week's counts include it. */
  counted: boolean;
};

// After a finished workout's points: where my week stands, with today's day filled in. Counts come from the
// server (squad_week_goals) after the finish has synced; the client never adds a day itself. Shows
// nothing until loaded, or if loading fails (Home shows the same board with its own retry).
export function FinishTrail({ open, counted }: Props) {
  const t = useTheme();
  const { session } = useSession();
  const userId = session?.user.id;
  // My days this week as read while the workout was still open. null: never read on this screen.
  const before = useRef<number | null>(null);
  const [week, setWeek] = useState<{ rows: WeekGoalRow[]; inSquad: boolean; newDay: boolean | null } | null>(null);

  useEffect(() => {
    if (!open) return;
    loadWeekGoals()
      .then((rows) => {
        before.current = rows.find((r) => r.is_me)?.days_this_week ?? null;
      })
      .catch(() => {});
  }, [open]);

  useEffect(() => {
    if (!counted || !userId) return;
    let live = true;
    Promise.all([loadWeekGoals(), loadSquadHome(userId)])
      .then(([rows, home]) => {
        const newDay = before.current === null ? null : isNewDay(before.current, rows.find((r) => r.is_me));
        if (live) setWeek({ rows, inSquad: home.kind === "in-squad", newDay });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [counted, userId]);

  if (!week) return null;
  const me = week.rows.find((r) => r.is_me);
  if (!me) return null;
  const line = finishTrailLine(week.newDay, week.inSquad ? week.rows.length - 1 : 0);
  const reached = me.weekly_goal !== null && me.days_this_week >= me.weekly_goal;
  const headline = me.weekly_goal === null ? `${goalLabel(me.days_this_week, null)} this week` : myGoalLine(me);

  // One row, after the points: my ring (it fills in after a beat when this workout added a day), where
  // the week stands, and whether the squad sees it. The full board with everyone's rings is on Home.
  return (
    <Card>
      <View style={styles.row} accessible accessibilityLabel={[headline, line].filter(Boolean).join(". ")} accessibilityLiveRegion="polite">
        <Ring
          size={52}
          stroke={6}
          progress={ringShare(me.days_this_week, me.weekly_goal)}
          color={t.color.accentText}
          track={t.color.track}
          delay={week.newDay ? motion.duration.slow * 2 : motion.duration.base}
        >
          <T variant="label" numeric maxFontSizeMultiplier={1.3}>
            {String(me.days_this_week)}
          </T>
        </Ring>
        <View style={styles.text}>
          <T variant="headline" tone={reached ? "accent" : "text"}>
            {headline}
          </T>
          {line ? (
            <T variant="small" tone="textMuted">
              {line}
            </T>
          ) : null}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.md },
  text: { flex: 1, gap: space.xxs },
});
