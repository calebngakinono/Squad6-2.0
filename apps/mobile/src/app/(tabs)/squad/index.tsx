import { SEP } from "@squad-six/shared";
import type { SquadActivityRow, WeekGoalRow } from "@squad-six/shared";
import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { Icon } from "@/components/icon";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { PressScale } from "@/components/press-scale";
import { Ring } from "@/components/ring";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { loadSquadActivity } from "@/features/history/api";
import { activityLabel, dayLabel, outcomeLabel } from "@/features/history/view";
import { loadWeekGoals } from "@/features/goals/api";
import { goalLabel, initials } from "@/features/goals/view";
import { ringShare } from "@/features/goals/week-strip";
import { loadSquadHome, squadApi, type SquadHome } from "@/features/squads/api";
import { squadErrorMessage } from "@/features/squads/errors";
import { inviteFirst, SquadPanel } from "@/features/squads/squad-panel";
import { useUnread } from "@/features/chat/unread";
import { useSession } from "@/lib/session";
import { elevationStyle, useTheme } from "@/theme/theme";
import { layout, motion, radius, space } from "@/theme/tokens";
import { loadErrorMessage } from "@/lib/errors";

// The Squad tab: who trained this week, what everyone did recently, then the squad itself (members,
// invite code, leave). Summaries only: no routes, distances or health data are ever shown to teammates.
/** How many of the squad's recent workouts show before "Show all". */
const FEED_PREVIEW = 4;

