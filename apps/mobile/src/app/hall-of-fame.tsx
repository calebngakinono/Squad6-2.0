import { groupHallOfFame, PLACE_WORDS, type HallOfFameRow, type StandingsPlace } from "@squad-six/shared";
import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { Avatar } from "@/components/avatar";
import { EmptyState } from "@/components/empty-state";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { Segmented } from "@/components/segmented";
import { SquadAvatar } from "@/features/squads/squad-photo";
import { loadHallOfFame, loadMyAthletePlace } from "@/features/standings/api";
import { formatPoints } from "@/features/standings/view";
import { loadErrorMessage } from "@/lib/errors";
import { layout } from "@/theme/tokens";

type Scope = "city" | "country";

// Hall of Fame: every closed season's champions (1st to 3rd, squads and athletes) in my city or my country,
// newest season first. Titles are given by the server when a season closes, 14 days after it ends.
export default function HallOfFameScreen() {
  const [place, setPlace] = useState<StandingsPlace | null | undefined>(undefined);
  const [scope, setScope] = useState<Scope>("city");
  const [rows, setRows] = useState<{ scope: Scope; rows: HallOfFameRow[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadMyAthletePlace().then(setPlace, () => setPlace(null));
  }, []);

  const load = useCallback(async () => {
    try {
      setRows({ scope, rows: await loadHallOfFame(scope) });
      setError(null);
    } catch (e) {
      setError(loadErrorMessage("the Hall of Fame", e));
    }
  }, [scope]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const current = rows?.scope === scope ? rows.rows : null;
  const seasons = current ? groupHallOfFame(current) : [];
  const area = scope === "city" ? place?.city : place?.country;

  return (
    <Screen header>
      <Stack.Screen options={{ headerShown: true, title: "Hall of Fame" }} />
      {place === null ? (
        <Notice tone="info" message="Set your city in Settings to see the champions of your city and country." />
      ) : place ? (
        <Segmented
          label="Where"
          value={scope}
          onChange={setScope}
          options={[
            { value: "city", label: place.city },
            { value: "country", label: place.country },
          ]}
        />
      ) : null}
      {error && <Notice message={error} action={{ label: "Try again", onPress: () => void load() }} />}
      {place !== null && !current && !error && <Loading label="Loading the Hall of Fame" />}
      {current && current.length === 0 && (
        <EmptyState
          scene="no_standings"
          title={`No champions${area ? ` in ${area}` : ""} yet`}
          message="Each season's top three squads and athletes are added here when the season closes, 14 days after it ends."
        />
      )}
      {seasons.map((s) => (
        <View key={s.periodId} style={{ gap: layout.headingGap }}>
          <SectionHeader title={s.name} subtitle={area} />
          {s.squads.length > 0 && (
            <ListGroup>
              {s.squads.map((r) => (
                <ChampionRow key={`s${r.subject_id}${r.place_rank}`} row={r} kind="squad" />
              ))}
            </ListGroup>
          )}
          {s.athletes.length > 0 && (
            <ListGroup>
              {s.athletes.map((r) => (
                <ChampionRow key={`a${r.subject_id}${r.place_rank}`} row={r} kind="athlete" />
              ))}
            </ListGroup>
          )}
        </View>
      ))}
      {current && current.length > 0 && (
        <T variant="small" tone="textMuted">
          Final standings, frozen when each season closed. Ties share a place only when points and the day they were reached are equal.
        </T>
      )}
    </Screen>
  );
}

function ChampionRow({ row, kind, ...group }: { row: HallOfFameRow; kind: "squad" | "athlete"; inset?: boolean; divider?: boolean }) {
  const name = row.name?.trim() || (kind === "squad" ? "Squad" : "Athlete");
  const word = PLACE_WORDS[row.place_rank as 1 | 2 | 3];
  const title = `${kind === "squad" ? "Squad" : "Athlete"} · ${word}`;
  return (
    <ListRow
      {...group}
      title={name}
      titleLines={1}
      subtitle={title}
      value={row.points === null ? undefined : `${formatPoints(row.points)} pts`}
      figure
      leading={kind === "squad" ? <SquadAvatar squadId={row.subject_id} name={name} size={32} /> : <Avatar name={name} path={row.avatar_path} size={32} />}
      accessibilityLabel={`${title}: ${name}${row.points === null ? "" : `, ${formatPoints(row.points)} points`}`}
      onPress={() =>
        router.push(
          kind === "squad" ? { pathname: "/squad-page/[id]", params: { id: row.subject_id } } : { pathname: "/athlete/[id]", params: { id: row.subject_id } },
        )
      }
    />
  );
}
