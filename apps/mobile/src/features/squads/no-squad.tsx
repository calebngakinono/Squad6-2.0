import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { T } from "@/components/screen-text";
import { space } from "@/theme/tokens";
import { squadApi, type MyPendingRequest } from "./api";
import { MyRequests } from "./my-requests";
import type { Act } from "./use-squad";

type Props = { asked: readonly MyPendingRequest[]; today: string; busy: boolean; act: Act };

/** The squads I have asked to join, and the two ways into one. */
export function NoSquad({ asked, today, busy, act }: Props) {
  const waiting = asked.length > 0;
  return (
    <View style={styles.block}>
      {waiting ? (
        <View>
          <MyRequests requests={asked} today={today} busy={busy} cancel={(id) => void act(() => squadApi.cancelRequest(id))} />
        </View>
      ) : null}
      <T tone="textSecondary">
        {waiting
          ? "The captain decides. Meanwhile your workouts keep counting for you, and you can ask up to three squads at once."
          : "Train with up to five teammates, or keep earning points on your own."}
      </T>
      <View style={styles.ways}>
        <Button label="Join with an invite code" variant={waiting ? "secondary" : "primary"} onPress={() => router.push("/join")} />
        <Button label="Start a squad" variant={waiting ? "ghost" : "secondary"} onPress={() => router.push("/create-squad")} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.md },
  ways: { gap: space.sm },
});
