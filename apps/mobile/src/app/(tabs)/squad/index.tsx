import { SEP } from "@squad-six/shared";
import type { SquadActivityRow, WeekGoalRow } from "@squad-six/shared";
import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { HERO_PHOTOS } from "@/theme/photos";
import { Avatar } from "@/components/avatar";
import { Icon } from "@/components/icon";
import { ListGroup } from "@/components/list-group";
import { ShowMoreRow } from "@/components/show-more-row";
import { needsToggle, previewRows } from "@/lib/preview";
import { Ring } from "@/components/ring";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { Segmented } from "@/components/segmented";
import { useChallenges } from "@/features/challenges/challenges-panel";
import { loadSquadActivity } from "@/features/history/api";
import { activityLabel, dayLabel, outcomeLabel } from "@/features/history/view";
import { FeedRow } from "@/features/history/feed-row";
import { loadWeekGoals } from "@/features/goals/api";
import { goalLabel } from "@/features/goals/view";
import { ringShare } from "@/features/goals/week-strip";
import { loadSquadHome, squadApi, type SquadHome } from "@/features/squads/api";
import { squadErrorMessage } from "@/features/squads/errors";
import { inviteFirst, SquadPanel } from "@/features/squads/squad-panel";
import { useUnread } from "@/features/chat/unread";
import { useAvatarPaths } from "@/features/photos/avatars";
import { useSession } from "@/lib/session";
import { elevationStyle, useTheme } from "@/theme/theme";
import { layout, minTouch, motion, radius, space, state } from "@/theme/tokens";
import { loadErrorMessage } from "@/lib/errors";

// The Squad tab, in segments under the title (2026-12-08, when Challenges left the tab bar for
// Nutrition): Activity (who trained this week, recent workouts), Challenges (this week's challenges)
// and Members (the squad itself: members, invite code, leave). The chat is the header button, with its
// unread count, so it's one tap from any segment. Without a squad: Challenges (the weekly Bronze,
// Silver and Gold tiers need no squad) and Find a squad. Summaries only: no routes, distances or health
// data are ever shown to teammates. `?view=challenges` opens a segment directly.
type View_ = "activity" | "challenges" | "members" | "find";
/** How many of the squad's recent workouts show before "Show all". */
const FEED_PREVIEW = 4;

