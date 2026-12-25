import { localDateIn, MIN_RANKED_SQUAD_MEMBERS, periodById, periodFinalAt, resultsStatus, SEP } from "@squad-six/shared";
import type { LeaderboardRow, LeaderboardScope, StandingsPlace } from "@squad-six/shared";
import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { RefreshControl, StyleSheet, View } from "react-native";
import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/badge";
import { EmptyState } from "@/components/empty-state";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { NameMarks, useNameMarkLabels } from "@/components/name-marks";
import { ShowMoreRow } from "@/components/show-more-row";
import { needsToggle, previewRows } from "@/lib/preview";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { Segmented } from "@/components/segmented";
import { FilterChip } from "@/components/filter-chip";
import { Button } from "@/components/button";
import { loadSquadHome } from "@/features/squads/api";
import { loadLeaderboard, loadMyAthletePlace, loadMyStandingsPlace, loadPeriodFinalized } from "@/features/standings/api";
import { useSquadPhotoPaths } from "@/features/photos/avatars";
import { SquadAvatar } from "@/features/squads/squad-photo";
import { Podium } from "@/features/standings/podium";
import { formatPoints, movement, myPlace, periodOptions, squadLine, squadSubtitle, type MyPlace } from "@/features/standings/view";
import { useSession } from "@/lib/session";
import { useTheme } from "@/theme/theme";
import { layout, radius, space } from "@/theme/tokens";
import { loadErrorMessage } from "@/lib/errors";
import { useTabChoice } from "@/lib/tab-link";

type Board = "squads" | "people";
// `key` says which selection the rows belong to, so a stale list is never shown under new filters.
type Loaded = { key: string; rows: LeaderboardRow[]; pages: number };
// undefined: not read yet. null: no city yet.
type Places = { squads: StandingsPlace | null; people: StandingsPlace | null; inSquad: boolean };

// Standings (four seasons, 2026-12-17): squads by their season home city, athletes by their own season city.
// My Squad (athletes only), My City or National; this month, last month, this season, all time or a past
// season. No world board. Someone without a squad starts on Athletes, the board they are on.
/** Rows shown under the podium, and in Not ranked yet, before "Show all". My own row always shows. */
const LIST_PREVIEW = 7;
const UNRANKED_PREVIEW = 5;
const PAGE_SIZE = 50;

