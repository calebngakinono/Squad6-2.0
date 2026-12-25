import { MIN_RANKED_SQUAD_MEMBERS, SEP, type Progress, type WeekGoalRow } from "@squad-six/shared";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { ListRow } from "@/components/list-row";
import { PressScale } from "@/components/press-scale";
import { RankSummary } from "@/components/rank-summary";
import { T } from "@/components/screen-text";
import { SquadRoster, type Portrait } from "@/components/squad-roster";
import { WeekCalendar } from "@/components/week-calendar";
import { goalLabel } from "@/features/goals/view";
import { FeedRow } from "@/features/history/feed-row";
import { activityLabel, dayLabel } from "@/features/history/view";
import type { MySquad, MyPendingRequest } from "@/features/squads/api";
import { SquadAvatar } from "@/features/squads/squad-photo";
import { useTheme } from "@/theme/theme";
import { minTouch, size, space, state } from "@/theme/tokens";
import { completedDates, memberStatus, resultLabel, squadToday, type competition, type TrainingState } from "./presentation";
import type { HomeData } from "./use-home";

const profile = () => router.push("/profile");
const openSquad = () => router.navigate("/squad");
const members = () => router.navigate("/squad?view=members");
const standings = () => router.navigate("/standings");

type LinkProps = { title: string; value?: string; leading?: ReactNode; emphasis?: boolean; onPress: () => void; hint?: string };

export function SectionLink({ title, value, leading, emphasis, onPress, hint }: LinkProps) {
  const { color } = useTheme();
  return (
    <PressScale accessibilityRole="button" accessibilityLabel={[title, value].filter(Boolean).join(", ")}
      accessibilityHint={hint} onPress={onPress} style={({ pressed }) => [styles.header, pressed && { opacity: state.pressedOpacity }]}>
      {leading}
      <View style={styles.heading}>
        <T variant="heading" style={styles.headline}>{title}</T>
        {value ? <T variant={emphasis ? "button" : "label"} tone={emphasis ? "accent" : "textMuted"} numeric>{value}</T> : null}
      </View>
      <Icon name="chevron.right" size={size.icon.detail} color={color.textMuted} />
    </PressScale>
  );
}

export function WeeklyGoal({ me, history, progress, today }: {
  me: WeekGoalRow; history: HomeData["history"]; progress: Progress | null; today: string;
}) {
  const goal = me.weekly_goal;
  const reached = goal != null && me.days_this_week >= goal;
  const completed = completedDates(me, history);
  return (
    <View style={styles.block}>
      <SectionLink title={reached ? "Goal reached" : "Weekly goal"} value={goal ? goalLabel(me.days_this_week, goal) : "Set a goal"}
        emphasis onPress={goal ? profile : () => router.push("/settings")} hint={goal ? "See weekly progress on your profile" : "Open Settings"} />
      {completed ? <WeekCalendar monday={me.week_start} today={today} completed={completed} /> :
        <T variant="small" tone="textMuted">Workout dates unavailable. Pull to refresh.</T>}
      {progress && progress.goal_streak > 1 ? <T variant="caption" tone="textSecondary">{progress.goal_streak} weeks in a row at your goal</T> : null}
    </View>
  );
}

type SquadProps = {
  squad: MySquad;
  avatars: Record<string, string | null | undefined>;
  userId: string;
  today: string;
  activity: HomeData["activity"];
  mode: TrainingState;
};

export function SquadSection({ squad, avatars, userId, today, activity, mode }: SquadProps) {
  const trained = squadToday(activity ?? [], today);
  const roster: Portrait[] = squad.members.map((m) => ({
    id: m.userId, name: m.name, mine: m.userId === userId, path: avatars[m.userId],
    status: memberStatus(m.userId === userId, mode, trained.has(m.userId), activity !== null),
  })).sort((a, b) => Number(b.mine) - Number(a.mine));
  const count = roster.filter((p) => trained.has(p.id)).length;
  const latest = activity?.find((a) => !a.is_me && roster.some((p) => p.id === a.user_id));
  const requests = squad.requests.length;
  return (
    <View style={styles.block}>
      <SectionLink title={squad.name} leading={<SquadAvatar squadId={squad.id} name={squad.name} size={40} />} onPress={openSquad}
        value={activity ? `${count} of ${roster.length} trained today` : "View squad"} />
      <SquadRoster members={roster} onOpenSeat={members}
        onMember={(person) => person.mine ? profile() : router.push({ pathname: "/athlete/[id]", params: { id: person.id } })} />
      {latest ? (
        <FeedRow name={latest.display_name?.trim().split(/\s+/)[0] || "Teammate"} nameForInitials={latest.display_name}
          mine={false} reportable={false} activity={activityLabel(latest.activity, latest.activity_name)} when={dayLabel(latest.local_date, new Date(today + "T12:00:00"))}
          minutes={latest.active_minutes} outcome={resultLabel({ status: latest.status, total: latest.points })} earned={latest.status === "accepted"}
          avatarPath={avatars[latest.user_id] ?? null} divider={false} onPress={openSquad} />
      ) : activity && roster.length > 1 ? <T variant="small" tone="textMuted">No teammate workouts in the last seven days.</T> : null}
      {requests ? <ListRow title={requests === 1 ? "1 request to join" : `${requests} requests to join`} onPress={members} divider={false} /> : null}
    </View>
  );
}

