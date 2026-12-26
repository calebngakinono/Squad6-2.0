import { dayName, hasCommitments, planLines, weekPlan, type PlannedDay, type SquadRule, type WeekPlan } from "@squad-six/shared";
import { useEffect, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { Icon } from "@/components/icon";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { T } from "@/components/screen-text";
import { TextLink } from "@/components/text-link";
import { chooseAction } from "@/lib/action-sheet";
import { loadErrorMessage } from "@/lib/errors";
import { useTheme } from "@/theme/theme";
import { radius, size, space, type ColorRole } from "@/theme/tokens";
import { loadCommitments, reportRule, type Commitments } from "./commitments-api";
import { squadErrorMessage } from "./errors";

// What a squad has agreed on, said as its own agreement and never as scoring: how often, which days, a few rules, and what a
// friend does who misses. The same words before joining, on the squad's page and on the page of the commitments themselves.

/** Training is teal and rest is blue, as they are beside a portrait. */
const ink: Record<PlannedDay, ColorRole> = { together: "accentText", training: "accentText", rest: "info" };

export const DaySign = ({ kind, size: width }: { kind: PlannedDay; size: number }) => <Icon name={kind} size={width} color={useTheme().color[ink[kind]]} />;

/** The agreed week, Monday to Sunday, for a page that also says it in words. */
function PlanStrip({ plan }: { plan: WeekPlan }) {
  const { color } = useTheme();
  return (
    <View style={styles.strip} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {plan.map((kind, i) => (
        <View key={i} style={styles.day}>
          <T variant="caption" tone="textMuted" maxFontSizeMultiplier={1.5}>
            {dayName(i + 1)[0]}
          </T>
          <View style={styles.sign}>{kind ? <DaySign kind={kind} size={size.icon.navigation} /> : <View style={[styles.free, { backgroundColor: color.borderStrong }]} />}</View>
        </View>
      ))}
    </View>
  );
}

const SHORT: Record<PlannedDay, string> = { together: "Together", training: "Training", rest: "Rest" };

/** What the signs of a week stand for, in one line under it. */
export function PlanKey({ plan }: { plan: WeekPlan }) {
  if (!plan.some(Boolean)) return null;
  return (
    <View style={styles.key} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {planLines(plan).map(({ kind }) => (
        <View key={kind} style={styles.term}>
          <DaySign kind={kind} size={size.icon.detail} />
          <T variant="small" tone="textMuted">
            {SHORT[kind]}
          </T>
        </View>
      ))}
    </View>
  );
}

/** All of it. `each` says who the number is for: "of us" to its members, "athlete" to everybody else. */
export function CommitmentsText({ commitments: c, rules, each, reportable }: Commitments & { each: "of us" | "athlete"; reportable: boolean }) {
  if (!c) return null;
  const plan = weekPlan(c);
  const lines = planLines(plan);
  const own = rules.filter((r) => r.kind === "rule");
  const consequence = rules.find((r) => r.kind === "consequence");
  return (
    <View style={styles.text}>
      {c.weekly_workouts !== null ? (
        <View>
          <T variant="sign">{c.weekly_workouts === 1 ? "1 workout a week" : `${c.weekly_workouts} workouts a week`}</T>
          <T tone="textSecondary">{`for each ${each}`}</T>
        </View>
      ) : null}
      {lines.length || c.schedule ? (
        <View style={styles.week}>
          {lines.length ? <PlanStrip plan={plan} /> : null}
          {lines.map(({ kind, text }) => (
            <View key={kind} style={styles.line}>
              <DaySign kind={kind} size={size.icon.action} />
              <T style={styles.words}>{text}</T>
            </View>
          ))}
          {c.schedule ? <T tone="textSecondary">{c.schedule}</T> : null}
        </View>
      ) : null}
      {own.length ? (
        <View style={styles.rules}>
          <T variant="heading" accessibilityRole="header">
            {own.length === 1 ? "One rule" : "Rules"}
          </T>
          {own.map((rule, i) => (
            <View key={rule.id} style={styles.rule} accessible accessibilityLabel={`${i + 1}. ${rule.body}`}>
              <T variant="metric" tone="textMuted" numeric style={styles.number}>
                {i + 1}
              </T>
              <T style={styles.words}>{rule.body}</T>
            </View>
          ))}
        </View>
      ) : null}
      {consequence ? (
        <View style={styles.missed}>
          <T variant="heading" accessibilityRole="header">
            If someone misses
          </T>
          <T>{consequence.body}</T>
          <T variant="small" tone="textMuted">
            Voluntary, between friends. No money, no points.
          </T>
        </View>
      ) : null}
      {reportable && rules.length ? <TextLink label="Report a rule" onPress={() => void report(consequence ? [...own, consequence] : own)} /> : null}
    </View>
  );
}

/** Room for one line of a rule in the phone's own menu. */
const MENU = 56;

async function report(rules: readonly SquadRule[]) {
  const rule = await chooseAction(
    "Report a rule",
    rules.map((r) => ({ label: r.body.length > MENU ? `${r.body.slice(0, MENU).trimEnd()}…` : r.body, value: r.id })),
    "Squad Six reviews what is reported. The captain isn’t told who did it.",
  );
  if (!rule) return;
  try {
    await reportRule(rule);
    Alert.alert("Thanks for reporting", "We’ll take a look.");
  } catch (e) {
    Alert.alert("Couldn’t report that", squadErrorMessage(e as { message?: string } | null));
  }
}

/**
 * What a squad agrees on, for somebody looking at it from outside. Whoever joins has read it, so there a failed load is said and
 * can be tried again; elsewhere it stays out of the way.
 */
export function SquadAgreesOn({ squadId, joining = false }: { squadId: string; joining?: boolean }) {
  const [read, setRead] = useState<Commitments | { error: string } | null>(null);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let live = true;
    loadCommitments(squadId).then(
      (found) => live && setRead(found),
      (e) => live && setRead({ error: loadErrorMessage("what this squad agrees on", e) }),
    );
    return () => {
      live = false;
    };
  }, [squadId, tries]);
  if (!read) return joining ? <Loading label="Loading what this squad agrees on" /> : null;
  if ("error" in read) return joining ? <Notice message={read.error} action={{ label: "Try again", onPress: () => setTries((n) => n + 1) }} /> : null;
  if (!hasCommitments(read.commitments, read.rules)) return null;
  return (
    <View style={styles.outside}>
      <T variant="heading" accessibilityRole="header">
        What this squad agrees on
      </T>
      <CommitmentsText {...read} each="athlete" reportable />
      <T variant="small" tone="textMuted">
        {joining ? "Joining means you’ve read this. It’s the squad’s own, and never changes anyone’s points." : "The squad’s own. It never changes anyone’s points."}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: "row" },
  day: { flex: 1, alignItems: "center", gap: space.xs },
  sign: { height: size.leading, justifyContent: "center" },
  free: { width: 5, height: 5, borderRadius: radius.pill },
  key: { flexDirection: "row", flexWrap: "wrap", columnGap: space.md, rowGap: space.xs, paddingTop: space.xs },
  term: { flexDirection: "row", alignItems: "center", gap: space.xs + space.xxs },
  text: { gap: space.lg },
  week: { gap: space.inset },
  line: { flexDirection: "row", alignItems: "center", gap: space.inset },
  words: { flex: 1 },
  rules: { gap: space.inset },
  rule: { flexDirection: "row", alignItems: "baseline", gap: space.inset },
  number: { minWidth: size.icon.action },
  missed: { gap: space.xs },
  outside: { gap: space.md },
});
