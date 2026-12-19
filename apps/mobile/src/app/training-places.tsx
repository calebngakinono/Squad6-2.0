import { ENVIRONMENT_LABELS, MAX_PLACES, PLACE_KIND_LABELS, TRAINING_ENVIRONMENTS, type TrainingEnvironment, type TrainingPlace } from "@squad-six/shared";
import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";
import { Button } from "@/components/button";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { Segmented } from "@/components/segmented";
import { loadEnvironment, loadPlaces, saveEnvironment } from "@/features/places/api";
import { loadSpot } from "@/features/places/spots";
import { loadErrorMessage } from "@/lib/errors";
import { useSession } from "@/lib/session";
import { layout } from "@/theme/tokens";

type Loaded = { environment: TrainingEnvironment | null; places: (TrainingPlace & { hasSpot: boolean })[] };

// Where I train: my training environment and up to five saved places (gym, home gym, outdoors). Only I see
// them. A place can have the gym check: when a workout starts, the phone checks once that I'm there. Its
// coordinates stay on this phone; the check never changes points.
export default function TrainingPlacesScreen() {
  const { session } = useSession();
  const userId = session!.user.id;
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [environment, places] = await Promise.all([loadEnvironment(userId), loadPlaces()]);
      const withSpots = await Promise.all(places.map(async (p) => ({ ...p, hasSpot: !!(await loadSpot(p.id)) })));
      setData({ environment, places: withSpots });
      setError(null);
    } catch (e) {
      setError(loadErrorMessage("your training places", e));
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function pickEnvironment(environment: TrainingEnvironment) {
    if (!data) return;
    const before = data.environment;
    setData({ ...data, environment });
    try {
      await saveEnvironment(userId, environment);
    } catch (e) {
      setData((d) => (d ? { ...d, environment: before } : d));
      setError(loadErrorMessage("that change", e));
    }
  }

  return (
    <Screen header>
      <Stack.Screen options={{ headerShown: true, title: "Where you train" }} />
      {error && <Notice message={error} action={{ label: "Try again", onPress: () => void load() }} />}
      {!data && !error && <Loading label="Loading your training places" />}
      {data && (
        <>
          <View style={{ gap: layout.headingGap }}>
            <SectionHeader title="Mostly" subtitle="Only you see this." />
            <Segmented
              label="Where you mostly train"
              value={data.environment ?? "gym"}
              onChange={(v) => void pickEnvironment(v)}
              options={TRAINING_ENVIRONMENTS.map((e) => ({ value: e, label: ENVIRONMENT_LABELS[e] }))}
            />
          </View>
          <View style={{ gap: layout.headingGap }}>
            <SectionHeader title="Your places" subtitle={`Up to ${MAX_PLACES}. Only you see them.`} />
            {data.places.length > 0 && (
              <ListGroup>
                {data.places.map((p) => (
                  <ListRow
                    key={p.id}
                    title={p.name}
                    subtitle={`${PLACE_KIND_LABELS[p.kind]} · ${
                      !p.location_check ? "No gym check" : p.hasSpot ? "Gym check on" : "Gym check on, spot not saved on this phone"
                    }`}
                    chevron
                    onPress={() => router.push({ pathname: "/training-place", params: { id: p.id } })}
                  />
                ))}
              </ListGroup>
            )}
            {data.places.length < MAX_PLACES ? (
              <Button label="Add a place" variant="secondary" onPress={() => router.push("/training-place")} />
            ) : null}
          </View>
          <T variant="small" tone="textMuted">
            With the gym check on, Squad Six takes one location reading when a workout starts and compares it, on your phone, with
            the spot you saved. Only &ldquo;checked&rdquo; or not is saved with the workout, never where you were. It doesn&apos;t change
            your points.
          </T>
        </>
      )}
    </Screen>
  );
}
