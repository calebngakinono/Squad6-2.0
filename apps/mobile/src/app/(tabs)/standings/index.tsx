import { periodById, periodTitle, seasonTypeOf } from "@squad-six/shared";
import { router } from "expo-router";
import { useState } from "react";
import { RefreshControl, StyleSheet, useWindowDimensions, View } from "react-native";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { IconButton } from "@/components/icon-button";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { PictureHeader, usePictureHeader } from "@/components/picture-header";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { SectionLink } from "@/components/section-link";
import { ShowMoreRow } from "@/components/show-more-row";
import { Summit } from "@/components/summit";
import { ledgesOf } from "@/components/summit-line";
import { loadSquadHome } from "@/features/squads/api";
import { loadMyAthletePlace, loadMyStandingsPlace } from "@/features/standings/api";
import { BoardTitle } from "@/features/standings/board-title";
import { MyPlace } from "@/features/standings/my-place";
import { BoardRow, Break } from "@/features/standings/rows";
import { useBoard } from "@/features/standings/use-board";
import { boardOf, choiceOf, excerpt, periodOf, periodOptions, placedBy, raceOf, statusOf, whyUnranked, type Board } from "@/features/standings/view";
import { part } from "@/lib/page-parts";
import { useSession } from "@/lib/session";
import { useTabChoice } from "@/lib/tab-link";
import { usePage } from "@/lib/use-page";
import { Field, useTheme } from "@/theme/theme";
import { layout, palette, size, space } from "@/theme/tokens";

/** Rows under the summit before "Show all", and squads without a place. Where I am always shows. */
const FIRST = 5;

const partsOf = (userId: string) => ({
  squads: part("your city", loadMyStandingsPlace()),
  people: part("your city", loadMyAthletePlace()),
  home: part("your squad", loadSquadHome(userId)),
});

export default function StandingsScreen() {
  const { session } = useSession();
  return session ? <Standings key={session.user.id} userId={session.user.id} /> : null;
}

