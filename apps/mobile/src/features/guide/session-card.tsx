import { StyleSheet, View } from "react-native";
import { Icon } from "@/components/icon";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { radius, space } from "@/theme/tokens";

/**
 * A session to follow, as a card (2026-12-10, replacing ruled rows): its name, one line on what it is,
 * and its length, distance and steps as small chips, so sessions compare at a glance. Tapping opens the
 * plan to look over and change before starting.
 */
export function SessionCard({ title, about, facts, tag, onPress, hint }: { title: string; about?: string; facts: string[]; tag?: string; onPress: () => void; hint?: string }) {
  const t = useTheme();
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={[tag, title, about, facts.join(", ")].filter(Boolean).join(". ")}
      accessibilityHint={hint ?? "Shows the plan, which you can change before starting"}
      onPress={onPress}
      style={[styles.card, { backgroundColor: t.color.surface }]}
    >
      <View style={styles.text}>
        {tag ? (
          <T variant="caption" tone="accent">
            {tag}
          </T>
        ) : null}
        <T variant="headline" numberOfLines={1}>
          {title}
        </T>
        {about ? (
          <T variant="small" tone="textMuted" numberOfLines={2}>
            {about}
          </T>
        ) : null}
        {facts.length > 0 ? (
          <View style={styles.facts}>
            {facts.map((f) => (
              <View key={f} style={[styles.fact, { backgroundColor: t.color.accentSoft }]}>
                <T variant="caption" numeric style={{ color: t.color.accentText }}>
                  {f}
                </T>
              </View>
            ))}
          </View>
        ) : null}
      </View>
      <Icon name="chevron.right" size={16} color={t.color.textMuted} />
    </PressScale>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "center", gap: space.md, borderRadius: radius.card, borderCurve: "continuous", padding: space.md },
  text: { flex: 1, gap: space.xxs },
  facts: { flexDirection: "row", flexWrap: "wrap", gap: space.xs, marginTop: space.xs },
  fact: { borderRadius: radius.pill, paddingHorizontal: space.sm, paddingVertical: 2 },
});
