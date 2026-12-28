import { statOf, type AchievementDefinition, type Toward } from "@squad-six/shared";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { CupStand, LIT } from "@/components/cup-stand";
import { EmptyState } from "@/components/empty-state";
import { Facts } from "@/components/facts";
import { IconButton } from "@/components/icon-button";
import { ListRow } from "@/components/list-row";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { PictureHeader, plainHeader, usePictureHeader } from "@/components/picture-header";
import { Plaque, PLAQUE_FACE } from "@/components/plaque";
import { Print } from "@/components/print";
import { PrintReveal } from "@/components/print-reveal";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionLink } from "@/components/section-link";
import type { Award } from "@/features/achievements/api";
import { boardOf, InYourSquad, NextOne, NextToMyName, OtherTimes, Section } from "@/features/achievements/around";
import { Face, openOwner } from "@/features/achievements/face";
import { areaOf } from "@/features/achievements/month";
import { isNew, setOpened } from "@/features/achievements/opened";
import { cardOf, describe, factsOf, plaqueOf, soFar, tieOf, whenOf } from "@/features/achievements/record";
import { openShareAchievement } from "@/features/achievements/share";
import { useAchievement } from "@/features/achievements/use-achievement";
import { LatestWorkouts } from "@/features/history/latest-workouts";
import { pointsOf } from "@/features/standings/hall";
import { haptic } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { openTab } from "@/lib/tab-link";
import { useArrived } from "@/lib/use-arrived";
import { artworkFor, cupOf, wordsOn } from "@/theme/prints";
import { Field, useTheme } from "@/theme/theme";
import { layout, motion, size, space } from "@/theme/tokens";

export default function AchievementScreen() {
  const { id, kind } = useLocalSearchParams<{ id: string; kind?: string }>();
  const { session } = useSession();
  return session ? <Achievement key={id} id={id} kind={kind === "squad" ? "squad" : "athlete"} userId={session.user.id} /> : null;
}

// One achievement: its print, when it was earned and what goes with it. A title stands in the season it was won in, as its cup on
// the rock of the Hall of Fame. All of it is the server's record. One that isn't earned yet has its colors as far as I have come.
function Achievement({ id, kind, userId }: { id: string; kind: "athlete" | "squad"; userId: string }) {
  const t = useTheme();
  const { subject, around, failed, reload, setFeatured } = useAchievement(kind, id, userId);
  const problem = failed ? <Notice message={failed.message} tone={failed.offline ? "info" : "danger"} action={{ label: "Try again", onPress: reload }} /> : null;
  if (!subject) {
    return (
      <Screen header>
        <Stack.Screen options={{ ...plainHeader(t), headerShown: true, title: "" }} />
        {problem ?? (subject === null ? null : <Loading label="Loading achievement" fill />)}
        {subject === null ? <EmptyState title="This achievement isn’t here" message="It may be hidden by whoever earned it." action={{ label: "Back", onPress: () => router.back() }} /> : null}
      </Screen>
    );
  }

  const rest = around ? (
    // All at once, so nothing moves while it is read.
    <Animated.View entering={FadeIn.duration(motion.duration.base)} style={styles.rest}>
      {around.workout ? (
        <Section title={kind === "squad" ? "Your workout made it" : "The workout that earned it"}>
          <LatestWorkouts workouts={[around.workout]} />
        </Section>
      ) : null}
      {subject.kind === "award" && around.featured !== undefined ? <NextToMyName award={subject.award} userId={userId} name={around.name ?? null} featured={around.featured} onChange={setFeatured} /> : null}
      {subject.kind === "award" && around.others ? <OtherTimes all={around.others} def={subject.award.def} of={kind} /> : null}
      {around.next ? <NextOne next={around.next} of={kind} /> : null}
      {around.holders ? <InYourSquad all={around.holders} me={userId} too={subject.kind === "award"} /> : null}
      {subject.kind === "award" ? <Results of={subject.award} mine={subject.mine} /> : null}
    </Animated.View>
  ) : null;

  if (subject.kind === "goal") return <Goal def={subject.def} toward={subject.toward} rest={rest} problem={problem} />;
  const { award, mine } = subject;
  const Page = award.def.kind === "championship" ? Title : Earned;
  const name = around?.name ?? null;
  // Its picture says whose it is, and an artwork this version doesn't have yet makes none.
  const share = mine && name && artworkFor(award.def.artwork, award.award.period_id) ? () => openShareAchievement({ card: cardOf(award, name), name }) : undefined;
  return <Page of={award} mine={mine} name={name} share={share} rest={rest} problem={problem} />;
}

