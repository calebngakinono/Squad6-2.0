import { router } from "expo-router";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { PressScale } from "@/components/press-scale";
import { PrintReveal } from "@/components/print-reveal";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { artworkFor, wordsOn } from "@/theme/prints";
import { layout, space, state } from "@/theme/tokens";
import type { Award } from "./api";

/** Width of a print on its own, and of one of several at most. */
const ONE = 152;
const SEVERAL = 180;

type Props = {
  awards: readonly Award[];
  /** The squad some of them may belong to. */
  squad?: string | null;
  /** Whether the prints are in sight: their colors wait for that. */
  seen: boolean;
};

// What a finished workout earned besides points. Each print gets its colors here, and opens its own page.
export function NewAwards({ awards, squad, seen }: Props) {
  const { width, fontScale } = useWindowDimensions();
  const alone = awards.length === 1;
  const beside = alone && fontScale <= layout.largeText;
  const print = alone ? ONE : Math.min(SEVERAL, Math.floor((width - 2 * layout.gutter - space.md) / 2));
  return (
    <View style={styles.wrap}>
      <SectionHeader title="New in your trophy cabinet" />
      <View style={styles.prints}>
        {awards.map(({ award, def, owner: { kind } }, k) => {
          const artwork = artworkFor(def.artwork, award.period_id);
          const words = [def.name, def.description, kind === "squad" && squad && `For ${squad}`].filter(Boolean);
          return (
            <PressScale
              key={award.id}
              accessibilityRole="button"
              accessibilityLabel={words.join(". ")}
              accessibilityHint="Opens this achievement"
              onPress={() => router.push({ pathname: "/achievement/[id]", params: { id: award.id, kind } })}
              style={({ pressed }) => [beside ? styles.beside : { width: alone ? undefined : print, gap: space.inset }, pressed && { opacity: state.pressedOpacity }]}
            >
              {artwork ? <PrintReveal id={award.id} artwork={artwork} width={print} words={wordsOn(award)} seen={seen} order={k} /> : null}
              <View style={beside ? styles.words : styles.below}>
                <T variant={alone ? "sign" : "heading"}>{def.name}</T>
                <T variant="small" tone="textSecondary">
                  {def.description}
                </T>
                {kind === "squad" && squad ? (
                  <T variant="small" tone="accent">
                    {`For ${squad}`}
                  </T>
                ) : null}
              </View>
            </PressScale>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.inset },
  prints: { flexDirection: "row", flexWrap: "wrap", gap: space.md, rowGap: space.lg },
  beside: { flexDirection: "row", alignItems: "center", gap: space.md, flex: 1 },
  words: { flex: 1, gap: space.xs },
  below: { gap: space.xxs },
});
