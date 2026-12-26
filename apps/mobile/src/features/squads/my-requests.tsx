import { joinParts, spoken } from "@squad-six/shared";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { size, space, state } from "@/theme/tokens";
import type { MyPendingRequest } from "./api";
import { askedWhen } from "./joining";
import { SquadAvatar } from "./squad-photo";

type Props = { requests: readonly MyPendingRequest[]; today: string; busy: boolean; cancel: (id: string) => void };

/** The squads I have asked to join, each with a way to take that back. */
export function MyRequests({ requests, today, busy, cancel }: Props) {
  const now = new Date(`${today}T12:00:00`);
  return requests.map(({ id, squadId, squadName, city, createdAt }) => {
    const facts = joinParts(city, askedWhen(createdAt, now));
    return (
      <View key={id} style={styles.row}>
        <PressScale
          accessibilityRole="button"
          accessibilityLabel={spoken(`${squadName}. ${facts}`)}
          accessibilityHint="Opens the squad’s page"
          onPress={() => router.push({ pathname: "/squad-page/[id]", params: { id: squadId } })}
          style={({ pressed }) => [styles.squad, pressed && { opacity: state.pressedOpacity }]}
        >
          <SquadAvatar squadId={squadId} name={squadName} size={40} />
          <View style={styles.text}>
            <T variant="headline">{squadName}</T>
            <T variant="small" tone="textMuted">
              {facts}
            </T>
          </View>
        </PressScale>
        <View style={styles.cancel}>
          <Button label="Cancel" variant="ghost" disabled={busy} accessibilityLabel={`Cancel your request to join ${squadName}`} onPress={() => cancel(id)} />
        </View>
      </View>
    );
  });
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  squad: { flex: 1, flexDirection: "row", alignItems: "center", gap: space.inset, minHeight: size.row },
  text: { flex: 1, gap: space.xxs },
  // Its word lines up with the edge of the page, its tap area goes past it.
  cancel: { marginRight: -space.md },
});
