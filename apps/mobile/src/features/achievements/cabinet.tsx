import { awardPeriod, awardPlace } from "@squad-six/shared";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, StyleSheet, useWindowDimensions, View } from "react-native";
import { PressScale } from "@/components/press-scale";
import { Print } from "@/components/print";
import { SectionHeader } from "@/components/section-header";
import { T } from "@/components/screen-text";
import { artworkFor, wordsOn } from "@/theme/prints";
import { useTheme } from "@/theme/theme";
import { layout, radius, space } from "@/theme/tokens";
import { loadCabinet, type CabinetOwner } from "./api";
import { earnedDate, shelfOf, underPrint, type Cabinet } from "./shelf";

/** An athlete's or squad's achievements with their definitions, reloaded whenever the screen comes back. */
export function useCabinet({ kind, id }: CabinetOwner): { cabinet: Cabinet | null; failed: boolean } {
  const [cabinet, setCabinet] = useState<Cabinet | null>(null);
  const [failed, setFailed] = useState(false);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      loadCabinet({ kind, id }).then(
        (found) => {
          if (!live) return;
          setCabinet(found);
          setFailed(false);
        },
        () => live && setFailed(true),
      );
      return () => {
        live = false;
      };
    }, [kind, id]),
  );
  return { cabinet, failed };
}

type Props = {
  of: CabinetOwner["kind"];
  cabinet: Cabinet | null;
  failed?: boolean;
  /** "Your trophy cabinet", "Trophy cabinet". */
  title?: string;
  /** What to say when there's nothing (others who hide theirs also show nothing). */
  emptyText?: string;
  /** The achievement shown next to my name, marked on the shelf (my own cabinet only). */
  featuredId?: string | null;
};

/** Width of a print. On every phone the last one in sight is cut off at the edge, so it shows that there are more. */
const PRINT = 124;
/** With large text the words under it need more room. */
const WIDE = 168;

// The trophy cabinet: everything earned as the prints they are, on a shelf that runs past the edge of the page. Best kinds
// first (championships, monthly awards, special, consistency, milestones). Tap one to see how and when it was earned.
export function TrophyCabinet({ of, cabinet, failed = false, title = "Trophy cabinet", emptyText, featuredId }: Props) {
  const { color } = useTheme();
  const width = useWindowDimensions().fontScale > layout.largeText ? WIDE : PRINT;
  if (failed && !cabinet) return null;
  const shelf = cabinet ? shelfOf(cabinet) : [];
  return (
    <View style={styles.cabinet}>
      <SectionHeader title={title} subtitle={shelf.length > 0 ? `${shelf.length} earned` : undefined} />
      {cabinet && shelf.length === 0 ? (
        <T variant="small" tone="textMuted">
          {emptyText}
        </T>
      ) : null}
      {shelf.length > 0 ? (
        <FlatList
          horizontal
          data={shelf}
          keyExtractor={({ award }) => award.id}
          showsHorizontalScrollIndicator={false}
          initialNumToRender={4}
          style={styles.shelf}
          contentContainerStyle={styles.prints}
          renderItem={({ item: { award, def } }) => {
            const artwork = artworkFor(def.artwork, award.period_id);
            const mine = award.id === featuredId;
            const when = awardPeriod(award) ?? earnedDate(award.earned_at);
            const place = awardPlace(award);
            return (
              <PressScale
                accessibilityRole="button"
                accessibilityLabel={`${def.name}. ${place ? `${when}, ${place}` : when}${mine ? ". Shown next to your name" : ""}`}
                onPress={() => router.push({ pathname: "/achievement/[id]", params: { id: award.id, kind: of } })}
                style={{ width }}
              >
                {artwork ? <Print artwork={artwork} width={width} words={wordsOn(award)} /> : <View style={[styles.blank, { backgroundColor: color.surface }]} />}
                <View style={styles.words}>
                  <T variant="label">{def.name}</T>
                  <T variant="caption" tone={mine ? "accent" : "textMuted"}>
                    {mine ? "Next to your name" : underPrint(award)}
                  </T>
                </View>
              </PressScale>
            );
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cabinet: { gap: layout.headingGap },
  // From edge to edge of the page, starting in line with the words above.
  shelf: { marginHorizontal: -layout.gutter },
  prints: { gap: space.inset, paddingHorizontal: layout.gutter },
  words: { gap: space.xxs, paddingTop: space.sm },
  // For an award this version of the app has no print of yet.
  blank: { aspectRatio: 4 / 5, borderRadius: radius.tile, borderCurve: "continuous" },
});
