import { awardPeriod, awardPlace, unbroken } from "@squad-six/shared";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, StyleSheet, useWindowDimensions, View } from "react-native";
import { PressScale } from "@/components/press-scale";
import { Print } from "@/components/print";
import { SectionHeader } from "@/components/section-header";
import { SectionLink } from "@/components/section-link";
import { T } from "@/components/screen-text";
import { artworkFor, wordsOn } from "@/theme/prints";
import { useTheme } from "@/theme/theme";
import { layout, radius, space, state } from "@/theme/tokens";
import { loadCabinet, type CabinetOwner } from "./api";
import { useIsNew } from "./opened";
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
  owner: CabinetOwner;
  /** My own, or my squad's: a new one waits here as a first proof until it is opened. */
  mine: boolean;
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

// A trophy cabinet on somebody's page: everything earned as the prints they are, on a shelf that runs past the edge of the page.
// What is new comes first, then the best kinds. Its title opens the whole cabinet (app/cabinet/[id].tsx).
export function TrophyCabinet({ owner: { kind, id }, mine, cabinet, failed = false, title = "Trophy cabinet", emptyText, featuredId }: Props) {
  const { color } = useTheme();
  const width = useWindowDimensions().fontScale > layout.largeText ? WIDE : PRINT;
  const waits = useIsNew();
  // What was new while the page is up keeps its place at the front, also once it has been opened.
  const [first, setFirst] = useState<ReadonlySet<string>>(new Set());
  const more = mine && cabinet ? cabinet.earned.filter((award) => waits(award) && !first.has(award.id)) : [];
  if (more.length > 0) setFirst(new Set([...first, ...more.map(({ id }) => id)]));
  if (failed && !cabinet) return null;
  const shelf = cabinet ? shelfOf(cabinet, first) : [];
  const all = () => router.push({ pathname: "/cabinet/[id]", params: { id, kind } });
  return (
    <View style={styles.cabinet}>
      {shelf.length > 0 || mine ? <SectionLink title={title} value={shelf.length > 0 ? `${shelf.length} earned` : undefined} onPress={all} /> : <SectionHeader title={title} />}
      {cabinet && shelf.length === 0 && emptyText ? (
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
            const waiting = mine && waits(award);
            const beside = award.id === featuredId;
            const when = awardPeriod(award) ?? earnedDate(award.earned_at);
            const place = awardPlace(award);
            return (
              <PressScale
                accessibilityRole="button"
                accessibilityLabel={[def.name, waiting ? "New" : place ? `${when}, ${place}` : when, beside && "Shown next to your name"].filter(Boolean).join(". ")}
                accessibilityHint="Opens this achievement"
                onPress={() => router.push({ pathname: "/achievement/[id]", params: { id: award.id, kind } })}
                style={({ pressed }) => [{ width }, pressed && { opacity: state.pressedOpacity }]}
              >
                {artwork ? <Print artwork={artwork} width={width} inked={waiting ? 0 : 1} words={waiting ? null : wordsOn(award)} /> : <View style={[styles.blank, { backgroundColor: color.surface }]} />}
                <View style={styles.words}>
                  <T variant="label">{unbroken(def.name)}</T>
                  <T variant="caption" tone={waiting || beside ? "accent" : "textMuted"}>
                    {waiting ? "New" : beside ? "Next to your name" : underPrint(award)}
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
