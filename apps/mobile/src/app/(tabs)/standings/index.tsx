import { MIN_RANKED_SQUAD_MEMBERS, SEP } from "@squad-six/shared";
import type { AthleteStanding, SquadStanding, StandingsPlace, StandingsScope } from "@squad-six/shared";
import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { RefreshControl, StyleSheet, View } from "react-native";
import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/badge";
import { EmptyState } from "@/components/empty-state";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { ShowMoreRow } from "@/components/show-more-row";
import { needsToggle, previewRows } from "@/lib/preview";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { Segmented } from "@/components/segmented";
import { FilterChip } from "@/components/filter-chip";
import { loadSquadHome } from "@/features/squads/api";
import {
  loadAthleteStandings,
  loadMyAthletePlace,
  loadMyStandingsPlace,
  loadSquadStandings,
} from "@/features/standings/api";
import { useSquadPhotoPaths } from "@/features/photos/avatars";
import { SquadAvatar } from "@/features/squads/squad-photo";
import { Podium } from "@/features/standings/podium";
import { formatPoints, myPlace, seasonYears, squadLine, squadSubtitle, type MyPlace } from "@/features/standings/view";
import { useSession } from "@/lib/session";
import { useTheme } from "@/theme/theme";
import { layout, radius, space } from "@/theme/tokens";
import { loadErrorMessage } from "@/lib/errors";

type Board = "squads" | "people";
// `key` says which selection the rows belong to, so a stale list is never shown under new filters.
type Loaded = { key: string; squads: SquadStanding[] | null; people: AthleteStanding[] | null };
// undefined: not read yet. null: no city yet.
type Places = { squads: StandingsPlace | null; people: StandingsPlace | null };

// Standings for the season: squads by their home city, people by their own city (Caleb, 2026-11-22).
// City, country or the world. Someone without a squad starts on People, the board they are on.
/** Rows shown under the podium, and in Not ranked yet, before "Show all". My own row always shows. */
const LIST_PREVIEW = 7;
const UNRANKED_PREVIEW = 5;