export default function StandingsScreen() {
  const { session } = useSession();
  const userId = session!.user.id;
  const periods = periodOptions(localDateIn(Intl.DateTimeFormat().resolvedOptions().timeZone));
  // A link (Home's season, my city's standings) opens this season in my city, whatever was picked here last. The
  // tab button comes back to what was picked.
  const [asked, pick] = useTabChoice(({ period, board, scope }) => ({ period, board, scope }));
  const period = asked.period && periods.some((p) => p.value === asked.period) ? asked.period : "this_season";
  const [places, setPlaces] = useState<Places | undefined>(undefined);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  // The one list shown in full, tagged with the board, period and place, so switching any of them
  // collapses it again. null: every list collapsed.
  const [expanded, setExpanded] = useState<string | null>(null);

  // Where each board is centred, and which one to open on: the board I'm on. Nothing loads until this is known.
  useEffect(() => {
    Promise.all([
      loadMyStandingsPlace().catch(() => null),
      loadMyAthletePlace().catch(() => null),
      loadSquadHome(userId).catch(() => null),
    ]).then(([squads, people, home]) => setPlaces({ squads, people, inSquad: home?.kind === "in-squad" }));
  }, [userId]);

  const boards: Board[] = places?.inSquad ? ["squads", "people"] : ["people", "squads"];
  const board = places ? (boards.find((b) => b === asked.board) ?? boards[0]) : null;
  const place = places && board ? places[board] : undefined;
  const scopeOptions: { value: LeaderboardScope; label: string }[] = [
    ...(board === "people" && places?.inSquad ? [{ value: "squad" as const, label: "My squad" }] : []),
    ...(place ? [{ value: "city" as const, label: place.city }, { value: "country" as const, label: place.country }] : []),
  ];
  // My city unless another place was picked. Without a city, a squad member still has their squad's board.
  const scope = asked.scope ?? "city";
  const shownScope = (scopeOptions.find((o) => o.value === scope) ?? scopeOptions[0])?.value ?? null;
  const key = `${board}|${period}|${shownScope}`;
  const apiBoard = board === "squads" ? "squads" : "athletes";

  const load = useCallback(async () => {
    if (!board || !shownScope) return;
    try {
      const rows = await loadLeaderboard(apiBoard, shownScope, period, 0, PAGE_SIZE);
      setLoaded({ key, rows, pages: 1 });
      setError(null);
    } catch (e) {
      setError(loadErrorMessage("the standings", e));
    }
  }, [apiBoard, board, key, period, shownScope]);

  // Loads on open, whenever the selection changes, and again when the screen comes back into view.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const current = loaded?.key === key ? loaded : null;
  const rows = current?.rows ?? [];
  const totalRanked = rows[0]?.total_ranked ?? 0;
  const rankedRows = rows.filter((r) => r.is_ranked);
  const hasMore = !!current && rankedRows.length < totalRanked;

  async function loadMore() {
    if (!current || !shownScope) return;
    setLoadingMore(true);
    try {
      const next = await loadLeaderboard(apiBoard, shownScope, period, current.pages, PAGE_SIZE);
      const seen = new Set(current.rows.map((r) => r.subject_id));
      setLoaded({ key, rows: [...current.rows, ...next.filter((r) => !seen.has(r.subject_id))], pages: current.pages + 1 });
    } catch (e) {
      setError(loadErrorMessage("more of the standings", e));
    } finally {
      setLoadingMore(false);
    }
  }

  const periodName = rows[0]?.period_name ?? periods.find((p) => p.value === period)?.label ?? "";
  // A finished month or season: provisional until the server closes it, then final.
  const periodId = rows[0]?.period_id ?? null;
  const [finalized, setFinalized] = useState<{ id: string; final: boolean } | null>(null);
  useEffect(() => {
    if (!periodId) return;
    let live = true;
    loadPeriodFinalized(periodId).then(
      (final) => live && setFinalized({ id: periodId, final }),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [periodId]);
  const today = localDateIn(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const status =
    periodId && finalized?.id === periodId
      ? resultsStatus(periodById(periodId), periodFinalAt(periodById(periodId)), finalized.final, today)
      : null;
  const ranked = rankedRows.sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0));
  const unranked = board === "squads" ? rows.filter((r) => !r.is_ranked) : [];
  const squadPhotos = useSquadPhotoPaths(board === "squads" ? rows.map((r) => r.subject_id) : []);
  // The top three stand on a podium once there are three to show; the list carries on below it.
  const podium = ranked.length >= 3 ? ranked.filter((r) => r.rank !== null && r.rank <= 3) : [];
  const rest =
    board === "squads"
      ? ranked.filter((r) => !podium.includes(r))
      : rows.filter((r) => !podium.includes(r) && (r.is_ranked || r.is_me));
  const open = (list: string) => expanded === `${key}:${list}`;
  const toggle = (list: string) => setExpanded((cur) => (cur === `${key}:${list}` ? null : `${key}:${list}`));
  const area = shownScope === "squad" ? "your squad" : shownScope === "city" ? place?.city : place?.country;
  const showCity = shownScope === "country";
  const nameOf = (r: LeaderboardRow) => (board === "people" && r.is_me ? "You" : r.name?.trim() || (board === "squads" ? "Squad" : "Athlete"));
  const mine = myPlace(ranked.map((r) => ({ rank: r.rank, name: nameOf(r), points: r.points, mine: r.is_me })));
  const myName = board === "squads" ? ranked.find((r) => r.is_me)?.name : "You";
  const empty = !!current && rows.filter((r) => !r.is_me || r.points > 0).length === 0;
  const noun = board === "squads" ? "squads" : "athletes";

  return (
    <Screen
      header
      aboveTabBar
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
        />
      }
    >
      <Stack.Screen options={{ headerShown: true, title: periodName || "Standings" }} />
      {!board && <Loading label="Loading standings" />}
      {board && (
        <View style={styles.controls}>
          <Segmented
            label="Rank"
            value={board}
            onChange={(b) => pick({ ...asked, board: b, scope: undefined })}
            options={[
              { value: "squads", label: "Squads" },
              { value: "people", label: "Athletes" },
            ]}
          />
          {/* Place and period as small filters on one line, so the board starts higher up. */}
          <View style={styles.filters}>
            {shownScope && scopeOptions.length > 1 && (
              <FilterChip label={board === "squads" ? "Squads in" : "Athletes in"} value={shownScope} onChange={(s) => pick({ ...asked, scope: s })} options={scopeOptions} />
            )}
            <FilterChip label="When" value={period} onChange={(p) => pick({ ...asked, period: p })} options={periods} />
          </View>
          {!shownScope && (
            <Notice
              tone="info"
              message={
                board === "squads"
                  ? "Join a squad, or set your city in Settings, to see squad standings."
                  : "Set your city in Settings to see the standings in your city and country."
              }
            />
          )}
        </View>
      )}

      {error && <Notice message={error} action={{ label: "Try again", onPress: () => void load() }} />}
      {board && shownScope && !current && !error && <Loading label="Loading standings" />}

      {empty && (
        <EmptyState
          title={board === "squads" ? "No squad has points here yet" : "No one has points here yet"}
          message={
            board === "squads"
              ? `Squads in ${area} appear once their athletes' workouts have been scored.`
              : `Athletes in ${area} appear once a workout of theirs counts. Yours could be the first.`
          }
        />
      )}

      {current && mine && myName && <YourPlace place={mine} name={myName} area={area ?? ""} board={board!} />}

      {podium.length > 0 && !empty && (
        <Podium
          title={`Top ${noun}${SEP}${area}`}
          entries={podium.map((r) => ({
            key: r.subject_id,
            rank: r.rank!,
            name: nameOf(r),
            points: formatPoints(r.points),
            mine: r.is_me,
            subtitle: board === "squads" ? squadSubtitle(r) : (r.city ?? undefined),
            avatarPath: board === "squads" ? (squadPhotos[r.subject_id] ?? null) : r.avatar_path,
            ...(board === "squads" ? { avatarKind: "squad" as const } : {}),
            onPress: () => (board === "squads" ? openSquad(r.subject_id) : openPerson(r.subject_id)),
          }))}
        />
      )}
      {rest.length > 0 && !empty && (
        <View style={styles.section}>
          <SectionHeader title={podium.length > 0 ? "The rest" : "Standings"} subtitle={`${board === "squads" ? "Squads" : "Athletes"} in ${area}`} />
          <ListGroup>
            {previewRows(rest, LIST_PREVIEW, open("ranked"), (r) => r.is_me).map((r) =>
              board === "squads" ? (
                <StandingRow key={r.subject_id} squad={r} showCity={showCity} />
              ) : (
                <PersonRow key={r.subject_id} person={r} showCity={shownScope !== "city"} />
              ),
            )}
            {needsToggle(rest, LIST_PREVIEW) ? (
              <ShowMoreRow expanded={open("ranked")} total={rest.length} noun={noun} onToggle={() => toggle("ranked")} />
            ) : null}
          </ListGroup>
          {hasMore && open("ranked") && (
            <Button label={`Load more ${noun}`} variant="secondary" busy={loadingMore} onPress={() => void loadMore()} />
          )}
        </View>
      )}

      {unranked.length > 0 && (
        <View style={styles.section}>
          <SectionHeader title="Not ranked yet" subtitle={`Squads rank once they have ${MIN_RANKED_SQUAD_MEMBERS} athletes.`} />
          <ListGroup>
            {previewRows(unranked, UNRANKED_PREVIEW, open("unranked"), (r) => r.is_me).map((r) => (
              <StandingRow key={r.subject_id} squad={r} showCity={showCity} />
            ))}
            {needsToggle(unranked, UNRANKED_PREVIEW) ? (
              <ShowMoreRow expanded={open("unranked")} total={unranked.length} noun="squads" onToggle={() => toggle("unranked")} />
            ) : null}
          </ListGroup>
        </View>
      )}

      {status && current && (
        <T variant="small" tone="textMuted">
          {status === "Final results"
            ? `${periodName}: final results.`
            : `${periodName}: ${status.toLowerCase()}, while late workouts and reviews are settled.`}
        </T>
      )}

      {current && !empty && (
        <T variant="small" tone="textMuted">
          {board === "squads"
            ? `Squads rank once they have four members. ${periodName}: counted points from workouts and challenges.`
            : `${periodName}: counted points from workouts and challenges. Months and seasons start from zero; all time never resets.`}
        </T>
      )}
      <ListGroup>
        <ListRow
          title="Hall of Fame"
          subtitle="Every season's champions in your city and country"
          onPress={() => router.push("/hall-of-fame")}
        />
      </ListGroup>
    </Screen>
  );
}

