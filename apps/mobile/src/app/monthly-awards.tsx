import { joinParts, periodById, seasonTypeOf } from "@squad-six/shared";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { RefreshControl, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { Button } from "@/components/button";
import { Loading } from "@/components/loading";
import { Moonrise } from "@/components/moonrise";
import { Notice } from "@/components/notice";
import { PictureHeader, usePictureHeader } from "@/components/picture-header";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { SectionLink } from "@/components/section-link";
import { Face } from "@/features/achievements/face";
import { decidedMonth, earlierOf, fullMonthOf, monthName, monthsOf, nextAwards, openWords, placesOf, readArea, winnersOf, wonWith, type Area, type Won } from "@/features/achievements/month";
import { AwardRow, GoalRow, MonthRow, winnerName } from "@/features/achievements/month-rows";
import { setOpened } from "@/features/achievements/opened";
import { useMonths } from "@/features/achievements/use-months";
import { BoardTitle } from "@/features/standings/board-title";
import { comingOf } from "@/features/standings/hall";
import { useSession } from "@/lib/session";
import { openTab } from "@/lib/tab-link";
import { layout, motion, palette, space } from "@/theme/tokens";

/** So many months before. The others are in the title's menu. */
const EARLIER = 6;

type Link = {
  /** "2026-11". Without one it is the last month with awards. */
  month?: string;
  /** My "city" or my "country". */
  scope?: string;
  /** Another place, where an award was won: "city:5419384". */
  place?: string;
};

export default function MonthlyAwardsScreen() {
  const { session } = useSession();
  const link = useLocalSearchParams<Link>();
  return session ? <MonthlyAwards key={session.user.id} userId={session.user.id} link={link} /> : null;
}

// A month's awards: the squad and the athlete of the month under its moon, then the others with their prints, what my own squad
// did, and the months before. The server gives them eight days after a month's end. Until then the page says what there is to win.
// A month of practice has no awards.
function MonthlyAwards({ userId, link }: { userId: string; link: Link }) {
  const given = readArea(link.place);
  const [asked, pick] = useState<{ month?: string; place?: Area }>({ month: link.month, place: given ?? undefined });
  const { top, closed, named, field, onWords, onPicture, onScroll } = usePictureHeader();
  const large = useWindowDimensions().fontScale > layout.largeText;
  const { data, today, refresh, refreshing } = useMonths(userId, given, link.month);

  const all = data?.awards ?? [];
  const places = data ? placesOf(data.place, given, all) : [];
  const scope = link.scope === "country" ? "country" : "city";
  const place = (places.find(({ value }) => value === asked.place) ?? places.find(({ value }) => value.startsWith(scope)) ?? places[0])?.value ?? null;
  // The standings only have my own city and country.
  const own = placesOf(data?.place ?? null, null, []).some(({ value }) => value === place);
  const next = comingOf([...(data?.last ?? []), ...(data?.now ?? [])], "month");
  /** The month whose awards are given next, if it has any. */
  const open = next?.titles ? next.id : null;
  const months = monthsOf(all, place, asked.month, open);
  const month = months.find((id) => id === asked.month) ?? (data?.awards ? (months.find((id) => id !== open) ?? open) : decidedMonth(today));
  const { standing, rest } = winnersOf(all, place, month ?? "");
  const squadId = data?.team?.squadId;
  const mine = ({ owner }: Won) => owner.id === userId || owner.id === squadId;
  const full = month && data?.team ? fullMonthOf(data.team.full, month, userId) : [];
  const earlier = month ? earlierOf(all, place, month).slice(0, EARLIER) : [];
  const goals = month && month === open ? (data?.goals ?? []) : [];
  const coming = month !== open ? nextAwards(next) : null;
  const found = standing.length + rest.length > 0;
  const nobody = data && !found && (data.awards || !data.error) ? openWords(next, { month: asked.month === month ? month : null, home: !!place }) : null;

  // Whoever has seen a month's awards doesn't need Home to tell them.
  useEffect(() => {
    if (found && month) setOpened(month);
  }, [found, month]);

  const onAward = ({ award, owner: { kind } }: Won) => router.push({ pathname: "/achievement/[id]", params: { id: award.id, kind } });
  // One month after the other would pile up behind the page.
  const onMonth = (id: string) => router.replace({ pathname: "/monthly-awards", params: { month: id, ...(place && { place }) } });
  const standings = (period: string) => openTab(`/standings?period=${period}${own ? `&scope=${place!.split(":")[0]}` : ""}`);
  const title = month ? monthName(month) : "Monthly awards";

  return (
    <Screen header="picture" onScroll={onScroll} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={palette.field.accent} progressViewOffset={top} />}>
      <PictureHeader closed={closed} field={field} title={named ? (month ? `${title} awards` : title) : ""} />
      <View onLayout={onPicture} style={styles.wide}>
        <Moonrise
          season={seasonTypeOf(month ? periodById(month).startsOn : (next?.starts_on ?? today))}
          winners={
            data
              ? standing.map((won) => ({
                  id: won.award.id,
                  face: (size, ring) => <Face owner={won.owner} name={won.winner} size={size} mine={mine(won)} ring={ring} />,
                  award: won.def.name,
                  name: winnerName(won, mine(won)),
                  mine: mine(won) ? (won.owner.kind === "squad" ? "your squad" : "you") : null,
                  line: wonWith(won.award),
                  onPress: () => onAward(won),
                }))
              : null
          }
          header={top}
          onWords={onWords}
        >
          <BoardTitle
            title={title}
            status={month ? joinParts("Monthly awards", month.slice(0, 4)) : undefined}
            period={month && months.length > 1 ? { value: month, options: months.map((id) => ({ value: id, label: periodById(id).name })), onChange: (to) => pick({ ...asked, month: to }) } : undefined}
            place={place ? { value: place, options: places, onChange: (to) => pick({ ...asked, place: to }) } : null}
          />
        </Moonrise>
      </View>

      {data ? null : <Loading label="Loading the awards" />}
      {data?.error ? <Notice message={data.error} tone={data.offline ? "info" : "danger"} action={{ label: "Try again", onPress: () => void refresh() }} /> : null}
      {nobody ? (
        <View style={styles.open}>
          <T variant="sign">{nobody.title}</T>
          <T tone="textSecondary">{nobody.line}</T>
        </View>
      ) : null}
      {nobody && !place ? <Button label="Set your city" onPress={() => router.push("/settings")} /> : null}

      {data ? (
        <Animated.View key={`${place} ${month}`} entering={FadeIn.duration(motion.duration.base)} style={styles.rest}>
          {found && (large || rest.length > 0) ? (
            <View style={styles.rows}>
              {(large ? [...standing, ...rest] : rest).map((won) => (
                <AwardRow key={won.award.id} of={won} mine={mine(won)} line={wonWith(won.award)} onPress={() => onAward(won)} />
              ))}
            </View>
          ) : null}
          {[true, false].map((contested) => {
            const these = goals.filter(({ exclusive }) => exclusive === contested);
            return month && these.length > 0 ? (
              <View key={String(contested)} style={styles.section}>
                {contested ? null : <SectionHeader title="For everyone who does it" />}
                {these.map((def) => (
                  <GoalRow key={def.key} def={def} month={month} onPress={() => router.push({ pathname: "/achievement/[id]", params: { id: def.key, kind: def.subject } })} />
                ))}
              </View>
            ) : null;
          })}
          {full.length > 0 ? (
            <View style={styles.section}>
              <SectionHeader title={squadId ? "In your squad" : "Your own month"} />
              {full.map(({ opens, who, line }) => (
                <AwardRow key={opens.award.id} of={opens} mine={mine(opens)} who={who} line={line} face={false} onPress={() => onAward(opens)} />
              ))}
            </View>
          ) : null}
          <View>
            {month && own && (found || month === open) ? <SectionLink title={found ? "Final standings" : "Standings"} value={monthName(month)} onPress={() => standings(month)} /> : null}
            {coming && open ? <SectionLink title={coming.title} value={coming.value} hint="What there is to win" onPress={() => onMonth(open)} /> : null}
          </View>
          {earlier.length > 0 ? (
            <View>
              <SectionHeader title="Earlier months" />
              {earlier.map((one, i) => (
                <MonthRow key={one.id} month={one} mine={mine} divider={i < earlier.length - 1} onPress={() => onMonth(one.id)} />
              ))}
            </View>
          ) : null}
        </Animated.View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  wide: { marginHorizontal: -layout.gutter },
  open: { gap: space.sm },
  rest: { gap: layout.sectionGap },
  rows: { gap: space.md },
  section: { gap: space.md },
});
