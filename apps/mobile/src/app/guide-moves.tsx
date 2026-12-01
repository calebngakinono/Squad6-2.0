import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { TextField } from "@/components/text-field";
import { useSession } from "@/lib/session";
import { addMove, type GuideTarget } from "@/features/guide/actions";
import { useGuideMemory } from "@/features/guide/store";
import { movesFor } from "@/features/guide/templates";
import { useWorkout } from "@/features/workout/use-workout";

// Pick a move for a circuit or a pose for a flow, or type your own.
export default function GuideMovesScreen() {
  const { target: raw } = useLocalSearchParams<{ target?: string }>();
  const target: GuideTarget = raw === "live" ? "live" : "draft";
  const { session } = useSession();
  const { draft } = useGuideMemory(session!.user.id);
  const { workout } = useWorkout();
  const [query, setQuery] = useState("");
  const plan = target === "draft" ? draft?.plan : workout?.guide?.plan;
  if (!plan) {
    return (
      <Screen header>
        <Stack.Screen options={{ headerShown: true, title: "Add" }} />
        <T tone="textMuted">There is no plan open.</T>
      </Screen>
    );
  }
  const yoga = plan.activity === "yoga";
  const q = query.trim();
  const list = movesFor(plan.activity).filter((m) => !q || m.toLowerCase().includes(q.toLowerCase()));
  const exact = list.some((m) => m.toLowerCase() === q.toLowerCase());
  const pick = (move: string) => {
    addMove(target, plan, move.slice(0, 60));
    router.back();
  };

  return (
    <Screen header>
      <Stack.Screen options={{ headerShown: true, title: yoga ? "Add a pose" : "Add a move", presentation: "modal" }} />
      <TextField label={yoga ? "Search or name a pose" : "Search or name a move"} value={query} onChangeText={setQuery} autoCorrect={false} clearButtonMode="while-editing" />
      {q && !exact ? (
        <ListGroup>
          <ListRow inset divider={false} highlighted title={`Add “${q}”`} subtitle="Your own, timed like the others" onPress={() => pick(q)} />
        </ListGroup>
      ) : null}
      <ListGroup>
        {list.map((m, k) => (
          <ListRow key={m} inset title={m} divider={k < list.length - 1} onPress={() => pick(m)} />
        ))}
      </ListGroup>
    </Screen>
  );
}
