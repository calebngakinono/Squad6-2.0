import type { AchievementDefinition } from "@squad-six/shared";
import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { Alert, StyleSheet, Switch, View } from "react-native";
import { Avatar } from "@/components/avatar";
import { Icon } from "@/components/icon";
import { PressScale } from "@/components/press-scale";
import { Print } from "@/components/print";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { firstName } from "@/features/goals/view";
import { useAvatarPaths } from "@/features/photos/avatars";
import { artworkFor } from "@/theme/prints";
import { useTheme } from "@/theme/theme";
import { layout, minTouch, size, space, state } from "@/theme/tokens";
import { setFeatured, type Award, type Holder, type Next } from "./api";
import { holders, soFar } from "./record";

// What goes with an achievement on its page.

/** The next one of its kind, with the colors it has already. */
export function NextOne({ next: { def, toward }, of }: { next: Next; of: "athlete" | "squad" }) {
  const { color } = useTheme();
  const artwork = artworkFor(def.artwork);
  const line = toward && soFar(toward);
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={[`Next: ${def.name}`, line].filter(Boolean).join(". ")}
      accessibilityHint="Opens this achievement"
      onPress={() => router.push({ pathname: "/achievement/[id]", params: { id: def.key, kind: of } })}
      style={({ pressed }) => [styles.next, pressed && { opacity: state.pressedOpacity }]}
    >
      {artwork ? <Print artwork={artwork} width={64} inked={toward ? toward.done / toward.total : 0} /> : null}
      <View style={styles.words}>
        <T variant="heading">{`Next: ${def.name}`}</T>
        {line ? (
          <T variant="small" tone="textSecondary" numeric>
            {line}
          </T>
        ) : null}
      </View>
      <Icon name="chevron.right" size={size.icon.detail} color={color.textMuted} />
    </PressScale>
  );
}

/** Who in my squad has it, me first. `too`: next to whoever the page is about. */
export function InYourSquad({ all, me, too }: { all: readonly Holder[]; me: string; too: boolean }) {
  const paths = useAvatarPaths(all.map(({ id }) => id));
  const people = [...all].sort((a, b) => Number(b.id === me) - Number(a.id === me));
  const line = holders(people.map(({ id, name }) => (id === me ? "You" : firstName(name))), { too });
  if (!line) return null;
  return (
    <View style={styles.section}>
      <SectionHeader title="In your squad" />
      <View style={styles.faces} accessible accessibilityLabel={line}>
        <View style={styles.row}>
          {people.map(({ id, name }) => (
            <Avatar key={id} name={name} path={paths[id]} size={size.avatar.small} tone={id === me ? "accent" : "raised"} />
          ))}
        </View>
        <T variant="small" tone="textSecondary" style={styles.line}>
          {line}
        </T>
      </View>
    </View>
  );
}

type BesideProps = { award: Award; userId: string; name: string | null; featured: string | null; onChange: (id: string | null) => void };

/** One of mine can stand next to my name, everywhere it is shown. This is what it looks like there. */
export function NextToMyName({ award: { award, def }, userId, name, featured, onChange }: BesideProps) {
  const { color } = useTheme();
  const artwork = artworkFor(def.artwork, award.period_id);
  const [saving, setSaving] = useState(false);
  const on = featured === award.id;
  async function show(shown: boolean) {
    setSaving(true);
    onChange(shown ? award.id : null);
    try {
      await setFeatured(userId, shown ? { achievementId: award.id, key: def.key, name: def.name, artwork: def.artwork } : null);
    } catch {
      onChange(featured);
      Alert.alert("Couldn’t change that", "Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <View style={styles.beside}>
      <View style={styles.words}>
        <T variant="headline" nativeID="beside-my-name">
          Show next to my name
        </T>
        <View style={styles.name}>
          <T variant="small" tone="textSecondary" numberOfLines={1} style={styles.line}>
            {name || "You"}
          </T>
          {artwork ? <Print artwork={artwork} width={15} /> : null}
        </View>
      </View>
      <Switch
        accessibilityLabelledBy="beside-my-name"
        accessibilityLabel="Show next to my name"
        value={on}
        disabled={saving}
        trackColor={{ true: color.accent, false: color.track }}
        onValueChange={(shown) => void show(shown)}
      />
    </View>
  );
}

export const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <View style={styles.section}>
    <SectionHeader title={title} />
    {children}
  </View>
);

/** Where the results of a month or a season stand. */
export const boardOf = ({ subject }: Pick<AchievementDefinition, "subject">) => (subject === "squad" ? "squads" : "people");

const styles = StyleSheet.create({
  section: { gap: layout.headingGap },
  next: { flexDirection: "row", alignItems: "center", gap: space.md },
  words: { flex: 1, gap: space.xxs },
  faces: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: space.inset, rowGap: space.sm },
  row: { flexDirection: "row", gap: space.xs },
  line: { flexShrink: 1 },
  name: { flexDirection: "row", alignItems: "center", gap: space.xs },
  beside: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: minTouch },
});
