import { SEP } from "@squad-six/shared";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { ListRow } from "@/components/list-row";
import { T } from "@/components/screen-text";
import { space } from "@/theme/tokens";
import { squadApi, type MyPendingRequest } from "./api";
import type { Act } from "./use-squad";

type Props = { pending: readonly MyPendingRequest[]; busy: boolean; act: Act };

/** Squads I have asked to join, and the two ways into one. */
export function NoSquad({ pending, busy, act }: Props) {
  return (
    <View style={styles.block}>
      {pending.length > 0 ? (
        <View>
          {pending.map((r) => (
            <ListRow
              key={r.id}
              title={r.squadName}
              subtitle={r.city ? `${r.city}${SEP}Waiting for the captain` : "Waiting for the captain"}
              trailing={
                <Button label="Cancel" variant="ghost" disabled={busy} accessibilityLabel={`Cancel request to join ${r.squadName}`} onPress={() => void act(() => squadApi.cancelRequest(r.id))} />
              }
            />
          ))}
        </View>
      ) : null}
      <T tone="textSecondary">Train with up to five teammates, or keep earning points on your own.</T>
      <View style={styles.ways}>
        <Button label="Join with an invite code" variant={pending.length > 0 ? "secondary" : "primary"} onPress={() => router.push("/join")} />
        <Button label="Start a squad" variant={pending.length > 0 ? "ghost" : "secondary"} onPress={() => router.push("/create-squad")} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.md },
  ways: { gap: space.sm },
});
