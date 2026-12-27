import { hasCommitments, weekPlan, type LeaderboardRow, type SquadActivityRow } from "@squad-six/shared";
import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { ListRow } from "@/components/list-row";
import { Notice } from "@/components/notice";
import { Ruled } from "@/components/ruled";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { SectionLink } from "@/components/section-link";
import { ShowMoreRow } from "@/components/show-more-row";
import { SquadPortraits, type Portrait } from "@/components/squad-roster";
import { NextOne } from "@/features/achievements/around";
import { TrophyCabinet } from "@/features/achievements/cabinet";
import type { Cabinet } from "@/features/achievements/shelf";
import { LatestMessage } from "@/features/chat/latest-message";
import { firstName } from "@/features/goals/view";
import { FeedRow } from "@/features/history/feed-row";
import { activityLabel, dayLabel, outcomeLabel } from "@/features/history/view";
import { squadPlace } from "@/features/standings/view";
import { needsToggle, previewRows } from "@/lib/preview";
import { openTab } from "@/lib/tab-link";
import { useTheme } from "@/theme/theme";
import { size, space } from "@/theme/tokens";
import type { MySquad } from "./api";
import type { Commitments } from "./commitments-api";
import { inviteReason, RANKED_AT, SQUAD_MAX } from "./invite";
import { JoinRequests } from "./join-requests";
import { SquadWeek } from "./squad-week";
import { dayOfWeek, squadWeek } from "./today";
import type { Act, SquadData } from "./use-squad";
import { mustRead } from "./view";

/** How many of the squad's workouts show before "Show all". */
const PREVIEW = 4;

type Props = {
  squad: MySquad;
  data: SquadData;
  roster: readonly Portrait[];
  avatars: Record<string, string | null | undefined>;
  userId: string;
  today: string;
  busy: boolean;
  act: Act;
};

// The squad as its members see each other: who wants to join, who has trained today, what was said last, everybody's week, what
// they agreed on and where they stand. Summaries only: no routes, distances or health data are ever shown to teammates.
export function SquadOverview({ squad, data, roster, avatars, userId, today, busy, act }: Props) {
  const { activity, goals, board, commitments, cabinet } = data;
  const alone = squad.members.length === 1;
  // Someone who asked before the last place was taken: there is nothing to approve, so the squad itself comes first.
  const full = squad.members.length >= SQUAD_MAX;
  const requests = <JoinRequests squad={squad} full={full} busy={busy} act={act} />;
  const mine = board?.find((r) => r.is_me && r.subject_id === squad.id);
  const captain = squad.myRole === "captain";
  const agreed = commitments?.commitments;
  const invite = () => router.push("/invite");
  // Somebody who has just started a squad has one thing to do. Later the people come first, and so does whoever waits for a yes.
  const invitation =
    squad.members.length < RANKED_AT ? (
      <View style={styles.invite}>
        <T tone="textSecondary">{inviteReason(squad.name, squad.members.length)}</T>
        <Button label="Invite athletes" variant={alone && squad.requests.length === 0 ? "primary" : "secondary"} onPress={invite} />
      </View>
    ) : null;
  const open = (person: { id: string; mine: boolean }) => (person.mine ? router.push("/profile") : router.push({ pathname: "/athlete/[id]", params: { id: person.id } }));
  return (
    <View style={styles.page}>
      {full ? null : requests}
      {mustRead(squad, agreed, userId) ? (
        <Notice tone="accent" message="Your squad has changed what it agrees on." action={{ label: "Read and agree", onPress: () => router.push("/squad-commitments") }} />
      ) : null}
      <View style={styles.people}>
        {alone ? invitation : null}
        <SquadPortraits members={roster} onMember={open} onOpenSeat={invite} />
        {alone ? null : invitation}
      </View>
      {full && squad.requests.length > 0 ? <Ruled>{requests}</Ruled> : null}
      <Ruled>
        <LatestMessage squad={squad} userId={userId} avatars={avatars} />
      </Ruled>
      {goals && activity ? (
        <Ruled>
          <SquadWeek week={squadWeek(goals, activity, today)} today={dayOfWeek(today)} plan={agreed ? weekPlan(agreed) : null} />
        </Ruled>
      ) : null}
      {commitments && hasCommitments(commitments.commitments, commitments.rules) ? (
        <Ruled>
          <Agreement {...commitments} />
        </Ruled>
      ) : commitments && captain ? (
        <Ruled gap={space.inset}>
          <SectionHeader title="Squad commitments" />
          <T tone="textSecondary">Agree on a week: how often each of you trains, which days you meet, and a few rules of your own.</T>
          <Button label="Set up commitments" variant="secondary" onPress={() => router.push("/edit-commitments")} />
        </Ruled>
      ) : null}
      {activity ? (
        <Ruled>
          <Workouts rows={activity} avatars={avatars} today={today} />
        </Ruled>
      ) : null}
      {cabinet ? (
        <Ruled>
          <Trophies squadId={squad.id} cabinet={cabinet} />
        </Ruled>
      ) : null}
      <Ruled>
        {mine ? <Place row={mine} /> : null}
        <ListRow title="Season recap" subtitle="Your squad’s season in numbers, to share" divider={false} onPress={() => router.push({ pathname: "/recap", params: { kind: "squad" } })} />
      </Ruled>
    </View>
  );
}