export default function SquadScreen() {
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
  const avatars = useAvatarPaths([...(goals ?? []).map((g) => g.user_id), ...(rows ?? []).map((r) => r.user_id)]);
  const challenges = useChallenges();
  const { view: asked } = useLocalSearchParams<{ view?: string }>();
  const [picked, setPicked] = useState<View_ | null>(null);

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
  const views: { value: View_; label: string }[] = squad
    ? [
        { value: "activity", label: "Activity" },
        { value: "challenges", label: "Challenges" },
        { value: "members", label: "Athletes" },
      ]
    : [
        { value: "challenges", label: "Challenges" },
        { value: "find", label: "Find a squad" },
      ];
  const wanted = picked ?? (asked as View_ | undefined) ?? (squad ? "activity" : "challenges");
  const view = views.some((v) => v.value === wanted) ? wanted : views[0].value;
  const squadLoading = (home === null || rows === null || goals === null) && !error;

  return (
    <Screen
      header
      aboveTabBar
      footer={view === "challenges" ? challenges.footer : undefined}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await Promise.all([load(), challenges.load()]);
            setRefreshing(false);
          }}
        />
      }
    >
      <Stack.Screen options={{ headerShown: true, title: squad?.name ?? "Squad", headerRight: squad ? () => <ChatButton unread={unread} /> : undefined }} />
      {home !== null && <Segmented label="Squad sections" options={views} value={view} onChange={setPicked} />}

      {view === "challenges" && challenges.content}

      {view !== "challenges" && error && <Notice message={error} action={{ label: "Try again", onPress: () => void load() }} />}
      {view !== "challenges" && squadLoading && <Loading label="Loading your squad" />}

      {view === "find" && home?.kind === "no-squad" && (
        <View style={styles.section}>
          <EmptyState
            title="Not in a squad yet"
            image={HERO_PHOTOS.squad}
            message="Train with up to five athletes counting on you. Your weekly challenges carry on either way."
            action={{ label: "Join with an invite code", onPress: () => router.push("/join") }}
          />
          <Button label="Start a squad" variant="ghost" onPress={() => router.push("/create-squad")} />
        </View>
      )}

      {/* Too few members to be ranked: getting people in comes before everything else here. */}
      {view === "activity" && squad && inviteFirst(squad) && (
        <SquadPanel squad={squad} myUserId={userId} busy={busy} act={act} part="invite" actions={panelActions} />
      )}

      {view === "activity" && week && (
        <View style={styles.section}>
          <SectionHeader title="This week" subtitle={`${trained} of ${week.length} have trained${SEP}weeks start Monday`} />
          {/* One card per member, side by side like a row of profiles: swipe for the rest. */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel} style={styles.bleed}>
            {week.map((m, i) => (
              <MemberCard key={m.user_id} row={m} order={i} avatarPath={avatars[m.user_id] ?? null} />
            ))}
          </ScrollView>
        </View>
      )}

      {view === "activity" && squad && rows && (
        <View style={styles.section}>
          <SectionHeader title="Recent workouts" subtitle="The last two weeks" />
          {rows.length === 0 ? (
            <T tone="textMuted">No workouts in the last two weeks. Be the first to get one in.</T>
          ) : (
            <ListGroup>
              {previewRows(rows, FEED_PREVIEW, allWorkouts).map((r) => (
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
                  avatarPath={avatars[r.user_id] ?? null}
                />
              ))}
              {needsToggle(rows, FEED_PREVIEW) ? (
                <ShowMoreRow expanded={allWorkouts} total={rows.length} noun="workouts" onToggle={() => setAllWorkouts((v) => !v)} />
              ) : null}
            </ListGroup>
          )}
        </View>
      )}

      {view === "members" && squad && (
        <SquadPanel squad={squad} myUserId={userId} busy={busy} act={act} part="manage" actions={panelActions} />
      )}
    </Screen>
  );
}

/** The squad chat, as the header button: the unread count rides on the bubble. */
function ChatButton({ unread }: { unread: number }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={unread > 0 ? `Squad chat, ${unread} new ${unread === 1 ? "message" : "messages"}` : "Squad chat"}
      onPress={() => router.push("/chat")}
      hitSlop={space.sm}
      style={({ pressed }) => [styles.headerButton, pressed && { opacity: state.pressedOpacity }]}
    >
      <Icon name={unread > 0 ? "bubble.left.and.bubble.right.fill" : "bubble.left.and.bubble.right"} size={22} color={t.color.accentText} />
      {unread > 0 ? (
        <View style={[styles.unread, { backgroundColor: t.color.accent, borderColor: t.color.background }]}>
          <T variant="caption" tone="onAccent" numeric>
            {unread > 99 ? "99+" : String(unread)}
          </T>
        </View>
      ) : null}
    </Pressable>
  );
}

/** One member's week: their ring with initials, name and days. */
function MemberCard({ row: m, order, avatarPath }: { row: WeekGoalRow; order: number; avatarPath: string | null }) {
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
        <Avatar name={m.display_name} path={avatarPath} size={52} tone={m.is_me ? "accent" : "raised"} reportable={!m.is_me} />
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

const styles = StyleSheet.create({
  section: { gap: layout.headingGap },
  grow: { flex: 1, gap: space.xxs },
  // The carousel runs edge to edge while its first card lines up with the screen's content.
  bleed: { marginHorizontal: -layout.gutter },
  carousel: { gap: space.sm + space.xs, paddingHorizontal: layout.gutter, paddingVertical: space.xs },
  member: { width: 116, alignItems: "center", gap: space.xs + 2, padding: space.md, borderRadius: radius.tile, borderCurve: "continuous" },
  headerButton: { minHeight: minTouch, minWidth: minTouch, alignItems: "center", justifyContent: "center" },
  unread: { position: "absolute", top: 2, right: -6, minWidth: 20, height: 20, borderRadius: radius.pill, borderWidth: 2, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  avatar: { width: 36, height: 36, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
});
