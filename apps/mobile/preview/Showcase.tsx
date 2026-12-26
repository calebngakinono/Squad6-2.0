// Development samples only. Loaded by scripts/preview-design.mjs, outside Expo Router's production tree.
import { SEASON_TYPES } from "@squad-six/shared";
import { useState } from "react";
import { Alert, StyleSheet, Switch, View } from "react-native";
import { Badge } from "@/components/badge";
import { Button } from "@/components/button";
import { Choice } from "@/components/choice";
import { EmptyState } from "@/components/empty-state";
import { IconButton } from "@/components/icon-button";
import { ListRow } from "@/components/list-row";
import { Loading, Skeleton } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Print } from "@/components/print";
import { Progress } from "@/components/progress";
import { RankSummary } from "@/components/rank-summary";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SeasonArt } from "@/components/season-art";
import { SectionHeader } from "@/components/section-header";
import { Segmented } from "@/components/segmented";
import { Sheet } from "@/components/sheet";
import { SquadRoster, type Portrait } from "@/components/squad-roster";
import { SquadShield } from "@/components/squad-shield";
import { TextField } from "@/components/text-field";
import { Toast } from "@/components/toast";
import { WeekCalendar } from "@/components/week-calendar";
import { FeedRow } from "@/features/history/feed-row";
import { Dial } from "@/features/strength/live/dial";
import { SetChips } from "@/features/strength/live/set-chips";
import type { PlanItem } from "@/features/strength/plan";
import { artworkFor } from "@/theme/prints";
import { seasonPrint } from "@/theme/seasons";
import { Field, useTheme } from "@/theme/theme";
import { layout, space } from "@/theme/tokens";

const people: Portrait[] = [
  { id: "1", name: "Kai James", mine: true, status: "quiet" },
  { id: "2", name: "Jules Li", mine: false, status: "done" },
  { id: "3", name: "Noor Ali", mine: false, status: "training" },
  { id: "4", name: "Alexandria Torres", mine: false, status: "rest" },
  { id: "5", name: "Mateo Ross", mine: false, status: "unknown" },
];
const lift: PlanItem = {
  id: "1", exerciseId: null, name: "Goblet squat", measure: "reps", loaded: true, restS: 90, target: [8, 12], last: null, progressed: false,
  sets: ["done", null, null].map((doneId, i) => ({ id: String(i), doneId, reps: 10, weightKg: 12, seconds: null })),
};
const options = SEASON_TYPES.map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }));

