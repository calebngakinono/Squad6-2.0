import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { SectionHeader } from "@/components/section-header";
import { sourceLabel, type Candidate } from "./candidates";

const SHOWN = 3;

const when = (ms: number) => {
  const d = new Date(ms);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
};

/** On Home: workouts other apps saved to Apple Health, waiting to be added (the in-app side of the notification). */
export function DetectedWorkouts({ list }: { list: readonly Candidate[] }) {
  if (list.length === 0) return null;
  const shown = list.slice(0, SHOWN);
  return (
    <View style={styles.wrap}>
      <SectionHeader
        title={list.length === 1 ? "A workout to add" : `${list.length} workouts to add`}
        subtitle="Found in Apple Health, from your other apps"
      />
      <ListGroup>
        {shown.map((c, i) => (
          <ListRow
            key={c.id}
            title={c.title}
            subtitle={`${Math.round((c.end - c.start) / 60_000)} min · ${sourceLabel(c)} · ${when(c.start)}`}
            divider={i < shown.length - 1}
            accessibilityHint="Shows the workout so you can add it or dismiss it"
            onPress={() => router.push({ pathname: "/import-workout", params: { id: c.id } })}
          />
        ))}
      </ListGroup>
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { gap: 8 } });
