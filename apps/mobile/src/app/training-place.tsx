import { MAX_READING_ACCURACY_M, PLACE_KIND_LABELS, PLACE_KINDS, placeInputSchema, type PlaceKind, type Spot } from "@squad-six/shared";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, StyleSheet, Switch, View } from "react-native";
import { Button } from "@/components/button";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { Segmented } from "@/components/segmented";
import { TextField } from "@/components/text-field";
import { addPlace, loadPlaces, placeErrorMessage, removePlace, updatePlace } from "@/features/places/api";
import { forgetSpot, loadSpot, readLocation, saveSpot } from "@/features/places/spots";
import { useTheme } from "@/theme/theme";
import { layout, space } from "@/theme/tokens";

type Form = { name: string; kind: PlaceKind; location_check: boolean };

// Add or edit one training place. The gym check needs the spot saved on this phone ("I'm here now"), which is
// the only time the app asks for location permission.
export default function TrainingPlaceScreen() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [form, setForm] = useState<Form | null>(id ? null : { name: "", kind: "gym", location_check: false });
  const [spot, setSpot] = useState<Spot | null>(null);
  const [spotChanged, setSpotChanged] = useState(false);
  const [busy, setBusy] = useState<"save" | "spot" | "remove" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let live = true;
    Promise.all([loadPlaces(), loadSpot(id)]).then(
      ([places, saved]) => {
        if (!live) return;
        const p = places.find((x) => x.id === id);
        if (!p) return router.back();
        setForm({ name: p.name, kind: p.kind, location_check: p.location_check });
        setSpot(saved);
      },
      () => live && setError("Couldn't load this place. Check your connection and try again."),
    );
    return () => {
      live = false;
    };
  }, [id]);

  async function captureSpot() {
    setBusy("spot");
    const result = await readLocation(true);
    setBusy(null);
    if (!result.ok) {
      Alert.alert(
        result.reason === "denied" ? "Location is off for Squad Six" : "Couldn't read your location",
        result.reason === "denied" ? "Allow location while using the app in Settings to use the gym check." : "Try again in a moment.",
      );
      return;
    }
    const r = result.reading;
    if (r.mocked) return Alert.alert("Simulated location", "The gym check doesn't work with a simulated location.");
    if (r.accuracy === null || r.accuracy > MAX_READING_ACCURACY_M) {
      return Alert.alert("Not precise enough", "Turn on Precise Location for Squad Six in Settings, then try again.");
    }
    setSpot({ latitude: r.latitude, longitude: r.longitude, accuracy: r.accuracy });
    setSpotChanged(true);
  }

  async function save() {
    if (!form) return;
    const parsed = placeInputSchema.safeParse(form);
    if (!parsed.success) return setError("Give the place a name of up to 40 characters.");
    if (form.location_check && !spot) return setError("Save the spot first: tap “I'm here now” while you're at this place.");
    setBusy("save");
    try {
      const placeId = id ?? (await addPlace(parsed.data)).id;
      if (id) await updatePlace(id, parsed.data);
      if (spot && spotChanged) await saveSpot(placeId, spot);
      router.back();
    } catch (e) {
      setError(placeErrorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  function confirmRemove() {
    if (!id) return;
    Alert.alert("Remove this place?", "Past workouts keep its name.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          setBusy("remove");
          try {
            await removePlace(id);
            await forgetSpot(id);
            router.back();
          } catch (e) {
            setError(placeErrorMessage(e));
            setBusy(null);
          }
        },
      },
    ]);
  }

  return (
    <Screen header>
      <Stack.Screen options={{ headerShown: true, title: id ? "Place" : "Add a place" }} />
      {error && <Notice message={error} />}
      {!form && !error && <Loading label="Loading this place" />}
      {form && (
        <>
          <TextField label="Name" helper="Only you see it, e.g. “Garage gym”." value={form.name} maxLength={40} onChangeText={(name) => setForm({ ...form, name })} />
          <Segmented
            label="Kind of place"
            value={form.kind}
            onChange={(kind) => setForm({ ...form, kind })}
            options={PLACE_KINDS.map((k) => ({ value: k, label: PLACE_KIND_LABELS[k] }))}
          />
          <View style={styles.section}>
            <ListGroup>
              <ListRow
                title="Gym check"
                subtitle="When a workout starts, check once that I'm here"
                trailing={
                  <Switch
                    accessibilityLabel="Gym check"
                    value={form.location_check}
                    onValueChange={(location_check) => setForm({ ...form, location_check })}
                    trackColor={{ true: t.color.accent, false: t.color.track }}
                  />
                }
              />
            </ListGroup>
            {form.location_check && (
              <>
                <T variant="small" tone="textMuted">
                  {spot
                    ? spotChanged
                      ? "Spot ready. It's saved on this phone when you tap Save."
                      : "The spot is saved on this phone."
                    : "Tap “I'm here now” while you're at this place. The spot is saved on this phone only, never sent to Squad Six."}
                </T>
                <Button label={spot ? "Update the spot: I'm here now" : "I'm here now"} variant="secondary" busy={busy === "spot"} onPress={() => void captureSpot()} />
              </>
            )}
          </View>
          <Button label="Save" busy={busy === "save"} onPress={() => void save()} />
          {id ? <Button label="Remove this place" variant="ghost" busy={busy === "remove"} onPress={confirmRemove} /> : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: layout.headingGap, marginTop: space.xs },
});