type PageProps = { rest: ReactNode; problem: ReactNode };
type AwardProps = PageProps & { of: Award; mine: boolean; /** Whose it is, once that is known. */ name: string | null; share?: () => void };

/** The way out for one of mine, at the right of the header. `field`: whether that stands on the picture's navy. */
const shareButton = (share: (() => void) | undefined, field: boolean) =>
  share &&
  (() => (
    <Field on={field}>
      <IconButton icon="square.and.arrow.up" label="Share this achievement" onPress={share} />
    </Field>
  ));

type PrintPageProps = { name: string; print: (width: number) => ReactNode; /** Right under its name. */ line: string | null; share?: () => void; children: ReactNode };

/** A print as wide as the page, its label, and what goes with it. */
function PrintPage({ name, print, line, share, children }: PrintPageProps) {
  const { width } = useWindowDimensions();
  const { top, closed, named, onWords, onScroll } = usePictureHeader(space.xs);
  return (
    <Screen header="picture" onScroll={onScroll}>
      <PictureHeader closed={closed} field={false} title={named ? name : ""} headerRight={shareButton(share, false)} />
      <View style={{ paddingTop: top + space.xs }}>{print(Math.min(width - 2 * layout.gutter, WIDEST))}</View>
      <View onLayout={onWords} style={styles.label}>
        <T variant="sign" accessibilityRole="header">
          {name}
        </T>
        {line ? (
          <T variant="headline" numeric>
            {line}
          </T>
        ) : null}
      </View>
      {children}
    </Screen>
  );
}

function Earned({ of, mine, name, share, rest, problem }: AwardProps) {
  const { award, def } = of;
  // Asked once: it counts as opened as soon as its colors begin to come in.
  const [fresh] = useState(() => mine && isNew(award));
  const arrived = useArrived();
  const artwork = artworkFor(def.artwork, award.period_id);
  const squads = def.subject === "squad";
  const facts = factsOf(award, squads);
  const words = wordsOn(award);
  return (
    <PrintPage
      name={def.name}
      line={whenOf(award)}
      share={share}
      print={(width) =>
        artwork &&
        (fresh ? <PrintReveal id={award.id} artwork={artwork} width={width} words={words} seen={arrived} onColored={haptic.success} /> : <Print artwork={artwork} width={width} words={words} />)
      }
    >
      <T tone="textSecondary" style={styles.under}>
        {describe(def, mine && !squads)}
      </T>
      {mine && !squads ? null : <Owner of={of} name={name} />}
      {facts.length > 0 ? <Facts facts={facts} arrange="scoreboard" /> : null}
      <Tie of={of} />
      {problem}
      {rest}
    </PrintPage>
  );
}

function Tie({ of: { award, def } }: { of: Award }) {
  const line = tieOf(award, def.subject === "squad");
  return line ? (
    <T variant="small" tone="textSecondary">
      {line}
    </T>
  ) : null;
}

function Goal({ def, toward, rest, problem }: PageProps & { def: AchievementDefinition; toward: Toward | null }) {
  const artwork = artworkFor(def.artwork);
  return (
    <PrintPage name={def.name} line={toward && soFar(toward)} print={(width) => artwork && <Print artwork={artwork} width={width} inked={toward ? toward.done / toward.total : 0} />}>
      <T tone="textSecondary" style={styles.under}>
        {describe(def, true)}
      </T>
      {problem}
      {rest}
    </PrintPage>
  );
}