export function NoSquad({ pending, busy, cancel }: { pending: MyPendingRequest[]; busy: boolean; cancel: (id: string) => void }) {
  return (
    <View style={styles.block}>
      <SectionLink title="Find your squad" onPress={openSquad} />
      <T variant="small" tone="textSecondary">Train with up to five teammates, or keep earning points on your own.</T>
      {pending.map((r) => (
        <ListRow key={r.id} title={r.squadName} subtitle={r.city ? `${r.city}${SEP}Waiting for the captain` : "Waiting for the captain"}
          trailing={<Button label="Cancel" variant="ghost" disabled={busy} accessibilityLabel={`Cancel request to join ${r.squadName}`} onPress={() => cancel(r.id)} />} />
      ))}
      <Button label="Join with an invite code" variant="secondary" onPress={() => router.push("/join")} />
      <Button label="Start a squad" variant="ghost" onPress={() => router.push("/create-squad")} />
    </View>
  );
}

export function Standings({ results, squad, today, progress }: {
  results: ReturnType<typeof competition>; squad: MySquad | null; today: string; progress: Progress | null;
}) {
  const { color } = useTheme();
  const { period, athlete, hasAthleteRow } = results;
  const opening = today === period.startsOn;
  const closing = today === period.endsOn;
  const workouts = progress?.period_name === period.name ? progress.season_workouts : null;
  return (
    <View style={styles.block}>
      <SectionLink title={results.title} value={period.name} onPress={standings} leading={<Icon name="cup" size={size.icon.action} color={color.info} />} />
      {opening || closing ? <T tone="info" variant="label">{opening ? "Opening day" : "Final day · Results are provisional"}</T> : null}
      <RankSummary athlete={hasAthleteRow ? athlete : null} squad={results.squad} pointsToNext={results.pointsToNext} />
      {!hasAthleteRow && athlete ? <T variant="headline" numeric>{athlete.points.toLocaleString()} season points</T> : null}
      {!hasAthleteRow ? <T variant="small" tone="textMuted">Your city rank isn’t available yet.</T> : null}
      {squad && squad.members.length < MIN_RANKED_SQUAD_MEMBERS && !results.squad?.rank ? (
        <T variant="small" tone="textMuted">Squads enter the rankings with {MIN_RANKED_SQUAD_MEMBERS} members.</T>
      ) : null}
      {workouts != null ? <ListRow title="Season workouts" value={workouts.toLocaleString()} divider={false} onPress={profile} /> : null}
    </View>
  );
}

export function Recent({ history }: { history: NonNullable<HomeData["history"]> }) {
  return (
    <View>
      <SectionLink title="Your recent workouts" value="See all" onPress={profile} />
      {history.slice(0, 3).map((item) => (
        <ListRow key={item.id} title={activityLabel(item.activity, item.activity_name)}
          subtitle={[dayLabel(item.local_date, new Date()), item.active_seconds == null ? null : `${Math.round(item.active_seconds / 60)} min`].filter(Boolean).join(SEP)}
          value={resultLabel(item.workout_scores)} figure={item.workout_scores?.status === "accepted"}
          onPress={() => router.push({ pathname: "/past-workout/[id]", params: { id: item.id } })} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.sm },
  header: { flexDirection: "row", gap: space.sm, alignItems: "center", minHeight: minTouch },
  heading: { flex: 1, flexDirection: "row", alignItems: "center", flexWrap: "wrap", columnGap: space.sm, rowGap: space.xs },
  headline: { flexGrow: 1, maxWidth: "100%" },
});
