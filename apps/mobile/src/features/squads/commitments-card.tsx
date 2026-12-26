import { commitmentLines, hasCommitments } from "@squad-six/shared";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, View, type StyleProp, type ViewStyle } from "react-native";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { Notice } from "@/components/notice";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { chooseAction } from "@/lib/action-sheet";
import { layout } from "@/theme/tokens";
import { agreeToCommitments, commitmentsErrorMessage, loadCommitments, loadMyAgreedVersion, reportRule, type Commitments } from "./commitments-api";

type Props = {
  squadId: string;
  /**
   * preview: someone looking at the squad (before joining, or its public page). member: my own squad (asks
   * me to agree to changes). captain: my squad, and I can edit them.
   */
  as: "preview" | "member" | "captain";
  userId?: string;
  /** For the section as a whole, when there is one. */
  style?: StyleProp<ViewStyle>;
};

/** Loads a squad's commitments whenever the screen comes back (after the captain edits them, say). */
export function useCommitments(squadId: string | null, userId?: string) {
  const [data, setData] = useState<(Commitments & { agreed: number }) | null>(null);
  const reload = useCallback(async () => {
    if (!squadId) return;
    try {
      const [c, agreed] = await Promise.all([loadCommitments(squadId), userId ? loadMyAgreedVersion(userId) : Promise.resolve(0)]);
      setData({ ...c, agreed });
    } catch {
      // Commitments are extra: a failed load leaves the section out rather than blocking the screen.
    }
  }, [squadId, userId]);
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );
  return { data, reload };
}

// A squad's commitments: the weekly expectation, days, rules and voluntary consequence, said plainly as the
// squad's own agreement, never as scoring. Any rule can be reported. Members are asked to agree when the
// captain makes a material change; not agreeing changes nothing.
export function CommitmentsSection({ squadId, as, userId, style }: Props) {
  const { data, reload } = useCommitments(squadId, as === "preview" ? undefined : userId);
  const [agreeing, setAgreeing] = useState(false);
  if (!data) return null;
  const { commitments: c, rules } = data;
  const any = hasCommitments(c, rules);
  if (!any && as !== "captain") return null;

  const edit = as === "captain" ? { label: any ? "Edit" : "Set up", onPress: () => router.push("/squad-commitments") } : undefined;
  const plain = rules.filter((r) => r.kind === "rule");
  const consequence = rules.find((r) => r.kind === "consequence");
  const needsAgreement = as === "member" && !!c && data.agreed < c.version;

  async function report(ruleId: string) {
    const choice = await chooseAction("Report this rule?", [{ label: "Report", value: "report" as const, destructive: true }],
      "Squad Six reviews reported rules. The captain isn't told who reported it.");
    if (choice !== "report") return;
    try {
      await reportRule(ruleId);
      Alert.alert("Thanks for reporting", "We'll take a look.");
    } catch (e) {
      Alert.alert("Couldn't report that", commitmentsErrorMessage(e));
    }
  }

  async function agree() {
    if (!c) return;
    setAgreeing(true);
    try {
      await agreeToCommitments(c.version);
      await reload();
    } catch (e) {
      Alert.alert("Couldn't save that", commitmentsErrorMessage(e));
      await reload();
    } finally {
      setAgreeing(false);
    }
  }

  return (
    <View style={[{ gap: layout.headingGap }, style]}>
      <SectionHeader title="Squad commitments" subtitle="What this squad agrees to. Never affects points." action={edit} />
      {needsAgreement ? (
        <Notice
          tone="accent"
          message={
            data.agreed === 0
              ? "Your squad has commitments. Read them below and agree when you're ready."
              : "Your captain changed the squad's commitments. Read them below and agree when you're ready."
          }
          action={{ label: agreeing ? "Saving…" : "I agree", onPress: () => void (agreeing ? null : agree()) }}
        />
      ) : null}
      {!any ? (
        <T variant="small" tone="textMuted">
          Set a weekly expectation, training and group days, and up to five rules your squad agrees on. Everyone is told
          when they change.
        </T>
      ) : null}
      {c && commitmentLines(c).length ? (
        <ListGroup>
          {commitmentLines(c).map((l) => (
            <ListRow key={l.title} title={l.title} value={l.value} />
          ))}
        </ListGroup>
      ) : null}
      {plain.length || consequence ? (
        <ListGroup>
          {plain.map((r, i) => (
            <ListRow
              key={r.id}
              title={r.body}
              leading={
                <T variant="label" tone="textMuted" numeric>
                  {i + 1}
                </T>
              }
              chevron={false}
              onPress={() => void report(r.id)}
              accessibilityHint="Options: report this rule"
            />
          ))}
          {consequence ? (
            <ListRow
              title={consequence.body}
              subtitle="Voluntary, between friends. No money, no points."
              chevron={false}
              onPress={() => void report(consequence.id)}
              accessibilityLabel={`Voluntary consequence: ${consequence.body}`}
              accessibilityHint="Options: report this"
            />
          ) : null}
        </ListGroup>
      ) : null}
      {as === "preview" && any ? (
        <T variant="small" tone="textMuted">
          Joining means you&apos;ve read these. They&apos;re the squad&apos;s own, separate from Squad Six scoring.
        </T>
      ) : null}
    </View>
  );
}