// The Standings tab: the top three on a summit in the season they earned their points in, then my own place, then everybody else.
// Four seasons a year and every month (2026-12-17). Squads are ranked by their season's home city, athletes by their own.
function Standings({ userId }: { userId: string }) {
  const { color } = useTheme();
  const { fontScale } = useWindowDimensions();
  const { top, closed, named, field, onWords, onPicture, onScroll } = usePictureHeader();
  const { data: mine, today, refresh, refreshing } = usePage(userId, partsOf);
  // A link (Home's season, my squad's place) opens what it names, whatever was picked here last.
  const [asked, pick] = useTabChoice(({ period, board, scope }) => ({ period, board, scope }));
  const choice = choiceOf(asked.period, today);
  const periods = periodOptions(today, choice);
  const picked = mine ? boardOf(asked, { squads: mine.squads, people: mine.people, inSquad: mine.home?.kind === "in-squad" }) : null;
  const board: Board = picked?.board ?? (asked.board === "people" ? "people" : "squads");
  const { data, failed, read, add, adding } = useBoard(picked?.scope ? { board, scope: picked.scope, period: choice } : null, today);
  const rows = data?.rows ?? [];
  const chosen = picked && placedBy(picked, rows);
  // The board that is shown in full. Another one starts short again.
  const [full, setFull] = useState<string | null>(null);
  const shown = [board, chosen?.scope, choice].join();
  const all = full === shown;

  const squads = board === "squads";
  const noun = squads ? "squads" : "athletes";
  const area = chosen?.area ?? "";
  // The server's own day decides which month and season it is.
  const id = rows[0] ? rows[0].period_id : (periodOf(choice, today)?.id ?? null);
  const period = id ? periodById(id) : null;
  const title = period ? periodTitle(period) : "All time";
  const { competition = null } = data ?? {};
  const over = competition ? competition.status === "closing" || competition.status === "final" : !!period && today > period.endsOn;
  const practice = competition?.ranked === false;

  const ranked = rows.filter((row) => row.rank !== null);
  const total = rows[0]?.total_ranked ?? 0;
  const race = raceOf(rows, over);
  // Large words don't fit on the ledges. The table then has everybody. Otherwise it goes on after them, and after me if I am next.
  const top3 = ledgesOf(ranked).filter((ledge) => ledge.row).length;
  const from = fontScale > layout.largeText ? 0 : ranked[top3]?.is_me ? top3 + 1 : top3;
  const table = excerpt(ranked, { from, count: FIRST, all, read: data?.read ?? 0 });
  const more = table.filter((row) => row !== "break").length < total - from;
  const me = rows.find((row) => row.is_me);
  const why = me && !race ? whyUnranked(me, over && period ? period.name : null) : null;
  const waiting = squads ? rows.filter((row) => row.rank === null && !row.is_me) : [];

  const problem = mine?.error ? { message: mine.error, offline: mine.offline } : failed;
  const retry = () => void Promise.all([refresh(), read()]);
  // The same place there, unless it is my squad's own board.
  const scope = chosen?.scope === "country" ? "country" : "city";
  const hall = () => router.push({ pathname: "/hall-of-fame", params: { board, scope } });
  // A month has its awards and a season its champions. A month for practice has none.
  const awarded = competition?.kind === "month" && !!competition.titles;
  const awards = () => router.push({ pathname: "/monthly-awards", params: { scope, month: competition?.id } });
  const open = (subject: string) => router.push(squads ? { pathname: "/squad-page/[id]", params: { id: subject } } : { pathname: "/athlete/[id]", params: { id: subject } });

  return (
    <Screen
      header="picture"
      aboveTabBar
      onScroll={onScroll}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={retry} tintColor={palette.field.accent} progressViewOffset={top} />}
    >
      <PictureHeader
        closed={closed}
        field={field}
        title={named ? title : ""}
        headerRight={() => (
          <Field on={field}>
            {awarded ? <IconButton icon="medal" label="Monthly awards" onPress={awards} /> : <IconButton icon="cup" label="Hall of Fame" onPress={hall} />}
          </Field>
        )}
      />
      <View onLayout={onPicture} style={styles.wide}>
        <Summit
          season={seasonTypeOf(period?.startsOn ?? today)}
          light={!period ? "stars" : period.kind === "season" ? "sun" : "moon"}
          rows={data ? ranked : chosen && !chosen.scope && !mine?.error ? [] : null}
          squads={squads}
          cities={chosen?.scope === "country"}
          open={!!chosen?.scope && !over}
          onOpen={open}
          header={top}
          onWords={onWords}
        >
          <BoardTitle
            title={title}
            status={competition ? statusOf(competition) : period ? null : "Every point since the start"}
            period={{ value: choice, options: periods, onChange: (next) => pick({ ...asked, period: next }) }}
            place={chosen?.scope ? { value: chosen.scope, options: chosen.places, onChange: (scope) => pick({ ...asked, scope }) } : null}
            board={board}
            onBoard={(next) => pick({ ...asked, board: next })}
          />
        </Summit>
      </View>

      {problem ? <Notice message={problem.message} tone={problem.offline ? "info" : "danger"} action={{ label: "Try again", onPress: retry }} /> : null}
      {competition?.points_paused && !over ? <Notice tone="info" message="Points are paused right now. Workouts are saved, and their points will be decided later." /> : null}
      {chosen && !chosen.scope && !mine?.error ? (
        <Notice
          tone="accent"
          message={squads ? "Squads are ranked in their city and country. Join one, or set your own city to see who is ahead there." : "Athletes are ranked in their city and country. Set yours to take your place."}
          action={{ label: "Set your city", onPress: () => router.push("/settings") }}
        />
      ) : null}
      {!data && !problem && (!chosen || chosen.scope) ? <Loading label="Loading standings" /> : null}

      {data && total === 0 ? (
        <View style={styles.text}>
          <T variant="heading">{over && period ? `Nobody was ranked in ${period.name}` : "Every place is still open"}</T>
          {over ? null : (
            <T tone="textSecondary">
              {squads ? `No squad in ${area} is ranked yet. Four athletes and one counted workout are enough to lead.` : `Nobody in ${area} has points yet. One counted workout is enough to lead.`}
            </T>
          )}
        </View>
      ) : null}
      {race ? <MyPlace race={race} squads={squads} onOpen={open} among={`of ${total.toLocaleString("en-US")} ${chosen?.scope === "squad" ? `in ${area}` : `${total === 1 ? noun.slice(0, -1) : noun} in ${area}`}`} /> : null}
      {/* On an empty board the words above say the same to an athlete. */}
      {me && why && (squads || total > 0 || over) ? (
        <View>
          <BoardRow row={me} squads={squads} note={why} onOpen={open} />
        </View>
      ) : null}

      {table.length > 0 ? (
        <View>
          <SectionHeader title={from > 0 ? `The rest of ${area}` : `${squads ? "Squads" : "Athletes"} in ${area}`} />
          {table.map((row, i) => (row === "break" ? <Break key={`break ${i}`} /> : <BoardRow key={row.subject_id} row={row} squads={squads} city={chosen?.scope === "country"} onOpen={open} />))}
          {all && ranked.length < total ? (
            <Button label={`Load more ${noun}`} variant="secondary" busy={adding} onPress={() => void add()} />
          ) : all || more ? (
            <ShowMoreRow expanded={all} total={total} noun={noun} divider={false} onToggle={() => setFull(all ? null : shown)} />
          ) : null}
        </View>
      ) : null}

      {waiting.length > 0 ? (
        <View>
          <SectionHeader title={over ? "Not ranked" : "Not ranked yet"} />
          {waiting.slice(0, FIRST).map((row) => (
            <BoardRow key={row.subject_id} row={row} squads note={whyUnranked(row, over && period ? period.name : null)} onOpen={open} />
          ))}
        </View>
      ) : null}

      {/* Not before the rows, which would push it down. */}
      {data || problem || (chosen && !chosen.scope) ? (
        <>
          <View>
            {awarded ? <SectionLink title="Monthly awards" leading={<Icon name="medal" size={size.icon.action} color={color.achievement} />} hint="What was won in this month, or still is to be won" onPress={awards} /> : null}
            <SectionLink title="Hall of Fame" leading={<Icon name="cup" size={size.icon.action} color={color.achievement} />} hint="The champions of every season" onPress={hall} />
          </View>
          <T variant="small" tone="textMuted">
            {[
              practice && `This ${competition.kind} is for practice. Points count as always, but it has no titles and never becomes official.`,
              squads && "A squad competes with the points its athletes earn together. It needs four athletes to be ranked.",
              "Points come from counted workouts and challenges. Whoever has the same number shares the place.",
              period && "Every month and every season starts from zero.",
            ]
              .filter(Boolean)
              .join(" ")}
          </T>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // From edge to edge of the page.
  wide: { marginHorizontal: -layout.gutter },
  text: { gap: space.xs },
});