export default function SquadScreen() {
  const t = useTheme();
  const { session } = useSession();
  const userId = session!.user.id;
  const [home, setHome] = useState<SquadHome | null>(null);
  const [rows, setRows] = useState<SquadActivityRow[] | null>(null);
  const [goals, setGoals] = useState<WeekGoalRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  // The feed shows the latest few; the rest of the two weeks is one tap away.
  const [allWorkouts, setAllWorkouts] = useState(false);
  const unread = useUnread();

  const load = useCallback(async () => {
    try {
      const [h, r, g] = await Promise.all([loadSquadHome(userId), loadSquadActivity(14), loadWeekGoals()]);
      setHome(h);
      setRows(r);
      setGoals(g);
      setError(null);
    } catch (e) {
      setError(loadErrorMessage("your squad's activity", e));
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // Runs a squad action, shows a friendly error if the server refuses, then reloads.
  function act(fn: () => Promise<unknown>) {
    setBusy(true);
    fn()
      .catch((e) => Alert.alert("Couldn't do that", squadErrorMessage(e)))
      .finally(async () => {
        await load();
        setBusy(false);
      });
  }

  const panelActions = {
    decide: squadApi.decide,
    remove: squadApi.remove,
    makeCaptain: squadApi.makeCaptain,
    newInviteCode: squadApi.newInviteCode,
    setHomeCity: squadApi.setHomeCity,
    leave: squadApi.leave,
  };

  const now = new Date();
  const squad = home?.kind === "in-squad" ? home.squad : null;
  const week = squad ? goals : null;
  const trained = week?.filter((m) => m.days_this_week > 0).length ?? 0;

  return (
    <Screen
      header
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
        />
      }
    >
      <Stack.Screen options={{ headerShown: true, title: squad?.name ?? "Squad" }} />
      {error && <Notice message={error} action={{ label: "Try again", onPress: () => void load() }} />}
      {(home === null || rows === null || goals === null) && !error && <Loading label="Loading activity" />}
      {home?.kind === "no-squad" && (
        <View style={styles.section}>
          <EmptyState
            title="Not in a squad yet"
            message="Train with up to five other people who are counting on you. Join one with an invite code, or start your own."
            action={{ label: "Join with an invite code", onPress: () => router.push("/join") }}
          />
          <Button label="Start a squad" variant="ghost" onPress={() => router.push("/create-squad")} />
        </View>
      )}

      {/* The squad's private chat, first: it's where the squad is most alive. */}
      {squad && <ChatCard unread={unread} />}

      {/* Too few members to be ranked: getting people in comes before everything else here. */}
      {squad && inviteFirst(squad) && (
        <SquadPanel squad={squad} myUserId={userId} busy={busy} act={act} part="invite" actions={panelActions} />
      )}

      {week && (
        <View style={styles.section}>
          <SectionHeader title="This week" subtitle={`${trained} of ${week.length} have trained${SEP}weeks start Monday`} />
          {/* One card per member, side by side like a row of profiles: swipe for the rest. */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel} style={styles.bleed}>
            {week.map((m, i) => (
              <MemberCard key={m.user_id} row={m} order={i} />
            ))}
          </ScrollView>
        </View>
      )}

      {squad && rows && (
        <View style={styles.section}>
          <SectionHeader title="Recent workouts" subtitle="The last two weeks" />
          {rows.length === 0 ? (
            <T tone="textMuted">No workouts in the last two weeks. Be the first to get one in.</T>
          ) : (
            <ListGroup>
              {(allWorkouts ? rows : rows.slice(0, FEED_PREVIEW)).map((r) => (
                <FeedRow
                  key={r.session_id}
                  name={r.is_me ? "You" : (r.display_name ?? "Athlete")}
                  nameForInitials={r.display_name}
                  mine={r.is_me}
                  activity={activityLabel(r.activity)}
                  when={dayLabel(r.local_date, now)}
                  minutes={r.active_minutes}
                  outcome={outcomeLabel(r.status, r.points)}
                  earned={r.status === "accepted"}
                />
              ))}
              {rows.length > FEED_PREVIEW ? (
                <ListRow
                  title={allWorkouts ? "Show fewer" : `Show all ${rows.length} workouts`}
                  chevron={false}
                  trailing={<Icon name={allWorkouts ? "chevron.up" : "chevron.down"} size={14} color={t.color.accentText} />}
                  accessibilityHint={allWorkouts ? `Shows the latest ${FEED_PREVIEW} only` : "Shows every workout from the last two weeks"}
                  onPress={() => setAllWorkouts((v) => !v)}
                />
              ) : null}
            </ListGroup>
          )}
        </View>
      )}

      {squad && (
        <SquadPanel
          squad={squad}
          myUserId={userId}
          busy={busy}
          act={act}
          part="manage"
          actions={panelActions}
        />
      )}
    </Screen>
  );
}

/** The squad chat as a card at the top: where the squad is most alive. */
function ChatCard({ unread }: { unread: number }) {
  const t = useTheme();
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={unread > 0 ? `Squad chat, ${unread} new ${unread === 1 ? "message" : "messages"}` : "Squad chat"}
      onPress={() => router.push("/chat")}
      scaleTo={0.98}
      style={({ pressed }) => [styles.chat, { backgroundColor: pressed ? t.color.surfacePressed : t.color.surface }, elevationStyle(t.elevation.raised, t.color)]}
    >
      <View style={[styles.chatIcon, { backgroundColor: t.color.accentSoft }]}>
        <Icon name="bubble.left.and.bubble.right.fill" size={22} color={t.color.accentText} />
      </View>
      <View style={styles.grow}>
        <T variant="headline">Squad chat</T>
        <T variant="small" tone="textMuted">
          {unread > 0 ? `${unread} new ${unread === 1 ? "message" : "messages"}` : "Talk with your squad, share workouts"}
        </T>
      </View>
      {unread > 0 ? (
        <View style={[styles.unread, { backgroundColor: t.color.accent }]}>
          <T variant="caption" tone="onAccent">
            {unread > 99 ? "99+" : String(unread)}
          </T>
        </View>
      ) : null}
    </PressScale>
  );
}

/** One member's week: their ring with initials, name and days. */
function MemberCard({ row: m, order }: { row: WeekGoalRow; order: number }) {
  const t = useTheme();
  const name = m.is_me ? "You" : (m.display_name ?? "Teammate");
  const reached = m.weekly_goal !== null && m.days_this_week >= m.weekly_goal;
  const label = goalLabel(m.days_this_week, m.weekly_goal);
  return (
    <View
      style={[styles.member, { backgroundColor: m.is_me ? t.color.accentSoft : t.color.surface }, elevationStyle(t.elevation.raised, t.color)]}
      accessible
      accessibilityLabel={`${name}, ${label} this week${reached ? ", goal reached" : ""}${m.weekly_goal === null ? ", no goal set" : ""}`}
    >
      <Ring
        size={68}
        stroke={7}
        progress={ringShare(m.days_this_week, m.weekly_goal)}
        color={reached || m.is_me ? t.color.accent : t.color.accentText}
        track={t.color.track}
        delay={motion.duration.base + order * motion.stagger}
      >
        <T variant="label" maxFontSizeMultiplier={1.3}>
          {initials(m.display_name)}
        </T>
      </Ring>
      <T variant="label" numberOfLines={1} align="center">
        {name}
      </T>
      <T variant="caption" tone={reached ? "accent" : "textMuted"} numberOfLines={1} align="center">
        {reached ? "Goal reached" : m.weekly_goal === null ? label : `${m.days_this_week}/${m.weekly_goal} days`}
      </T>
    </View>
  );
}

/**
 * A workout in the squad's feed as one row: who, what, when and how long, with the outcome on the right
 * (points in the accent when earned). Two weeks of a full squad stays a short scroll.
 */
function FeedRow(p: {
  name: string;
  nameForInitials: string | null;
  mine: boolean;
  activity: string;
  when: string;
  minutes: number;
  outcome: string;
  earned: boolean;
  inset?: boolean;
  divider?: boolean;
}) {
  const t = useTheme();
  return (
    <ListRow
      inset={p.inset}
      divider={p.divider}
      title={`${p.name}${SEP}${p.activity}`}
      subtitle={`${p.when}${SEP}${p.minutes} min`}
      value={p.outcome}
      figure={p.earned}
      accessibilityLabel={`${p.name}, ${p.activity}, ${p.when}, ${p.minutes} minutes, ${p.outcome}`}
      leading={
        <View style={[styles.avatar, { backgroundColor: p.mine ? t.color.accent : t.color.surfaceRaised }]}>
          <T variant="caption" tone={p.mine ? "onAccent" : "text"} maxFontSizeMultiplier={1.3}>
            {initials(p.nameForInitials)}
          </T>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  section: { gap: layout.headingGap },
  grow: { flex: 1, gap: space.xxs },
  // The carousel runs edge to edge while its first card lines up with the screen's content.
  bleed: { marginHorizontal: -layout.gutter },
  carousel: { gap: space.sm + space.xs, paddingHorizontal: layout.gutter, paddingVertical: space.xs },
  member: { width: 116, alignItems: "center", gap: space.xs + 2, padding: space.md, borderRadius: radius.tile, borderCurve: "continuous" },
  chat: { flexDirection: "row", alignItems: "center", gap: space.md, padding: space.md, borderRadius: radius.card, borderCurve: "continuous" },
  chatIcon: { width: 48, height: 48, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  unread: { minWidth: 26, height: 26, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", paddingHorizontal: space.sm },
  avatar: { width: 36, height: 36, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
});
