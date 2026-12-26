import { dayName, hasCommitments, planLines, weekPlan, type PlannedDay, type SquadRule, type WeekPlan } from "@squad-six/shared";
import { useEffect, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { Icon } from "@/components/icon";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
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

type TextProps = Commitments & {
  /** Who the number is for: "of us" to its members, "athlete" to everybody else. */
  each: "of us" | "athlete";
  reportable: boolean;
  /** Only the week: no rules, and one line for what its signs stand for. */
  brief?: boolean;
};

/** All of it. */
export function CommitmentsText({ commitments: c, rules, each, reportable, brief = false }: TextProps) {
  if (!c) return null;
  const plan = weekPlan(c);
  const lines = planLines(plan);
  const own = brief ? [] : rules.filter((r) => r.kind === "rule");
  const consequence = brief ? undefined : rules.find((r) => r.kind === "consequence");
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
          {brief && lines.length ? (
            <View style={styles.week} accessible accessibilityLabel={lines.map((line) => line.text).join(". ")}>
              <PlanStrip plan={plan} />
              <PlanKey plan={plan} />
            </View>
          ) : null}
          {!brief && lines.length ? <PlanStrip plan={plan} /> : null}
          {brief
            ? null
            : lines.map(({ kind, text }) => (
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
      {reportable && !brief && rules.length ? (
        <View style={styles.report}>
          <TextLink label="Report a rule" onPress={() => void report(consequence ? [...own, consequence] : own)} />
        </View>
      ) : null}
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
 * What a squad agrees on, for somebody looking at it from outside. Whoever is about to join sees all of it. On the squad's page
 * its rules wait behind a tap.
 */
export function SquadAgreesOn({ agreed, joining = false }: { agreed: Commitments; joining?: boolean }) {
  const [all, setAll] = useState(joining);
  return (
    <View style={styles.outside}>
      <SectionHeader title="What this squad agrees on" subtitle={joining ? undefined : "The squad’s own. It never changes anyone’s points."} />
      <CommitmentsText {...agreed} each="athlete" reportable brief={!all} />
      {!all && agreed.rules.length ? <TextLink label="Read their rules" onPress={() => setAll(true)} /> : null}
      {joining ? (
        <T variant="small" tone="textMuted">
          Joining means you’ve read this. It’s the squad’s own, and never changes anyone’s points.
        </T>
      ) : null}
    </View>
  );
}

/** The same before asking to join. Whoever joins has read it, so a failed load is said and can be tried again. */
export function ReadBeforeJoining({ squadId }: { squadId: string }) {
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
  if (!read) return <Loading label="Loading what this squad agrees on" />;
  if ("error" in read) return <Notice message={read.error} action={{ label: "Try again", onPress: () => setTries((n) => n + 1) }} />;
  return hasCommitments(read.commitments, read.rules) ? <SquadAgreesOn joining agreed={read} /> : null;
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
  // A quiet link needs less room around it than a section.
  report: { marginVertical: -space.inset },
  outside: { gap: space.md },
});
