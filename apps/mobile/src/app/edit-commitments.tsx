import { dayName, hasCommitments, SQUAD_MAX_RULES, SQUAD_RULE_MAX, SQUAD_SCHEDULE_MAX, type PlannedDay } from "@squad-six/shared";
import { router, Stack, usePreventRemove } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Alert, StyleSheet, Switch, View } from "react-native";
import { Pill } from "@/components/badge";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { IconButton } from "@/components/icon-button";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Ruled } from "@/components/ruled";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { TextField, type TextFieldHandle } from "@/components/text-field";
import { loadMySquadsCommitments, saveCommitments, type Commitments } from "@/features/squads/commitments-api";
import { asksAgain, formOf, inputOf, sameCommitments, tooShort, withDay, type CommitmentsForm } from "@/features/squads/commitments-form";
import { squadErrorMessage } from "@/features/squads/errors";
import { isOffline, loadErrorMessage } from "@/lib/errors";
import { useSession } from "@/lib/session";
import { useTheme } from "@/theme/theme";
import { layout, size, space } from "@/theme/tokens";

const SEVEN = [0, 1, 2, 3, 4, 5, 6];
const KINDS: { kind: PlannedDay; title: string }[] = [
  { kind: "together", title: "Together" },
  { kind: "training", title: "Training" },
  { kind: "rest", title: "Rest" },
];

// The captain changes what the squad has agreed on. Everything is optional. Everybody hears about a change; another weekly number,
// rule or consequence also asks them to read it and agree again.
export default function EditCommitmentsScreen() {
  const { session } = useSession();
  const userId = session!.user.id;
  const [saved, setSaved] = useState<Commitments | null>(null);
  const [failure, setFailure] = useState<Error | null>(null);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let live = true;
    loadMySquadsCommitments(userId).then(
      (found) => live && setSaved(found),
      (e: Error) => live && setFailure(e),
    );
    return () => {
      live = false;
    };
  }, [userId, tries]);
  if (saved) return <Editor saved={saved} />;
  return (
    <Screen header>
      <Stack.Screen options={{ headerShown: true, title: "Squad commitments" }} />
      {failure ? (
        <Notice
          message={failure.message === "not_captain" ? squadErrorMessage(failure) : loadErrorMessage("your squad’s commitments", failure)}
          tone={isOffline(failure) ? "info" : "danger"}
          action={{
            label: "Try again",
            onPress: () => {
              setFailure(null);
              setTries((n) => n + 1);
            },
          }}
        />
      ) : (
        <Loading label="Loading your squad’s commitments" fill />
      )}
    </Screen>
  );
}