export default function Showcase() {
  const { color } = useTheme();
  const [season, setSeason] = useState<(typeof SEASON_TYPES)[number]>("winter");
  const [step, setStep] = useState(1);
  const [sheet, setSheet] = useState<string>();
  const [query, setQuery] = useState("");
  const [enabled, enable] = useState(true);
  const [reps, setReps] = useState<number | null>(10);
  const print = seasonPrint(`2027-${season}`);
  const next = () => setStep(step === 3 ? 1 : step + 1);
  const reset = () => Alert.alert("Reset samples?", "This only changes the preview.", [
    { text: "Cancel", style: "cancel" },
    { text: "Reset", style: "destructive", onPress: () => { setStep(1); setQuery(""); setSeason("winter"); enable(true); } },
  ]);
  return (
    <Screen aboveTabBar contentStyle={styles.content}>
      <Field>
        <View style={styles.print}>
          <SeasonArt print={print} />
          <T variant="brand">Squad Six</T>
          <View style={styles.heading}>
            <T variant="eyebrow" style={{ color: print.accent }}>{print.period.name}</T>
            <T variant="workoutTitle">Full body C</T>
          </View>
        </View>
      </Field>
      <Segmented label="Season artwork" options={options} value={season} onChange={setSeason} />
      <Button label="Workout controls" icon="play.fill" detail={{ icon: "timer", text: "~35 min" }} onPress={() => setSheet("Workout controls")} />
      <View style={styles.group}>
        <SectionHeader title="Weekly goal" action={{ label: "2 of 3 days", onPress: () => setSheet("Weekly goal") }} />
        <WeekCalendar monday="2027-01-11" today="2027-01-15" completed={["2027-01-11", "2027-01-13"]} />
      </View>
      <View style={styles.group}>
        <View style={styles.row}>
          <SquadShield squadId="early-birds" size={40} />
          <T variant="heading" style={styles.title}>Early Birds</T>
          <IconButton icon="person.badge.plus" label="Invite" onPress={() => setSheet("Open place")} />
        </View>
        <SquadRoster members={people} onMember={(p) => setSheet(p.name ?? "Member")} onOpenSeat={() => setSheet("Open place")} />
        <FeedRow name="Jules" nameForInitials="Jules Li" mine={false} activity="Gym" when="Today" minutes={50} outcome="+218 pts" earned avatarPath={null} />
      </View>
      <SectionHeader title="City standings" subtitle={print.period.name} />
      <RankSummary athlete={{ rank: 42, points: 1684 }} squad={{ rank: 8, points: 9984 }} pointsToNext={37} />
      <View style={styles.row}>
        {[1, 2, 3].map((place) => <Print key={place} artwork={artworkFor(`trophy:city-${place}`, print.period.id)!} width={96} proof={place === 3} />)}
      </View>
      <View style={styles.row}><Badge label="Earned" tone="accent" /><Badge label="Pending" tone="warning" /><Badge label="Locked" /></View>
      <SectionHeader title="Workout" subtitle="The sets of an exercise, and a number to change" />
      <SetChips item={lift} unit="kg" shown="1" records={new Map()} onPick={() => {}} onAdd={() => {}} />
      <Dial value={reps} unit="reps" label="Reps" step={1} min={1} max={100} onChange={setReps} />
      <SectionHeader title="Controls" subtitle={`Step ${step} of 3`} />
      <Progress value={step} total={3} label="Setup" />
      <Button label={step === 3 ? "Restart" : "Continue"} onPress={next} />
      <Button label="Saving" busy onPress={next} />
      <Button label="Unavailable" disabled onPress={next} />
      <Button label="Reset samples" variant="destructiveGhost" onPress={reset} />
      <TextField label="Search exercises" inputMode="search" value={query} onChangeText={setQuery} placeholder="Exercise name" error={query.length === 1 ? "Enter at least two characters." : null} />
      <Choice label="Workout reminders" selected={enabled} onPress={() => enable(!enabled)} />
      <ListRow title="Reminders" trailing={<Switch accessibilityLabel="Reminders" trackColor={{ true: color.accentText }} value={enabled} onValueChange={enable} />} />
      <SectionHeader title="Feedback" />
      <Toast title="New workout" body="Jules finished a gym session." onPress={() => setSheet("Jules Li")} />
      <Skeleton label="Loading squad" />
      <Loading label="Loading plan" />
      <Notice message="Workout saved." tone="success" />
      <Notice message="Verification is pending." tone="warning" />
      <Notice message="You’re offline. Recent results may be missing." tone="info" />
      <Notice message="Couldn’t load standings." action={{ label: "Retry sample", onPress: () => setSheet("Standings") }} />
      <EmptyState title="No completed workouts" message="Your first session will appear here." />
      {sheet ? <Sheet title={sheet} onDismiss={() => setSheet(undefined)}>
        <T>Design system sample. No changes are saved.</T>
        <Button label="Done" variant="secondary" onPress={() => setSheet(undefined)} />
      </Sheet> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { width: "100%", maxWidth: layout.maxWidth, alignSelf: "center", gap: space.md },
  print: { marginHorizontal: -layout.gutter, minHeight: 225, paddingHorizontal: layout.gutter, paddingVertical: space.inset, justifyContent: "space-between" },
  heading: { gap: space.xs },
  group: { gap: space.sm },
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: space.sm },
  title: { flex: 1 },
});
