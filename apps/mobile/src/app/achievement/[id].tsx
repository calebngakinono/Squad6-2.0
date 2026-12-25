import { awardContext, statLines, type AchievementDefinition, type EarnedAchievement } from "@squad-six/shared";
import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Print } from "@/components/print";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { loadAchievement, loadDefinitions, loadMyFeatured, setFeatured } from "@/features/achievements/api";
import { earnedDate } from "@/features/achievements/cabinet";
import { loadErrorMessage } from "@/lib/errors";
import { useSession } from "@/lib/session";
import { artworkFor, editionOf } from "@/theme/prints";
import { layout, space } from "@/theme/tokens";

type Loaded = { earned: EarnedAchievement & { owner: string }; def: AchievementDefinition; featured: boolean };

const KIND_WORDS: Record<AchievementDefinition["kind"], string> = {
  milestone: "Milestone",
  consistency: "Consistency",
  special: "Special",
  monthly_award: "Monthly award",
  season_trophy: "Season trophy",
  championship: "Championship",
};

/** Width of the print, in points. */
const PRINT = 224;

// One achievement: its print, what it is, when it was earned and the numbers behind it, exactly as the server
// recorded them. My own can be shown next to my name.
export default function AchievementScreen() {
  const { id, kind } = useLocalSearchParams<{ id: string; kind?: string }>();
  const subject = kind === "squad" ? "squad" : "athlete";
  const { session } = useSession();
  const userId = session!.user.id;
  const [data, setData] = useState<Loaded | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [earned, defs] = await Promise.all([loadAchievement(subject, id), loadDefinitions()]);
      const def = earned ? defs.get(earned.definition_key) : undefined;
      if (!earned || !def) return setData(null);
      const mine = subject === "athlete" && earned.owner === userId;
      setData({ earned, def, featured: mine && (await loadMyFeatured(userId)) === earned.id });
      setError(null);
    } catch (e) {
      setError(loadErrorMessage("this achievement", e));
    }
  }, [id, subject, userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (data === null) {
    return (
      <Screen header>
        <Stack.Screen options={{ headerShown: true, title: "" }} />
        <EmptyState title="This achievement isn't available" action={{ label: "Back", onPress: () => router.back() }} />
      </Screen>
    );
  }

  const mine = !!data && subject === "athlete" && data.earned.owner === userId;
  async function toggleFeatured() {
    if (!data) return;
    setSaving(true);
    try {
      await setFeatured(userId, data.featured ? null : { achievementId: data.earned.id, key: data.def.key, name: data.def.name, artwork: data.def.artwork });
      setData({ ...data, featured: !data.featured });
    } catch {
      Alert.alert("Couldn't change that", "Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  const facts = data
    ? [
        ...(awardContext(data.earned) ? [{ title: "Won", value: awardContext(data.earned)! }] : []),
        { title: data.earned.period_id ? "Final on" : "Earned", value: earnedDate(data.earned.earned_at) },
        ...statLines(data.earned.stats).map((line) => ({ title: line, value: "" })),
        { title: "Rules", value: `Version ${data.earned.criteria_version}` },
      ]
    : [];

  const artwork = data ? artworkFor(data.def.artwork, data.earned.period_id) : null;
  // Only the first athletes have a number of their own.
  const number = typeof data?.earned.stats.number === "number" ? `No. ${data.earned.stats.number.toLocaleString("en-US")}`.toUpperCase() : null;

  return (
    <Screen header>
      <Stack.Screen options={{ headerShown: true, title: "" }} />
      {error && <Notice message={error} action={{ label: "Try again", onPress: () => void load() }} />}
      {data === undefined && !error && <Loading label="Loading achievement" />}
      {data ? (
        <>
          <View style={styles.head}>
            {artwork ? <Print artwork={artwork} width={PRINT} words={editionOf(data.earned.period_id) ?? number} style={styles.print} /> : null}
            <T variant="caption" tone="textMuted" align="center">
              {KIND_WORDS[data.def.kind]}
              {data.def.exclusive ? (data.def.kind === "monthly_award" || data.def.kind === "championship" ? " · per city or country" : " · one winner") : ""}
            </T>
            <T variant="sign" accessibilityRole="header" align="center">
              {data.def.name}
            </T>
            <T tone="textMuted" align="center">
              {data.def.description}
            </T>
          </View>
          <ListGroup>
            {facts.map((f) => (
              <ListRow key={f.title} title={f.title} value={f.value || undefined} />
            ))}
          </ListGroup>
          <T variant="small" tone="textMuted">
            Awarded by Squad Six from workouts that counted for points. Only the server gives achievements, and each one is given once.
          </T>
          {mine ? (
            <Button
              label={data.featured ? "Stop showing next to my name" : "Show next to my name"}
              variant={data.featured ? "secondary" : "primary"}
              busy={saving}
              onPress={() => void toggleFeatured()}
            />
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: "center", gap: space.sm, paddingBottom: layout.headingGap },
  print: { marginBottom: space.md },
});