function Editor({ saved }: { saved: Commitments }) {
  const { color } = useTheme();
  const [before, setBefore] = useState(() => formOf(saved));
  const [form, setForm] = useState(before);
  const [saving, setSaving] = useState(false);
  /** Set once someone has tried to save: only then does a rule of two letters say what is wrong with it. */
  const [checked, setChecked] = useState(false);
  /** The line someone has just asked for: it is there to be written in. */
  const [added, setAdded] = useState<number | null>(null);
  /** The rules in their order, then what happens when someone misses. */
  const fields = useRef<(TextFieldHandle | null)[]>([]);
  const set = (patch: Partial<CommitmentsForm>) => setForm((f) => ({ ...f, ...patch }));
  const setRule = (at: number, text: string) => set({ rules: form.rules.map((r, i) => (i === at ? text : r)) });
  const changed = !sameCommitments(before, form);
  const first = !hasCommitments(saved.commitments, saved.rules);

  const letGo = usePreventRemove(changed, ({ repeat }) => {
    Alert.alert("Discard your changes?", "What your squad agreed on stays as it was.", [
      { text: "Keep editing", style: "cancel" },
      {
        text: "Discard",
        style: "destructive",
        onPress: () => {
          setForm(before);
          repeat();
        },
      },
    ]);
  });

  async function send() {
    setSaving(true);
    try {
      await saveCommitments(inputOf(form));
      setBefore(form);
      letGo();
      router.back();
    } catch (e) {
      Alert.alert("Couldn’t save that", squadErrorMessage(e as { message?: string } | null));
      setSaving(false);
    }
  }

  function save() {
    setChecked(true);
    const wrong = [...form.rules, form.consequence].findIndex(tooShort);
    if (wrong >= 0) return fields.current[wrong]?.focus();
    if (first || !asksAgain(before, form)) return void send();
    Alert.alert("Everybody is asked to agree again", "The weekly number, a rule or what happens when someone misses has changed. Your squad is told, and can read it and agree.", [
      { text: "Keep editing", style: "cancel" },
      { text: "Save", onPress: () => void send() },
    ]);
  }
  const problem = (text: string) => (checked && tooShort(text) ? "Write at least three letters, or leave it empty." : null);

  return (
    <Screen header footer={<Button label="Save" onPress={save} busy={saving} disabled={!changed} />}>
      <Stack.Screen options={{ headerShown: true, title: first ? "Set up commitments" : "Change commitments" }} />
      <T tone="textSecondary">It’s your squad’s own agreement, and all of it is optional. It never changes anyone’s points.</T>

      <Ruled gap={layout.headingGap}>
        <SectionHeader
          title="Workouts a week"
          subtitle="For each of you. Most people do well with 2 to 5."
          action={form.weekly === null ? undefined : { label: "Clear", accessibilityLabel: "Clear the number of workouts", onPress: () => set({ weekly: null }) }}
        />
        <Seven
          item={(i) => ({ label: `${i + 1}`, spoken: `${i + 1} ${i === 0 ? "workout" : "workouts"} a week`, on: form.weekly === i + 1, pick: () => set({ weekly: form.weekly === i + 1 ? null : i + 1 }) })}
        />
      </Ruled>

      <Ruled gap={space.md}>
        <SectionHeader title="Your week" subtitle="Each day is one of these, or left open." />
        {KINDS.map(({ kind, title }) => (
          <View key={kind} style={styles.kind}>
            <View style={styles.title}>
              <Icon name={kind} size={size.icon.action} color={kind === "rest" ? color.info : color.accentText} />
              <T variant="label">{title}</T>
            </View>
            <Seven
              item={(i) => ({ label: dayName(i + 1)[0], spoken: `${title}, ${dayName(i + 1)}`, on: form.plan[i] === kind, pick: () => set({ plan: withDay(form.plan, i, kind) }) })}
            />
          </View>
        ))}
        <TextField
          label="When and where"
          placeholder="Mornings before work, at the track"
          value={form.schedule}
          maxLength={SQUAD_SCHEDULE_MAX}
          multiline
          submitBehavior="blurAndSubmit"
          returnKeyType="done"
          onChangeText={(schedule) => set({ schedule })}
        />
      </Ruled>

      <Ruled gap={space.md}>
        <SectionHeader title="Rules" subtitle={`Up to ${SQUAD_MAX_RULES}, in your own words.`} />
        {form.rules.map((rule, i) => (
          <TextField
            key={i}
            label={`Rule ${i + 1}`}
            placeholder={i === 0 ? "Say so in the chat when you can’t train" : undefined}
            value={rule}
            maxLength={SQUAD_RULE_MAX}
            multiline
            submitBehavior="blurAndSubmit"
            returnKeyType="done"
            ref={(field) => {
              fields.current[i] = field;
            }}
            autoFocus={i === added}
            error={problem(rule)}
            onChangeText={(text) => setRule(i, text)}
            trailing={
              form.rules.length > 1 || rule ? (
                <IconButton label={`Remove rule ${i + 1}`} onPress={() => set({ rules: form.rules.length > 1 ? form.rules.filter((_, k) => k !== i) : [""] })}>
                  <Icon name="xmark" size={size.icon.detail} color={color.textMuted} />
                </IconButton>
              ) : undefined
            }
          />
        ))}
        {form.rules.length < SQUAD_MAX_RULES ? (
          <Button
            icon="plus"
            label="Add a rule"
            variant="ghost"
            onPress={() => {
              setAdded(form.rules.length);
              set({ rules: [...form.rules, ""] });
            }}
          />
        ) : null}
      </Ruled>

      <Ruled gap={space.md}>
        <SectionHeader title="If someone misses" subtitle="Voluntary and friendly. Never money, never points." />
        <TextField
          ref={(field) => {
            fields.current[form.rules.length] = field;
          }}
          label="What they do"
          placeholder="Plan our next workout together"
          value={form.consequence}
          maxLength={SQUAD_RULE_MAX}
          multiline
          submitBehavior="blurAndSubmit"
          returnKeyType="done"
          error={problem(form.consequence)}
          onChangeText={(consequence) => set({ consequence })}
        />
      </Ruled>

      <Ruled>
        <View style={styles.reminders}>
          <View style={styles.words}>
            <T variant="label" nativeID="commitment-reminders">
              Reminders
            </T>
            <T variant="small" tone="textMuted">
              On days you train together, and on Thursdays for whoever is short of the weekly number. Each of you can turn them off.
            </T>
          </View>
          <Switch
            accessibilityLabelledBy="commitment-reminders"
            accessibilityLabel="Reminders"
            value={form.reminders}
            onValueChange={(reminders) => set({ reminders })}
            trackColor={{ true: color.accent, false: color.track }}
          />
        </View>
      </Ruled>
    </Screen>
  );
}

type Item = { label: string; spoken: string; on: boolean; pick: () => void };

/** Seven choices in the columns of a week: its days, or how many of them. */
function Seven({ item }: { item: (i: number) => Item }) {
  return (
    <View style={styles.seven}>
      {SEVEN.map((i) => {
        const { label: letter, spoken, on, pick } = item(i);
        return (
          <View key={i} style={styles.cell}>
            <Pill round label={letter} accessibilityLabel={spoken} selected={on} onPress={pick} />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  seven: { flexDirection: "row" },
  cell: { flex: 1, alignItems: "center" },
  kind: { gap: space.sm },
  title: { flexDirection: "row", alignItems: "center", gap: space.sm },
  reminders: { flexDirection: "row", alignItems: "center", gap: space.md, paddingTop: space.sm },
  words: { flex: 1, gap: space.xxs },
});
