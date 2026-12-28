import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { SectionHeader } from "@/components/section-header";
import { space } from "@/theme/tokens";
import { ExerciseLine } from "./exercise-line";
import { exerciseByName } from "./library";
import { setsLine } from "./lines";
import { RECORD_LABEL, type RecordKind, type SetValues } from "./records";
import type { WeightUnit } from "./units";

type Props = {
  exercises: readonly { name: string; sets: readonly SetValues[]; record?: RecordKind }[];
  unit: WeightUnit;
  action?: { label: string; onPress: () => void };
};

// The exercises of a finished workout with their sets as they were logged. A new best stands in gold.
export function WhatYouDid({ exercises, unit, action }: Props) {
  return (
    <View>
      <View style={styles.heading}>
        <SectionHeader title="What you did" subtitle="Entered by you. Weight is never used for points." action={action} />
      </View>
      {exercises.map(({ name, sets, record }, k) => {
        const exercise = exerciseByName(name);
        return (
          <ExerciseLine
            key={`${name}${k}`}
            name={exercise?.name ?? name}
            exercise={exercise}
            detail={setsLine(sets, unit)}
            note={record && RECORD_LABEL[record]}
            best
            icon="chevron.right"
            hint="Opens this exercise"
            onPress={() => router.push({ pathname: "/exercise", params: exercise ? { id: exercise.id } : { name } })}
            divider={k < exercises.length - 1}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { paddingBottom: space.xs },
});