export default function StandingsScreen() {
  const { session } = useSession();
  const userId = session!.user.id;
  const years = seasonYears(new Date());
  const [season, setSeason] = useState(years[0]);
  const [board, setBoard] = useState<Board | null>(null);
  const [scope, setScope] = useState<StandingsScope>("world");
  const [places, setPlaces] = useState<Places | undefined>(undefined);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  // The one list shown in full, tagged with the board, season and place, so switching any of them
  // collapses it again. null: every list collapsed.
  const [expanded, setExpanded] = useState<string | null>(null);

  // Where each board is centred, and which board to open on. Nothing loads until this is known, so
  // the list never jumps from the world to the city.
  useEffect(() => {
    Promise.all([
      loadMyStandingsPlace().catch(() => null),
      loadMyAthletePlace().catch(() => null),
      loadSquadHome(userId).catch(() => null),
    ]).then(([squads, people, home]) => {
      const start: Board = home?.kind === "in-squad" ? "squads" : "people";
      setPlaces({ squads, people });
      setBoard(start);
      if ((start === "squads" ? squads : people) !== null) setScope("city");
    });
  }, [userId]);

  const place = places && board ? places[board] : undefined;
  // A board without a city falls back to the world.
  const shownScope: StandingsScope = place ? scope : "world";
  const key = `${board}|${season}|${shownScope}`;

  const load = useCallback(async () => {
    if (!board) return;
    try {
      const rows =
        board === "squads"
          ? { squads: await loadSquadStandings(season, shownScope), people: null }
          : { squads: null, people: await loadAthleteStandings(season, shownScope) };
      setLoaded({ key, ...rows });
      setError(null);
    } catch (e) {
      setError(loadErrorMessage("the standings", e));
    }
  }, [board, key, season, shownScope]);

  // Loads on open, whenever the selection changes, and again when the screen comes back into view.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const current = loaded?.key === key ? loaded : null;
  const squads = current?.squads ?? null;
  const people = current?.people ?? null;
  const ranked = squads?.filter((r) => r.is_ranked) ?? [];
  const unranked = squads?.filter((r) => !r.is_ranked) ?? [];
  // The top three stand on a podium once there are three to show; the list carries on below it.
  const squadPhotos = useSquadPhotoPaths(squads?.map((r) => r.squad_id) ?? []);
  const squadPodium = ranked.length >= 3 ? ranked.filter((r): r is SquadStanding & { rank: number } => r.rank !== null && r.rank <= 3) : [];
  const peoplePodium = (people ?? []).filter((x) => x.rank !== null && x.rank <= 3);
  const showPeoplePodium = peoplePodium.length >= 3;
  const rest = ranked.filter((r) => !squadPodium.some((top) => top.squad_id === r.squad_id));
  const restPeople = (people ?? []).filter((x) => !(showPeoplePodium && peoplePodium.includes(x)));
  const open = (list: string) => expanded === `${key}:${list}`;
  const toggle = (list: string) => setExpanded((cur) => (cur === `${key}:${list}` ? null : `${key}:${list}`));
  const area = shownScope === "city" ? place?.city : shownScope === "country" ? place?.country : "the world";
  const showCity = shownScope !== "city";
  const mine =
    board === "squads"
      ? myPlace(ranked.map((r) => ({ rank: r.rank, name: r.name, points: r.points, mine: r.is_mine })))
      : myPlace((people ?? []).map((x) => ({ rank: x.rank, name: x.display_name?.trim() || "Athlete", points: x.points, mine: x.is_me })));
  const myName = board === "squads" ? ranked.find((r) => r.is_mine)?.name : "You";
  const empty = board === "squads" ? squads?.length === 0 : people?.filter((p) => !p.is_me || p.points > 0).length === 0;

  return (
    <Screen
      header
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
      <Stack.Screen options={{ headerShown: true, title: `${season} season` }} />
      {!board && <Loading label="Loading standings" />}
      {board && (
        <View style={styles.controls}>
          <Segmented
            label="Rank"
            value={board}
            onChange={(b) => {
              setBoard(b);
              setScope(places?.[b] ? "city" : "world");
            }}
            options={[
              { value: "squads", label: "Squads" },
              { value: "people", label: "Athletes" },
            ]}
          />
          {/* Place and season as small filters on one line, so the board starts higher up. */}
          {(place || years.length > 1) && (
            <View style={styles.filters}>
              {place && (
                <FilterChip
                  label={board === "squads" ? "Squads in" : "Athletes in"}
                  value={shownScope}
                  onChange={setScope}
                  options={[
                    { value: "city", label: place.city },
                    { value: "country", label: place.country },
                    { value: "world", label: "World" },
                  ]}
                />
              )}
              {years.length > 1 && (
                <FilterChip label="Season" value={season} onChange={setSeason} options={years.map((y) => ({ value: y, label: String(y) }))} />
              )}
            </View>
          )}
          {place === null && (
            <Notice
              tone="info"
              message={
                board === "squads"
                  ? "Worldwide. Join a squad or set your city for local standings."
                  : "Worldwide. Set your city in Settings for local rankings."
              }
            />
          )}
        </View>
      )}

      {error && <Notice message={error} action={{ label: "Try again", onPress: () => void load() }} />}
      {board && !current && !error && <Loading label="Loading standings" />}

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

      {squadPodium.length > 0 && (
        <Podium
          title={`Top squads${SEP}${area}`}
          entries={squadPodium.map((r) => ({ key: r.squad_id, rank: r.rank, name: r.name, points: formatPoints(r.points), mine: r.is_mine, subtitle: squadSubtitle(r), avatarPath: squadPhotos[r.squad_id] ?? null, avatarKind: "squad" as const, onPress: () => openSquad(r.squad_id) }))}
        />
      )}
      {rest.length > 0 && (
        <View style={styles.section}>
        <SectionHeader title="The rest" subtitle={`Squads in ${area}`} />
        <ListGroup>
          {previewRows(rest, LIST_PREVIEW, open("ranked"), (r) => r.is_mine).map((r) => (
            <StandingRow key={r.squad_id} rank={`${r.rank}`} squad={r} showCity={showCity} />
          ))}
          {needsToggle(rest, LIST_PREVIEW) ? (
            <ShowMoreRow expanded={open("ranked")} total={rest.length} noun="squads" onToggle={() => toggle("ranked")} />
          ) : null}
        </ListGroup>
        </View>
      )}

      {unranked.length > 0 && (
        <View style={styles.section}>
          <SectionHeader title="Not ranked yet" subtitle={`Squads rank once they have ${MIN_RANKED_SQUAD_MEMBERS} athletes.`} />
          <ListGroup>
            {previewRows(unranked, UNRANKED_PREVIEW, open("unranked"), (r) => r.is_mine).map((r) => (
              <StandingRow key={r.squad_id} rank={null} squad={r} showCity={showCity} />
            ))}
            {needsToggle(unranked, UNRANKED_PREVIEW) ? (
              <ShowMoreRow expanded={open("unranked")} total={unranked.length} noun="squads" onToggle={() => toggle("unranked")} />
            ) : null}
          </ListGroup>
        </View>
      )}

      {showPeoplePodium && !empty && (
        <Podium
          title={`Top athletes${SEP}${area}`}
          entries={peoplePodium.map((x, i) => ({
            key: `${x.rank}-${i}`,
            rank: x.rank!,
            name: x.is_me ? "You" : x.display_name?.trim() || "Athlete",
            points: formatPoints(x.points),
            mine: x.is_me,
            subtitle: x.city ?? undefined,
            avatarPath: x.avatar_path,
            onPress: x.user_id ? () => openPerson(x.user_id!) : undefined,
          }))}
        />
      )}
      {restPeople.length > 0 && !empty && (
        <View style={styles.section}>
        <SectionHeader title="The rest" subtitle={`Athletes in ${area}`} />
        <ListGroup>
          {previewRows(restPeople, LIST_PREVIEW, open("people"), (x) => x.is_me).map((p, i) => (
            <PersonRow key={`${p.rank ?? "me"}-${i}`} person={p} />
          ))}
          {needsToggle(restPeople, LIST_PREVIEW) ? (
            <ShowMoreRow expanded={open("people")} total={restPeople.length} noun="athletes" onToggle={() => toggle("people")} />
          ) : null}
        </ListGroup>
        </View>
      )}

      {current && !empty && (
        <T variant="small" tone="textMuted">
          {board === "squads"
            ? "Squads rank once they have four members."
            : "Counted points from workouts and challenges."}
        </T>
      )}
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

function StandingRow({ rank, squad, showCity, ...group }: { rank: string | null; squad: SquadStanding; showCity: boolean } & GroupRowProps) {
  const title = squad.name;
  const subtitle = squadLine(squad, showCity);
  const value = formatPoints(squad.points);
  return (
    <ListRow
      {...group}
      title={title}
      titleLines={1}
      subtitle={subtitle}
      value={value}
      figure
      highlighted={squad.is_mine}
      onPress={() => openSquad(squad.squad_id)}
      chevron={false}
      trailing={squad.is_mine ? <Badge label="You" tone="accent" /> : undefined}
      accessibilityLabel={`${rank === null ? `Not ranked, ${squad.members} of ${MIN_RANKED_SQUAD_MEMBERS} athletes` : `Rank ${rank}`}, ${title}${squad.is_mine ? ", your squad" : ""}, ${subtitle}, ${value} points`}
      leading={
        <View style={styles.personLead}>
          {rank === null ? (
            // An unranked squad shows how close it is instead of a dash.
            <T variant="caption" tone={squad.is_mine ? "accent" : "textMuted"} numeric align="right" style={styles.rank}>
              {`${squad.members}/${MIN_RANKED_SQUAD_MEMBERS}`}
            </T>
          ) : (
            <T variant="metric" tone={squad.is_mine ? "accent" : "textMuted"} numeric align="right" style={styles.rank}>
              {rank}
            </T>
          )}
          <SquadAvatar squadId={squad.squad_id} name={squad.name} size={32} />
        </View>
      }
    />
  );
}

function PersonRow({ person, ...group }: { person: AthleteStanding } & GroupRowProps) {
  const name = person.is_me ? "You" : (person.display_name?.trim() || "Athlete");
  const rank = person.rank === null ? "–" : String(person.rank);
  const value = formatPoints(person.points);
  return (
    <ListRow
      {...group}
      title={name}
      titleLines={1}
      subtitle={person.city ?? undefined}
      value={value}
      figure
      highlighted={person.is_me}
      onPress={person.user_id ? () => openPerson(person.user_id!) : undefined}
      chevron={false}
      accessibilityLabel={`${person.rank === null ? "Not ranked yet" : `Rank ${rank}`}, ${name}${person.city ? `, ${person.city}` : ""}, ${value} points`}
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
