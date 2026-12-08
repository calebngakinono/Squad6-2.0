import { WEEKLY_CHALLENGE_CAP, type MyChallenge } from "@squad-six/shared";
import { Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { RefreshControl, StyleSheet, View } from "react-native";
import { Badge } from "@/components/badge";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { EmptyState } from "@/components/empty-state";
import { Enter } from "@/components/enter";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { joinChallenge, loadMyChallenges } from "@/features/challenges/api";
import { Bar, GoalBar, MedalLadder, SquadSeats } from "@/features/challenges/medal-ladder";
import {
  formatKm,
  goalLabel,
  joinAction,
  joinErrorMessage,
  joinLabel,
  joinNote,
  share,
  squadProgress,
  squadSeats,
  tierLabel,
  timeLeft,
  weekPoints,
  workoutTarget,
} from "@/features/challenges/view";
import { formatPoints } from "@/features/standings/view";
import { layout, space } from "@/theme/tokens";
import { loadErrorMessage } from "@/lib/errors";

type Join = (c: MyChallenge, week: "current" | "next") => void;

// This week's official challenges: the week at the top (days left, challenge points against the weekly
// cap), then each challenge as a medal ladder or the squad's seats. Progress, tiers and points all come
// from the server (my_challenges); this screen only shows them and sends Join.
export default function ChallengesScreen() {
  const [challenges, setChallenges] = useState<MyChallenge[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [joining, setJoining] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<{ id: string; message: string } | null>(null);

  const load = useCallback(async () => {
    try {
      setChallenges(await loadMyChallenges());
      setError(null);
    } catch (e) {
      setError(loadErrorMessage("this week's challenges", e));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const join: Join = async (c, week) => {
    setJoining(c.challenge_id);
    setJoinError(null);
    try {
      await joinChallenge(c.challenge_id, week);
    } catch (e) {
      setJoinError({ id: c.challenge_id, message: joinErrorMessage(e as { message?: string }) });
    }
    await load();
    setJoining(null);
  };

  // One primary button, in the footer: joining this week beats signing up for next week.
  const offers = (challenges ?? []).flatMap((c) => {
    const action = joinAction(c);
    return action ? [{ c, week: action.week }] : [];
  });
  const lead = offers.find((o) => o.week === "current") ?? offers[0];
  const scoringOff = challenges?.some((c) => !c.scoring_on);

  return (
    <Screen
      header
      aboveTabBar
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
      footer={
        lead && (
          <Button
            label={joinLabel(lead.c.title, lead.week)}
            variant="primary"
            busy={joining === lead.c.challenge_id}
            disabled={joining !== null}
            onPress={() => join(lead.c, lead.week)}
          />
        )
      }
    >
      <Stack.Screen options={{ headerShown: true, title: "Challenges" }} />
      {error && <Notice message={error} action={{ label: "Try again", onPress: () => void load() }} />}
      {challenges === null && !error && <Loading label="Loading challenges" />}
      {challenges?.length === 0 && (
        <EmptyState
          title="No challenges yet"
          message="Challenges appear once your home time zone is set. You can set it in Settings."
        />
      )}
      {challenges && challenges.length > 0 && (
        <Enter index={0}>
          <WeekHeader challenges={challenges} />
        </Enter>
      )}
      {challenges?.map((c, i) => (
        <Enter key={c.challenge_id} index={i + 1}>
          <ChallengeCard
            challenge={c}
            busy={joining === c.challenge_id}
            disabled={joining !== null}
            inFooter={lead?.c.challenge_id === c.challenge_id}
            error={joinError?.id === c.challenge_id ? joinError.message : null}
            onJoin={join}
          />
        </Enter>
      ))}
      {challenges && challenges.length > 0 && (
        <T variant="small" tone="textMuted">
          {scoringOff ? "Challenge points show here once they're awarded. Your progress already counts. " : ""}
          Only counted workouts count. Weeks run Monday to Sunday in your home time zone.
        </T>
      )}
    </Screen>
  );
}

/** Days left this week, and challenge points against the weekly cap. */
function WeekHeader({ challenges }: { challenges: MyChallenge[] }) {
  const points = weekPoints(challenges);
  const left = timeLeft(challenges[0].week_ends_at, new Date());
  return (
    <View style={styles.week}>
      <View style={styles.weekTop}>
        <T variant="title" style={styles.grow}>
          {left}
        </T>
        <T variant="metric" tone="accent" numeric>
          {formatPoints(points)}
        </T>
        <T variant="small" tone="textMuted" numeric>
          {` / ${WEEKLY_CHALLENGE_CAP} pts`}
        </T>
      </View>
      <Bar share={share(points, WEEKLY_CHALLENGE_CAP)} label={`${points} of ${WEEKLY_CHALLENGE_CAP} challenge points this week`} />
      <T variant="small" tone="textMuted">
        Challenge points this week, from Squad Six scoring
      </T>
    </View>
  );
}

function ChallengeCard({
  challenge: c,
  busy,
  disabled,
  inFooter,
  error,
  onJoin,
}: {
  challenge: MyChallenge;
  busy: boolean;
  disabled: boolean;
  inFooter: boolean;
  error: string | null;
  onJoin: Join;
}) {
  const [open, setOpen] = useState(false);
  const action = joinAction(c);
  const note = joinNote(c);

  return (
    <Card>
      <View style={styles.heading}>
        <T variant="headline" accessibilityRole="header" style={styles.grow}>
          {c.title}
        </T>
        {c.tier ? (
          <Badge label={tierLabel(c.tier)} tone="success" />
        ) : c.joined ? (
          <Badge label="Joined" tone="accent" />
        ) : c.kind === "squad_participation" ? (
          <T variant="caption" tone="textMuted" numeric>{`${c.config.points} pts each`}</T>
        ) : null}
      </View>

      {c.kind === "individual_tiered" ? <TieredBody c={c} /> : <SquadBody c={c} />}

      {(!c.joined || open) && (
        <T variant="small" tone="textMuted">
          {c.description}
        </T>
      )}
      {note && <T variant="small">{note}</T>}
      {error && <Notice message={error} />}
      {action && !inFooter && (
        <Button
          label={joinLabel(c.title, action.week)}
          variant="secondary"
          busy={busy}
          disabled={disabled}
          onPress={() => onJoin(c, action.week)}
        />
      )}
      {c.joined && (
        <Button label={open ? "Show less" : "How it works"} variant="ghost" onPress={() => setOpen((o) => !o)} />
      )}
    </Card>
  );
}

/** Weekly tiers: the medal ladder, then (once joined) a bar for workouts and one per distance goal. */
function TieredBody({ c }: { c: Extract<MyChallenge, { kind: "individual_tiered" }> }) {
  const { tiers, distance_goals: goals } = c.config;
  const aim = workoutTarget(tiers, c.tier);
  const distanceTier = tiers.find((t) => t.measure === "distance_goal");
  return (
    <View style={styles.body}>
      <MedalLadder tiers={tiers} reported={c.tier} goals={goals} />
      {c.joined && (
        <View style={styles.bars}>
          {aim && (
            <GoalBar
              text={`${Math.min(c.accepted_workouts, aim.target)} of ${aim.target} counted workouts`}
              level={tierLabel(aim.tier)}
              share={share(c.accepted_workouts, aim.target)}
            />
          )}
          {distanceTier &&
            goals.map((g, i) => (
              <GoalBar
                key={g.key}
                text={`${goalLabel(g)} ${formatKm(c.distance_m[g.key] ?? 0)} of ${formatKm(g.target).replace(/\.0$/, "")} km`}
                level={tierLabel(distanceTier.tier)}
                share={share(c.distance_m[g.key] ?? 0, g.target)}
                delay={(i + 1) * 120}
              />
            ))}
          <T variant="caption" tone="textMuted">
            Workouts counted by Squad Six scoring. Distance from phone GPS or Apple Health.
          </T>
        </View>
      )}
    </View>
  );
}

/** Squad week: one seat per member when the week started, teal once they've done their part. */
function SquadBody({ c }: { c: Extract<MyChallenge, { kind: "squad_participation" }> }) {
  const seats = squadSeats(c);
  const line = squadProgress(c);
  if (seats.length === 0) return null;
  return (
    <View style={styles.bars}>
      <SquadSeats seats={seats} />
      {line && (
        <T variant="label" numeric>
          {line}
        </T>
      )}
      <T variant="small" tone="textMuted">
        {`Each needs ${c.config.workouts_each} counted workouts this week.`}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  week: { gap: space.sm },
  weekTop: { flexDirection: "row", alignItems: "baseline", gap: space.xs },
  heading: { flexDirection: "row", alignItems: "center", gap: space.sm },
  grow: { flex: 1 },
  body: { gap: layout.stackGap + space.xs },
  bars: { gap: layout.stackGap },
});