/** What the squad agreed on: how often, when and where. Its days stand in the week above, the rest on the page behind it. */
function Agreement({ commitments: c, rules }: Commitments) {
  const own = rules.filter((r) => r.kind === "rule").length;
  const value = c?.weekly_workouts ? `${c.weekly_workouts} a week each` : own > 0 ? `${own} ${own === 1 ? "rule" : "rules"}` : undefined;
  return (
    <>
      <SectionLink title="Squad commitments" value={value} onPress={() => router.push("/squad-commitments")} />
      {c?.schedule ? <T tone="textSecondary">{c.schedule}</T> : null}
    </>
  );
}

/** What the squad has won together, and before that the first thing there is to win. */
function Trophies({ squadId, cabinet }: { squadId: string; cabinet: Cabinet }) {
  const first = cabinet.earned.length === 0 ? [...cabinet.defs.values()].find((d) => d.subject === "squad" && d.kind === "milestone") : undefined;
  return (
    <View>
      <TrophyCabinet owner={{ kind: "squad", id: squadId }} mine cabinet={cabinet} title="Squad trophies" />
      {first ? <NextOne next={{ def: first, toward: null }} of="squad" /> : null}
    </View>
  );
}

/** What the squad did lately. */
function Workouts({ rows, avatars, today }: { rows: readonly SquadActivityRow[]; avatars: Props["avatars"]; today: string }) {
  const [all, setAll] = useState(false);
  const now = new Date(`${today}T12:00:00`);
  const shown = previewRows(rows, PREVIEW, all);
  return (
    <>
      <SectionHeader title="Recent workouts" />
      {rows.length === 0 ? <T tone="textMuted">No workouts in the last two weeks. Be the first to get one in.</T> : null}
      {shown.map((r, i) => (
        <FeedRow
          key={r.session_id}
          name={r.is_me ? "You" : firstName(r.display_name)}
          nameForInitials={r.display_name}
          mine={r.is_me}
          activity={activityLabel(r.activity, r.activity_name)}
          when={dayLabel(r.local_date, now)}
          minutes={r.active_minutes}
          outcome={outcomeLabel(r.status, r.points)}
          earned={r.status === "accepted"}
          avatarPath={avatars[r.user_id] ?? null}
          divider={i < shown.length - 1 || needsToggle(rows, PREVIEW)}
        />
      ))}
      {needsToggle(rows, PREVIEW) ? <ShowMoreRow expanded={all} total={rows.length} noun="workouts" onToggle={() => setAll((v) => !v)} divider={false} /> : null}
    </>
  );
}

/** Where the squad stands this season. */
function Place({ row }: { row: LeaderboardRow }) {
  const { color } = useTheme();
  const { place, points } = squadPlace(row);
  return (
    <View style={styles.place}>
      <SectionLink title={row.period_name} leading={<Icon name="cup" size={size.icon.action} color={color.info} />} value={place ?? undefined} emphasis onPress={() => openTab("/standings?board=squads")} />
      <T variant="small" tone="textMuted" numeric>
        {points}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: space.lg },
  people: { gap: space.lg },
  invite: { gap: space.inset },
  place: { gap: space.xxs },
});
