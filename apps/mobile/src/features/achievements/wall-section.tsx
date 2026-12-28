import { router } from "expo-router";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { PressScale } from "@/components/press-scale";
import { Print } from "@/components/print";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { artworkFor, wordsOn } from "@/theme/prints";
import { layout, space, state } from "@/theme/tokens";
import type { CabinetOwner } from "./api";
import { useIsNew } from "./opened";
import { describe } from "./record";
import { lineOf, spokenLine, type Place, type Section } from "./wall";

/** Between two prints. */
const GAP = space.inset;
/** A phone has three beside each other, or two in large text. Where there is more room, they get no wider than this. */
const LARGEST = 140;

type Props = Section & {
  of: CabinetOwner["kind"];
  /** Mine, or my squad's: a new one waits as a first proof. */
  mine: boolean;
  /** The one I show next to my name. */
  featured: string | null;
};

// One row of kinds on the wall of a trophy cabinet, such as every number of workouts there is a print for. What isn't earned yet
// hangs there as a first proof, and the next one has its colors as far as I have come.
export function WallSection({ title, places, ...rest }: Props) {
  const { width, fontScale } = useWindowDimensions();
  const room = Math.min(width, layout.maxWidth) - 2 * layout.gutter;
  const large = fontScale > layout.largeText;
  const columns = Math.max(large ? 2 : 3, Math.floor((room + GAP) / (LARGEST + GAP)));
  const print = Math.floor((room - (columns - 1) * GAP) / columns);
  return (
    <View style={styles.section}>
      <SectionHeader title={title} />
      <View style={styles.wall}>
        {places.map((place) => (
          <Hanging key={place.def.key} place={place} width={print} alone={places.length === 1 && !large} {...rest} />
        ))}
      </View>
    </View>
  );
}

type HangingProps = Pick<Props, "of" | "mine" | "featured"> & { place: Place; width: number; /** The only one of its row: its words stand beside it. */ alone: boolean };

function Hanging({ place, width, alone, of, mine, featured }: HangingProps) {
  const isNew = useIsNew();
  const { def, awards, toward } = place;
  const [latest] = awards;
  const waiting = mine && !!latest && isNew(latest);
  const beside = !!featured && awards.some(({ id }) => id === featured);
  const artwork = artworkFor(def.artwork, latest?.period_id);
  const line = waiting ? "New" : beside ? "Next to your name" : lineOf(place);
  const inked = latest && !waiting ? 1 : toward && !latest ? toward.done / toward.total : 0;
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={[def.name, waiting ? "New" : spokenLine(place), beside && "Next to your name"].filter(Boolean).join(". ")}
      accessibilityHint="Opens this achievement"
      onPress={() => router.push({ pathname: "/achievement/[id]", params: { id: latest?.id ?? def.key, kind: of } })}
      style={({ pressed }) => [alone ? styles.alone : { width }, pressed && { opacity: state.pressedOpacity }]}
    >
      <View>
        {artwork && awards.length > 1 ? <Print artwork={artwork} width={width} style={styles.under} /> : null}
        {artwork ? <Print artwork={artwork} width={width} inked={inked} words={latest && !waiting ? wordsOn(latest) : null} /> : null}
      </View>
      <View style={alone ? styles.beside : styles.below}>
        <T variant={alone ? "heading" : "label"} tone={latest || toward ? "text" : "textMuted"}>
          {def.name}
        </T>
        {alone ? (
          <T variant="small" tone="textSecondary">
            {describe(def, mine && of === "athlete")}
          </T>
        ) : null}
        {line ? (
          <T variant="caption" tone={waiting || beside ? "accent" : "textMuted"} numeric>
            {line}
          </T>
        ) : null}
      </View>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  section: { gap: layout.headingGap },
  wall: { flexDirection: "row", flexWrap: "wrap", columnGap: GAP, rowGap: space.lg },
  below: { gap: space.xxs, paddingTop: space.sm },
  alone: { flex: 1, flexDirection: "row", alignItems: "center", gap: space.md },
  beside: { flex: 1, gap: space.xs },
  // Earned more than once: the one before looks out from under it.
  under: { position: "absolute", left: 0, top: 0, opacity: 0.6, transform: [{ translateX: 5 }, { translateY: -5 }] },
});
