import type { MyChallenge } from "@squad-six/shared";
import { Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { RefreshControl, StyleSheet, View } from "react-native";
import { Badge } from "@/components/badge";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { EmptyState } from "@/components/empty-state";
import { Icon } from "@/components/icon";
import { ListRow } from "@/components/list-row";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { Stat } from "@/components/stat";
import { joinChallenge, loadMyChallenges } from "@/features/challenges/api";
import {
  formatKm,
  goalLabel,
  joinAction,
  joinErrorMessage,
  joinNote,
  squadProgress,
  tierGoal,
  tierLabel,
  tierReached,
  visibleTiers,
} from "@/features/challenges/view";
import { formatPoints } from "@/features/standings/view";
import { useTheme } from "@/theme/theme";
import { layout, radius, space } from "@/theme/tokens";
import { loadErrorMessage } from "@/lib/errors";

// This week's official challenges. Progress, tiers and points all come from the server
// (my_challenges); this screen only shows them and sends Join.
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

  async function join(c: MyChallenge, week: "current" | "next") {
    setJoining(c.challenge_id);
    setJoinError(null);
    try {
      await joinChallenge(c.challenge_id, week);
    } catch (e) {
      setJoinError({ id: c.challenge_id, message: joinErrorMessage(e as { message?: string }) });
    }
    await load();
    setJoining(null);
  }

  const scoringOff = challenges?.some((c) => !c.scoring_on);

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
      <Stack.Screen options={{ headerShown: true, title: "Challenges" }} />
      {error && <Notice message={error} action={{ label: "Try again", onPress: () => void load() }} />}
      {challenges === null && !error && <Loading label="Loading challenges" />}
      {challenges?.length === 0 && (
        <EmptyState
          title="No challenges yet"
          message="Challenges appear once your home time zone is set. You can set it in Settings."
        />
      )}
      {challenges?.map((c) => (
        <ChallengeCard
          key={c.challenge_id}
          challenge={c}
          busy={joining === c.challenge_id}
          error={joinError?.id === c.challenge_id ? joinError.message : null}
          onJoin={(week) => join(c, week)}
        />
      ))}
      {/* Footnotes after the cards: the cards are what people came for. */}
      {scoringOff && (
        <T variant="small" tone="textMuted">
          Challenge points show here once they&apos;re awarded. Your progress already counts.
        </T>
      )}
      {challenges && challenges.length > 0 && (
        <T variant="small" tone="textMuted">
          A counted workout is one Squad Six scored and accepted. Weeks run Monday to Sunday in your home time zone,
          and challenge points are capped at 250 a week.
        </T>
      )}
    </Screen>
  );
}

function ChallengeCard({
  challenge: c,
  busy,
  error,
  onJoin,
}: {
  challenge: MyChallenge;
  busy: boolean;
  error: string | null;
  onJoin: (week: "current" | "next") => void;
}) {
  const [open, setOpen] = useState(false);
  const action = joinAction(c);
  const note = joinNote(c);
  const squadLine = c.kind === "squad_participation" ? squadProgress(c) : null;
  const t = useTheme();
  const done = !!c.tier;

  return (
    <Card>
      <View style={styles.heading}>
        {/* A medallion like a challenge badge: gold-teal once a level is reached. */}
        <View style={[styles.medal, { backgroundColor: done ? t.color.accent : t.color.accentSoft }]}>
          <Icon name={c.kind === "squad_participation" ? "person.3.fill" : "trophy.fill"} size={22} color={done ? t.color.onAccent : t.color.accentText} />
        </View>
        <T variant="headline" accessibilityRole="header" style={styles.title}>
          {c.title}
        </T>
        {c.tier ? (
          <Badge label={tierLabel(c.tier)} tone="success" />
        ) : c.joined ? (
          <Badge label="Joined" tone="accent" />
        ) : null}
      </View>
      {/* Once joined, the card leads with progress; what the challenge is stays one tap away. */}
      {(!c.joined || open) && (
        <T variant="small" tone="textMuted">
          {c.description}
        </T>
      )}

      {c.joined && (
        <View style={styles.stats}>
          <View style={styles.stat}>
            <Stat
              value={String(c.accepted_workouts)}
              label="Counted workouts"
              source="Squad Six scoring"
            />
          </View>
          {c.kind === "individual_tiered"
            ? c.config.distance_goals.map((g) => (
                <View key={g.key} style={styles.stat}>
                  <Stat
                    value={formatKm(c.distance_m[g.key] ?? 0)}
                    unit={`of ${formatKm(g.target).replace(/\.0$/, "")} km`}
                    label={goalLabel(g)}
                    source="Phone GPS or Apple Health"
                  />
                </View>
              ))
            : null}
          <View style={styles.stat}>
            <Stat value={formatPoints(c.points)} unit="pts" label="Earned" source="Squad Six scoring" />
          </View>
        </View>
      )}

      {c.kind === "individual_tiered" && (
        <View>
          {visibleTiers(c.config.tiers, c.tier, open).map((t, i, shown) => {
            const reached = tierReached(c.config.tiers, c.tier, t);
            const folded = open ? "" : reached ? "Top level: " : "Next: ";
            return (
              <ListRow
                key={t.tier}
                title={`${folded}${tierLabel(t.tier)}`}
                subtitle={tierGoal(t, c.config.distance_goals)}
                value={`${t.points} pts`}
                highlighted={reached}
                trailing={reached ? <Badge label="Reached" tone="success" /> : undefined}
                divider={i < shown.length - 1}
              />
            );
          })}
        </View>
      )}

      {squadLine && <T variant="small">{squadLine}</T>}
      {note && (
        <T variant="small" tone="textMuted">
          {note}
        </T>
      )}
      {error && <Notice message={error} />}
      {(c.kind === "individual_tiered" || c.joined) && (
        <Button
          label={open ? "Show less" : c.kind === "individual_tiered" ? `All ${c.config.tiers.length} levels` : "What this challenge is"}
          variant="ghost"
          onPress={() => setOpen((o) => !o)}
        />
      )}
      {action && (
        <Button
          label={action.label}
          variant="primary"
          busy={busy}
          disabled={busy}
          accessibilityHint={`Joins ${c.title}`}
          onPress={() => onJoin(action.week)}
        />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  heading: { flexDirection: "row", alignItems: "center", gap: space.sm + space.xs },
  medal: { width: 48, height: 48, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  title: { flex: 1 },
  stats: { flexDirection: "row", flexWrap: "wrap", gap: layout.stackGap },
  stat: { minWidth: space.xxl * 2, flexGrow: 1 },
});