// Rows open the squad's public page or the person's Social profile (follow them from there).
const openSquad = (id: string) => router.push({ pathname: "/squad-page/[id]", params: { id } });
const openPerson = (id: string) => router.push({ pathname: "/athlete/[id]", params: { id } });

// ListGroup sets `inset` and `divider` on its direct children, so a wrapper row must pass them on to ListRow
// (without them the row has no side padding and the figures touch the group's edge).
type GroupRowProps = { inset?: boolean; divider?: boolean };

/**
 * Where I stand, above the podium: my rank big in teal, my points, and the one thing to chase, the gap to
 * the place above, or my lead when I'm first. Mint card on paper, deep teal on dark (never a black block).
 */
function YourPlace({ place, name, area, board }: { place: MyPlace; name: string; area: string; board: Board }) {
  const t = useTheme();
  const who = board === "squads" ? "Your squad" : "You";
  const line =
    place.kind === "lead"
      ? place.over
        ? `Leading ${place.over} by ${formatPoints(place.by)} pts`
        : `First in ${area}`
      : `${formatPoints(place.gap)} pts to pass ${place.ahead} for #${place.aheadRank}`;
  return (
    <View
      accessible
      accessibilityLabel={`${who}${board === "squads" ? `, ${name}` : ""}: rank ${place.rank} in ${area}, ${formatPoints(place.points)} points. ${line}.`}
      style={[styles.place, { backgroundColor: t.color.accentSoft }]}
    >
      <T variant="display" numeric style={[styles.placeRank, { color: t.color.accentText }]} maxFontSizeMultiplier={1.2}>
        {`#${place.rank}`}
      </T>
      <View style={styles.placeText}>
        <T variant="caption" style={{ color: t.color.accentText }} numberOfLines={1}>
          {board === "squads" ? `${name} · ${area}` : `You · ${area}`}
        </T>
        <T variant="headline" numeric numberOfLines={1}>
          {`${formatPoints(place.points)} pts`}
        </T>
        <T variant="small" numberOfLines={2}>
          {line}
        </T>
      </View>
    </View>
  );
}

