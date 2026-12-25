import { joinParts, PLACE_KIND_LABELS, type TrainingPlace, type WorkoutPlace } from "@squad-six/shared";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { FilterChip } from "@/components/filter-chip";
import { T } from "@/components/screen-text";
import { space } from "@/theme/tokens";
import { loadPlaces, loadWorkoutPlace, setWorkoutPlace } from "./api";

const NONE = "";

/**
 * Where one of my workouts was: one of my saved places, chosen here or found by the gym check when it started.
 * Only I see it. Hidden when I have no places and none is set.
 */
export function WorkoutPlaceRow({ sessionId }: { sessionId: string }) {
  const [places, setPlaces] = useState<TrainingPlace[] | null>(null);
  const [current, setCurrent] = useState<WorkoutPlace | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all([loadPlaces(), loadWorkoutPlace(sessionId)]).then(
      ([p, w]) => {
        if (!live) return;
        setPlaces(p);
        setCurrent(w);
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [sessionId]);

  if (!places || (places.length === 0 && !current)) return null;
  // A removed place still shows under its old name.
  const options = [
    { value: NONE, label: "Not set" },
    ...places.map((p) => ({ value: p.id, label: p.name })),
    ...(current && !places.some((p) => p.id === current.place_id) ? [{ value: current.place_id ?? "removed", label: current.place_name }] : []),
  ];

  async function choose(placeId: string) {
    const before = current;
    const place = places!.find((p) => p.id === placeId);
    setCurrent(place ? { session_id: sessionId, place_id: place.id, place_name: place.name, place_kind: place.kind, location_checked: false } : null);
    try {
      await setWorkoutPlace(sessionId, place ? place.id : null);
      setFailed(false);
    } catch {
      setCurrent(before);
      setFailed(true);
    }
  }

  return (
    <View style={styles.row}>
      <FilterChip label="Where" value={current?.place_id ?? (current ? "removed" : NONE)} options={options} onChange={(v) => void choose(v)} />
      <T variant="small" tone="textMuted" style={styles.note}>
        {failed
          ? "Couldn't save that. Try again."
          : current
            ? joinParts(PLACE_KIND_LABELS[current.place_kind], current.location_checked && "Gym check passed", "Only you see this")
            : "Only you see where you trained."}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.sm, flexWrap: "wrap" },
  note: { flexShrink: 1 },
});
