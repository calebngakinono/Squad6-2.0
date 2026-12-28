import { nextPeriod, type Period } from "@squad-six/shared";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { CityPicker } from "@/components/city-picker";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { chooseAction } from "@/lib/action-sheet";
import { currentSeason } from "@/lib/today";
import { useTheme } from "@/theme/theme";
import { size, space } from "@/theme/tokens";
import { squadApi, type MySquad } from "./api";
import type { Act } from "./use-squad";

/** "March 1" from a calendar date. */
const dayOf = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });

/**
 * Where the squad competes, season by season. Its people can live anywhere; it ranks in one city each season. Only the captain
 * plans a change, and it starts with the next season, so nobody hops to a weaker city half-way.
 */
export function HomeCity({ squad, busy, act }: { squad: MySquad; busy: boolean; act: Act }) {
  const [choosing, setChoosing] = useState(false);
  const home = squad.homeCity;
  const now = currentSeason();
  const next = nextPeriod(now);
  const here = home?.city ?? squad.city;
  const plan = home?.next ?? null;
  const captain = squad.myRole === "captain";

  async function change() {
    if (!plan || home?.cityId == null) return setChoosing(true);
    const choice = await chooseAction(`${plan.city} from ${plan.seasonName}`, [
      { label: `Stay in ${here}`, value: "stay" as const },
      { label: "Choose another city", value: "other" as const },
    ]);
    if (choice === "stay") void act(() => squadApi.setHomeCity(home.cityId!));
    if (choice === "other") setChoosing(true);
  }

  return (
    <>
      <SectionHeader
        title="Home city"
        subtitle="Your squad ranks here. You can live anywhere."
        action={captain && !choosing ? { label: "Change", accessibilityLabel: "Change home city", onPress: () => void (busy ? null : change()) } : undefined}
      />
      <Season season={now} city={here} when="now" />
      {plan ? <Season season={next} city={plan.city} when={`from ${dayOf(plan.fromDate)}`} /> : null}
      {choosing ? (
        <View style={styles.choosing}>
          <T tone="textSecondary">
            {`A new city counts from ${dayOf(next.startsOn)}, when ${next.name} starts. Until then you can change your mind. Points stay where they were earned.`}
          </T>
          <CityPicker
            autoFocus
            label={`Home city from ${next.name}`}
            value={null}
            onChange={(cityId) => {
              if (cityId === null) return;
              setChoosing(false);
              void act(() => squadApi.setHomeCity(cityId));
            }}
          />
          <Button label="Cancel" variant="ghost" onPress={() => setChoosing(false)} />
        </View>
      ) : null}
    </>
  );
}

function Season({ season, city, when }: { season: Period; city: string; when: string }) {
  const { color } = useTheme();
  return (
    <View style={styles.season} accessible accessibilityLabel={`${season.name}, ${when}: ${city}`}>
      {season.seasonType ? <Icon name={season.seasonType} size={size.icon.navigation} color={color.info} /> : null}
      <View style={styles.words}>
        <T variant="headline">{city}</T>
        <T variant="small" tone="textMuted">
          {`${season.name}, ${when}`}
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  season: { flexDirection: "row", alignItems: "center", gap: space.md },
  words: { flex: 1, gap: space.xxs },
  choosing: { gap: space.md },
});