function StandingRow({ squad, showCity, ...group }: { squad: LeaderboardRow; showCity: boolean } & GroupRowProps) {
  const title = squad.name ?? "Squad";
  const move = movement(squad.rank, squad.previous_rank);
  const subtitle = [squadLine(squad, showCity), move?.text].filter(Boolean).join(SEP);
  const value = formatPoints(squad.points);
  const members = squad.members ?? 0;
  return (
    <ListRow
      {...group}
      title={title}
      titleLines={1}
      subtitle={subtitle}
      value={value}
      figure
      highlighted={squad.is_me}
      onPress={() => openSquad(squad.subject_id)}
      chevron={false}
      trailing={squad.is_me ? <Badge label="You" tone="accent" /> : undefined}
      accessibilityLabel={`${squad.rank === null ? `Not ranked, ${members} of ${MIN_RANKED_SQUAD_MEMBERS} athletes` : `Rank ${squad.rank}`}, ${title}${squad.is_me ? ", your squad" : ""}, ${squadLine(squad, showCity)}, ${value} points${move ? `, ${move.label}` : ""}`}
      leading={
        <View style={styles.personLead}>
          {squad.rank === null ? (
            // An unranked squad shows how close it is instead of a dash.
            <T variant="caption" tone={squad.is_me ? "accent" : "textMuted"} numeric align="right" style={styles.rank}>
              {`${members}/${MIN_RANKED_SQUAD_MEMBERS}`}
            </T>
          ) : (
            <T variant="metric" tone={squad.is_me ? "accent" : "textMuted"} numeric align="right" style={styles.rank}>
              {squad.rank}
            </T>
          )}
          <SquadAvatar squadId={squad.subject_id} name={title} size={32} />
        </View>
      }
    />
  );
}

function PersonRow({ person, showCity, ...group }: { person: LeaderboardRow; showCity: boolean } & GroupRowProps) {
  const name = person.is_me ? "You" : (person.name?.trim() || "Athlete");
  const rank = person.rank === null ? "–" : String(person.rank);
  const value = formatPoints(person.points);
  const move = movement(person.rank, person.previous_rank);
  const subtitle = [showCity ? person.city : null, move?.text].filter(Boolean).join(SEP) || undefined;
  const marks = useNameMarkLabels([person.subject_id])[person.subject_id];
  return (
    <ListRow
      {...group}
      title={name}
      titleLines={1}
      subtitle={subtitle}
      value={value}
      figure
      highlighted={person.is_me}
      onPress={() => openPerson(person.subject_id)}
      chevron={false}
      titleAccessory={marks ? <NameMarks userId={person.subject_id} /> : undefined}
      accessibilityLabel={`${person.rank === null ? "Not ranked yet" : `Rank ${rank}`}, ${name}${marks ? `, ${marks}` : ""}${person.city ? `, ${person.city}` : ""}, ${value} points${move ? `, ${move.label}` : ""}`}
      leading={
        <View style={styles.personLead}>
          <T variant="metric" tone={person.is_me ? "accent" : "textMuted"} numeric align="right" style={styles.rank}>
            {rank}
          </T>
          <Avatar name={name} path={person.avatar_path} size={32} tone={person.is_me ? "accent" : "raised"} />
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  controls: { gap: layout.headingGap },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  section: { gap: layout.headingGap },
  personLead: { flexDirection: "row", alignItems: "center", gap: space.sm },
  rank: { minWidth: 34 },
  place: { flexDirection: "row", alignItems: "center", gap: space.md, borderRadius: radius.card, borderCurve: "continuous", padding: space.md, paddingRight: space.lg },
  placeRank: { minWidth: 72, textAlign: "center" },
  placeText: { flex: 1, gap: 2 },
});