function Title({ of, mine, name, share, rest, problem }: AwardProps) {
  const { award, def } = of;
  // A new title of mine, or of my squad: the light comes over the cup when it is opened, and that is felt.
  const [fresh] = useState(() => mine && isNew(award));
  useEffect(() => {
    if (!fresh) return;
    setOpened(award.id);
    const lit = setTimeout(haptic.success, LIT);
    return () => clearTimeout(lit);
  }, [fresh, award.id]);
  const { top, closed, named, field, onWords, onPicture, onScroll } = usePictureHeader();
  return (
    <Screen header="picture" onScroll={onScroll}>
      <PictureHeader closed={closed} field={field} title={named ? def.name : ""} headerRight={shareButton(share, field)} />
      <View onLayout={onPicture} style={styles.wide}>
        <CupStand
          season={award.period_id}
          waiting={null}
          cup={cupOf(def.artwork)}
          lit={!fresh}
          header={top}
          onWords={onWords}
          words={
            <>
              <T variant="workoutTitle" accessibilityRole="header">
                {def.name}
              </T>
              <T variant="headline">{whenOf(award)}</T>
            </>
          }
        >
          <Winner of={of} mine={mine} name={name} />
        </CupStand>
      </View>
      <Tie of={of} />
      {problem}
      {rest}
    </Screen>
  );
}

/** Whose it is, where it isn't my own. Its line is there from the start, so nothing moves when the name comes in. */
const Owner = ({ of: { owner }, name }: Pick<AwardProps, "of" | "name">) => (
  <ListRow title={name ?? " "} leading={<Face owner={owner} name={name} size={size.avatar.small} />} onPress={() => openOwner(owner)} />
);

function Winner({ of: { award, def, owner }, mine, name }: Pick<AwardProps, "of" | "mine" | "name">) {
  const points = statOf(award.stats, "points");
  return (
    <View style={styles.winner}>
      <Plaque
        face={<Face owner={owner} name={name} size={PLAQUE_FACE} mine={mine} />}
        name={name}
        mine={mine && (owner.kind === "squad" ? "your squad" : "you")}
        line={plaqueOf(award, def)}
        points={points === null ? null : pointsOf(points)}
        onPress={() => openOwner(owner)}
      />
    </View>
  );
}

/** The board it was won on, which only I can see of my own city, and who else won something then. */
function Results({ of: { award, def }, mine }: { of: Award; mine: boolean }) {
  const { period_id: period, scope } = award;
  if (!period) return null;
  const when = whenOf({ ...award, stats: {} });
  const board = boardOf(def);
  return (
    <View>
      {def.kind === "monthly_award" ? <SectionLink title="Monthly awards" value={when} onPress={() => router.push({ pathname: "/monthly-awards", params: { month: period, place: areaOf(award) ?? undefined } })} /> : null}
      {mine && scope ? <SectionLink title="Final standings" value={when} onPress={() => openTab(`/standings?period=${period}&board=${board}&scope=${scope}`)} /> : null}
      {mine && scope && def.kind === "championship" ? <SectionLink title="Hall of Fame" onPress={() => router.push({ pathname: "/hall-of-fame", params: { board, scope } })} /> : null}
    </View>
  );
}

/** As wide as a print gets, on a phone that is wider. */
const WIDEST = 400;

const styles = StyleSheet.create({
  label: { gap: space.xs },
  // Closer to the name above it than to what comes after.
  under: { marginTop: space.sm - layout.sectionGap },
  rest: { gap: layout.sectionGap },
  wide: { marginHorizontal: -layout.gutter },
  winner: { paddingHorizontal: layout.gutter, paddingBottom: space.md },
});
