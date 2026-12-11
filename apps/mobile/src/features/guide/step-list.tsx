import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Icon } from "@/components/icon";
import { ListGroup } from "@/components/list-group";
import { T } from "@/components/screen-text";
import { ShowMoreRow } from "@/components/show-more-row";
import { NumberField } from "@/features/strength/number-field";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, space } from "@/theme/tokens";
import { formatTarget } from "./format";
import type { GuideStep, GuideTarget } from "./model";

const METRES_PER_MILE = 1609.344;

/** The unit a target is edited in: seconds for short holds, minutes otherwise; metres for short distances. */
function editUnit(t: GuideTarget, miles: boolean): { label: string; toShown: (t: GuideTarget) => number; fromShown: (v: number) => GuideTarget; decimal: boolean } | null {
  if (t.kind === "time") {
    return t.seconds < 120
      ? { label: "s", toShown: (x) => (x.kind === "time" ? x.seconds : 0), fromShown: (v) => ({ kind: "time", seconds: Math.round(v) }), decimal: false }
      : { label: "min", toShown: (x) => (x.kind === "time" ? Math.round((x.seconds / 60) * 10) / 10 : 0), fromShown: (v) => ({ kind: "time", seconds: Math.round(v * 60) }), decimal: true };
  }
  if (t.kind === "distance") {
    if (t.meters < 1000) return { label: "m", toShown: (x) => (x.kind === "distance" ? x.meters : 0), fromShown: (v) => ({ kind: "distance", meters: Math.round(v) }), decimal: false };
    const per = miles ? METRES_PER_MILE : 1000;
    return { label: miles ? "mi" : "km", toShown: (x) => (x.kind === "distance" ? Math.round((x.meters / per) * 100) / 100 : 0), fromShown: (v) => ({ kind: "distance", meters: Math.round(v * per) }), decimal: true };
  }
  return null;
}

type Props = {
  steps: readonly GuideStep[];
  miles: boolean;
  /** live: steps before `current` are done and `current` is under way. plan: nothing reached yet. */
  mode: "plan" | "live" | "review";
  current?: number;
  /** Change a step's length. Not offered for steps already reached. */
  onTarget?: (id: string, target: GuideTarget) => void;
  onMenu?: (step: GuideStep) => void;
};

const PREVIEW = 8;

// The steps of a guided plan as ruled lanes: a lane number (condensed, quiet), the label, the length
// (editable ahead of time) and a menu per step. The step you're on is set in heavier type on a sunken
// lane; steps already done carry a volt checkmark (your progress), the numbers never do.
// Long plans (a Tabata, a yoga flow) show the first eight, or the ones around where you are.
export function StepList({ steps, miles, mode, current = 0, onTarget, onMenu }: Props) {
  const t = useTheme();
  const [expanded, setExpanded] = useState(false);
  const from = mode === "live" ? Math.max(0, Math.min(current - 1, steps.length - PREVIEW)) : 0;
  const shown = expanded || steps.length <= PREVIEW ? steps.map((s, i) => ({ s, i })) : steps.map((s, i) => ({ s, i })).slice(from, from + PREVIEW);

  return (
    <ListGroup card={mode === "plan"}>
      {shown.map(({ s, i }, k) => {
        const done = mode !== "plan" && i < current;
        const now = mode === "live" && i === current;
        const editable = mode !== "review" && !done && !now && !!onTarget;
        const unit = editUnit(s.target, miles);
        return (
          <View
            key={s.id}
            style={[
              styles.row,
              { borderBottomColor: t.color.border, borderBottomWidth: k < shown.length - 1 || steps.length > PREVIEW ? StyleSheet.hairlineWidth : 0 },
              now && { backgroundColor: t.color.surface },
            ]}
          >
            <View style={styles.lead}>
              {done ? (
                <Icon name="checkmark" size={16} color={t.color.accentText} />
              ) : (
                <T variant="metric" tone={now ? "text" : "textMuted"} numeric>
                  {i + 1}
                </T>
              )}
            </View>
            <View style={styles.text}>
              <T variant={now ? "button" : "body"} tone={done ? "textMuted" : "text"}>
                {s.label}
              </T>
              {!editable ? (
                <T variant="small" tone="textMuted">
                  {formatTarget(s.target, miles)}
                </T>
              ) : null}
            </View>
            {editable && unit ? (
              <View style={styles.field}>
                <View style={styles.grow}>
                <NumberField
                  value={unit.toShown(s.target)}
                  decimal={unit.decimal}
                  accessibilityLabel={`${s.label}, length in ${unit.label}`}
                  onCommit={(v) => {
                    if (v === null || v <= 0) return false;
                    onTarget!(s.id, unit.fromShown(v));
                    return true;
                  }}
                />
                </View>
                <T variant="label" tone="textMuted">
                  {unit.label}
                </T>
              </View>
            ) : editable ? (
              <T variant="small" tone="textMuted">
                Tap Next
              </T>
            ) : null}
            {onMenu && mode !== "review" && !done && !now ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Options for step ${i + 1}, ${s.label}`}
                hitSlop={6}
                onPress={() => onMenu(s)}
                style={({ pressed }) => [styles.menu, pressed && { backgroundColor: t.color.surfacePressed }]}
              >
                <Icon name="ellipsis" size={18} color={t.color.textMuted} />
              </Pressable>
            ) : null}
          </View>
        );
      })}
      {steps.length > PREVIEW ? <ShowMoreRow inset expanded={expanded} total={steps.length} noun="steps" onToggle={() => setExpanded(!expanded)} divider={false} /> : null}
    </ListGroup>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.sm, minHeight: minTouch + 8, paddingHorizontal: space.md, paddingVertical: space.xs },
  lead: { minWidth: 32, alignItems: "center" },
  text: { flex: 1, gap: 2 },
  grow: { flex: 1 },
  field: { width: 112, flexDirection: "row", alignItems: "center", gap: space.xs },
  menu: { width: minTouch - 8, height: minTouch - 8, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
});
