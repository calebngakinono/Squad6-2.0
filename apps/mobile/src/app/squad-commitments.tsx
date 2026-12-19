import { dayShort, dayName, SQUAD_MAX_RULES, SQUAD_RULE_MAX, SQUAD_SCHEDULE_MAX, type CommitmentsInput } from "@squad-six/shared";
import { router, Stack } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, StyleSheet, Switch, View } from "react-native";
import { Pill } from "@/components/badge";
import { Button } from "@/components/button";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { TextField } from "@/components/text-field";
import { loadSquadHome } from "@/features/squads/api";
import { commitmentsErrorMessage, loadCommitments, saveCommitments } from "@/features/squads/commitments-api";
import { useSession } from "@/lib/session";
import { useTheme } from "@/theme/theme";
import { layout, radius, space } from "@/theme/tokens";

const DAYS = [1, 2, 3, 4, 5, 6, 7];
const EMPTY: CommitmentsInput = {
  weekly_workouts: null, preferred_days: [], group_days: [], rest_days: [], schedule: "", reminders: false, rules: [""], consequence: "",
};

// The captain's editor for the squad's commitments. Everything is optional. Members are told about every
// change; a change to the weekly expectation, a rule or the consequence asks them to read and agree again.
export default function SquadCommitmentsScreen() {
  const t = useTheme();
  const { session } = useSession();
  const userId = session!.user.id;
  const [form, setForm] = useState<CommitmentsInput | null>(null);
  const [original, setOriginal] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      const home = await loadSquadHome(userId);
      if (home.kind !== "in-squad" || home.squad.myRole !== "captain") throw new Error("not_captain");
      const { commitments: c, rules } = await loadCommitments(home.squad.id);
      const plain = rules.filter((r) => r.kind === "rule").map((r) => r.body);
      const loaded: CommitmentsInput = c
        ? {
            weekly_workouts: c.weekly_workouts,
            preferred_days: c.preferred_days,
            group_days: c.group_days,
            rest_days: c.rest_days,
            schedule: c.schedule ?? "",
            reminders: c.reminders,
            rules: plain.length ? plain : [""],
            consequence: rules.find((r) => r.kind === "consequence")?.body ?? "",
          }
        : EMPTY;
      if (!live) return;
      setForm(loaded);
      setOriginal(materialKey(loaded));
    })().catch((e) => live && setError(commitmentsErrorMessage(e)));
    return () => {
      live = false;
    };
  }, [userId]);

  if (!form) {
    return (
      <Screen header>
        <Stack.Screen options={{ headerShown: true, title: "Squad commitments" }} />
        {error ? <Notice message={error} /> : <Loading label="Loading commitments" />}
      </Screen>
    );
  }

  const set = (patch: Partial<CommitmentsInput>) => setForm({ ...form, ...patch });
  const toggleDay = (field: "preferred_days" | "group_days" | "rest_days", d: number) => {
    const list = form[field].includes(d) ? form[field].filter((x) => x !== d) : [...form[field], d].sort();
    // A rest day can't also be a group day: picking one takes it out of the other.
    if (field === "rest_days") set({ rest_days: list, group_days: form.group_days.filter((x) => !list.includes(x)) });
    else if (field === "group_days") set({ group_days: list, rest_days: form.rest_days.filter((x) => !list.includes(x)) });
    else set({ [field]: list });
  };

  async function save() {
    const material = materialKey(form!) !== original;
    const go = async () => {
      setSaving(true);
      try {
        await saveCommitments({ ...form!, rules: form!.rules.map((r) => r.trim()).filter(Boolean) });
        router.back();
      } catch (e) {
        Alert.alert("Couldn't save", commitmentsErrorMessage(e));
      } finally {
        setSaving(false);
      }
    };
    if (!material) return void go();
    Alert.alert(
      "Members will be asked to agree",
      "You changed the weekly expectation, a rule or the consequence. Everyone in the squad is told and asked to read and agree.",
      [{ text: "Cancel", style: "cancel" }, { text: "Save", onPress: () => void go() }],
    );
  }

  const dayRow = (field: "preferred_days" | "group_days" | "rest_days", label: string) => (
    <View style={styles.block}>
      <T variant="label">{label}</T>
      <View style={styles.pills} accessibilityLabel={label}>
        {DAYS.map((d) => (
          <Pill key={d} label={dayShort(d)} accessibilityLabel={dayName(d)} selected={form[field].includes(d)} onPress={() => toggleDay(field, d)} />
        ))}
      </View>
    </View>
  );

  return (
    <Screen header footer={<Button label="Save" onPress={() => void save()} busy={saving} />}>
      <Stack.Screen options={{ headerShown: true, title: "Squad commitments" }} />
      <T tone="textMuted">
        What your squad agrees to, in your own words. Everything is optional. It&apos;s separate from Squad Six scoring: it
        never changes anyone&apos;s points, and there are no payments or penalties.
      </T>

      <View style={styles.section}>
        <SectionHeader title="Each week" />
        <View style={styles.pills}>
          <Pill label="None" selected={form.weekly_workouts === null} onPress={() => set({ weekly_workouts: null })} />
          {DAYS.map((n) => (
            <Pill key={n} label={String(n)} accessibilityLabel={`${n} workouts a week`} selected={form.weekly_workouts === n} onPress={() => set({ weekly_workouts: n })} />
          ))}
        </View>
        <T variant="small" tone="textMuted">
          Workouts each athlete aims for. Rest matters too: most people do well with 2 to 5.
        </T>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Days" />
        {dayRow("group_days", "Group workout")}
        {dayRow("preferred_days", "Preferred training days")}
        {dayRow("rest_days", "Rest days")}
        <TextField
          label="When you train"
          helper="Optional, e.g. “Mornings before work”."
          value={form.schedule}
          maxLength={SQUAD_SCHEDULE_MAX}
          onChangeText={(schedule) => set({ schedule })}
        />
      </View>

      <View style={styles.section}>
        <SectionHeader title="Rules" subtitle={`Up to ${SQUAD_MAX_RULES}. Anyone can report a rule.`} />
        {form.rules.map((r, i) => (
          <TextField
            key={i}
            label={`Rule ${i + 1}`}
            helper={i === 0 ? "e.g. “Let the squad know when you are unavailable.”" : undefined}
            value={r}
            maxLength={SQUAD_RULE_MAX}
            onChangeText={(text) => set({ rules: form.rules.map((x, k) => (k === i ? text : x)) })}
          />
        ))}
        {form.rules.length < SQUAD_MAX_RULES ? (
          <Button label="Add a rule" variant="ghost" onPress={() => set({ rules: [...form.rules, ""] })} />
        ) : null}
      </View>

      <View style={styles.section}>
        <SectionHeader title="If someone misses" />
        <TextField
          label="Voluntary consequence"
          helper="Optional and friendly, e.g. “Organizes our next group activity.” Never money, never points."
          value={form.consequence}
          maxLength={SQUAD_RULE_MAX}
          onChangeText={(consequence) => set({ consequence })}
        />
      </View>

      <View style={[styles.switchRow, { backgroundColor: t.color.surface }]}>
        <View style={styles.switchText}>
          <T variant="label" nativeID="commit-reminders">
            Reminders
          </T>
          <T variant="small" tone="textMuted">
            On group days, and on Thursdays for anyone below the weekly expectation. Each athlete can turn them off.
          </T>
        </View>
        <Switch
          accessibilityLabelledBy="commit-reminders"
          accessibilityLabel="Reminders"
          value={form.reminders}
          onValueChange={(reminders) => set({ reminders })}
          trackColor={{ true: t.color.accent, false: t.color.track }}
        />
      </View>
    </Screen>
  );
}

/** The parts of the commitments members are asked to agree to again when they change (as the server decides). */
function materialKey(f: CommitmentsInput): string {
  const rules = f.rules.map((r) => r.trim()).filter(Boolean);
  const unique = [...new Map(rules.map((r) => [r.toLowerCase(), r])).values()].sort();
  return JSON.stringify([f.weekly_workouts, unique, f.consequence.trim()]);
}

const styles = StyleSheet.create({
  section: { gap: layout.headingGap },
  block: { gap: space.sm },
  pills: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  switchRow: { flexDirection: "row", alignItems: "center", gap: space.md, padding: space.md, borderRadius: radius.card, borderCurve: "continuous" },
  switchText: { flex: 1, gap: 2 },
});
