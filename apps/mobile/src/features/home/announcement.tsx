import type { CompetitionPeriod } from "@squad-six/shared";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { CupCard } from "@/components/cup-card";
import { Icon } from "@/components/icon";
import { PressScale } from "@/components/press-scale";
import { Print } from "@/components/print";
import { T } from "@/components/screen-text";
import type { Award } from "@/features/achievements/api";
import { useIsNew } from "@/features/achievements/opened";
import { LookBack } from "@/features/recaps/look-back";
import type { Recap } from "@/features/recaps/view";
import { artworkFor, cupOf } from "@/theme/prints";
import { useTheme } from "@/theme/theme";
import { size, space, state } from "@/theme/tokens";
import { newsOf, newsWords, type News } from "./news";

/** Width of the print beside the words. */
const PRINT = 56;

function open(news: News) {
  if (news.kind === "season") return router.push({ pathname: "/recap", params: { season: news.recap.period_id } });
  if (news.kind === "decided") return router.push(news.period.kind === "season" ? "/hall-of-fame" : { pathname: "/monthly-awards", params: { month: news.period.id } });
  if (news.kind === "awards" && news.awards.length > 1) return router.push({ pathname: "/cabinet/[id]", params: { id: news.owner.id, kind: news.owner.kind } });
  const { award, owner } = news.kind === "title" ? news.award : news.awards[0];
  router.push({ pathname: "/achievement/[id]", params: { id: award.id, kind: owner.kind } });
}

const artworksOf = (news: Extract<News, { kind: "awards" | "decided" }>) =>
  news.kind === "awards"
    ? news.awards.slice(0, 2).map(({ award, def }) => artworkFor(def.artwork, award.period_id))
    : [artworkFor(news.period.kind === "season" ? "trophy:squad-city-1" : "award:squad-of-the-month", news.period.id)];

type Props = { awards: readonly Award[]; recap: Recap | null; periods: readonly CompetitionPeriod[]; squad: string | null };

// What Home has to announce, one thing at a time: a title in front of its season, another award that waits to be opened as the first
// proof it still is, a season of mine that is over, or a season or a month that was decided. It is gone as soon as somebody has
// looked, and after two weeks in any case.
export function Announcement({ awards, recap, periods, squad }: Props) {
  const { color } = useTheme();
  const isNew = useIsNew();
  const news = newsOf({ awards, recap, periods, isNew });
  if (!news) return null;
  const { title, line } = newsWords(news, squad);
  if (news.kind === "title") {
    const { award, def, owner } = news.award;
    const cup = cupOf(def.artwork);
    return cup && award.period_id ? <CupCard season={award.period_id} cup={cup.name} title={title} line={line} action={owner.kind === "squad" ? "Open the squad’s cup" : "Open your cup"} onPress={() => open(news)} /> : null;
  }
  if (news.kind === "season") return <LookBack recap={news.recap} title={title} line={line} action="Look back on it" onPress={() => open(news)} />;
  const waiting = news.kind === "awards";
  const [front, behind] = artworksOf(news);
  return (
    <PressScale accessibilityRole="button" accessibilityLabel={`${title}. ${line}`} onPress={() => open(news)} style={({ pressed }) => [styles.row, pressed && { opacity: state.pressedOpacity }]}>
      <View style={behind && styles.two}>
        {behind ? <Print artwork={behind} width={PRINT} inked={0} style={styles.behind} /> : null}
        {front ? <Print artwork={front} width={PRINT} inked={waiting ? 0 : 1} /> : null}
      </View>
      <View style={styles.words}>
        <T variant="heading">{title}</T>
        <T variant="small" tone={waiting ? "accent" : "textSecondary"}>
          {line}
        </T>
      </View>
      <Icon name="chevron.right" size={size.icon.detail} color={color.textMuted} />
    </PressScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.md },
  // The second one looks out from under the first.
  two: { paddingRight: space.sm, paddingTop: space.xs },
  behind: { position: "absolute", right: 0, top: 0, opacity: 0.6 },
  words: { flex: 1, gap: space.xxs },
});
