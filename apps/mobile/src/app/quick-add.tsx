import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { Choice, ChoiceGroup } from "@/components/choice";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { TextField } from "@/components/text-field";
import { macroCalories } from "@/features/nutrition/model";
import { addToPlate, newKey, replaceItem, startPlate, type PlateItem } from "@/features/nutrition/plate";
import { SheetCancel } from "@/features/nutrition/ui";
import { useTheme } from "@/theme/theme";
import { space } from "@/theme/tokens";

// Enter the numbers yourself: off a label or a menu, or your own estimate. Calories are needed; protein,
// carbs and fat are optional (left empty they count as 0 and the food is marked as your estimate). The
// server refuses numbers that can't add up (more calories from macros than the total allows).

const num = (s: string) => {
  const n = Number(s.replace(",", "."));
  return s.trim() === "" || !Number.isFinite(n) ? null : n;
};

export default function QuickAddScreen() {
  const t = useTheme();
  const params = useLocalSearchParams<{
    add?: string;
    replace?: string;
    name?: string;
    // Filled in from a label photo (read-label), for the person to check.
    kcal?: string;
    protein?: string;
    carbs?: string;
    fat?: string;
    grams?: string;
    amount?: string;
    fromLabel?: string;
  }>();
  const fromPhoto = params.fromLabel === "1";
  const [name, setName] = useState(params.name ?? "");
  const [kcal, setKcal] = useState(params.kcal ?? "");
  const [protein, setProtein] = useState(params.protein ?? "");
  const [carbs, setCarbs] = useState(params.carbs ?? "");
  const [fat, setFat] = useState(params.fat ?? "");
  const [grams, setGrams] = useState(params.grams ?? "");
  const [fromLabel, setFromLabel] = useState(true);
  const [error, setError] = useState<string | null>(null);

  function add() {
    const k = num(kcal);
    const p = num(protein) ?? 0;
    const c = num(carbs) ?? 0;
    const f = num(fat) ?? 0;
    const g = num(grams);
    if (!name.trim()) return setError("Give it a name.");
    if (k === null || k < 0 || k > 5000) return setError("Calories should be a number from 0 to 5,000.");
    if (p < 0 || c < 0 || f < 0 || p > 500 || c > 800 || f > 500) return setError("Check protein, carbs and fat.");
    if (g !== null && (g <= 0 || g > 5000)) return setError("Weight should be between 1 and 5,000 g, or empty.");
    if (macroCalories({ protein_g: p, carbs_g: c, fat_g: f }) > k * 1.3 + 25) return setError("Protein, carbs and fat add up to more calories than that. Check the numbers.");
    const missingMacros = protein.trim() === "" || carbs.trim() === "" || fat.trim() === "";
    const item: PlateItem = {
      key: newKey(),
      name: name.trim().slice(0, 80),
      amount: params.amount?.trim() ? params.amount.trim().slice(0, 40) : null,
      grams: g,
      kcal: Math.round(k * 10) / 10,
      protein_g: Math.round(p * 10) / 10,
      carbs_g: Math.round(c * 10) / 10,
      fat_g: Math.round(f * 10) / 10,
      source: fromLabel ? "label" : "manual",
      source_ref: null,
      confidence: null,
      estimated: !fromLabel || missingMacros,
    };
    if (params.replace) replaceItem(params.replace, item);
    else if (params.add === "1") addToPlate(item, "manual");
    else {
      startPlate("manual", [item]);
      return router.replace("/meal");
    }
    router.back();
  }

  return (
    <Screen header footer={<Button label={params.replace || params.add ? "Add to meal" : "Next"} onPress={add} />}>
      <Stack.Screen options={{ headerShown: true, title: "Enter the numbers", headerLeft: () => <SheetCancel /> }} />
      {fromPhoto ? <Notice tone="info" message="Read from your photo of the label. Check each number against the pack before adding." /> : null}
      <TextField label="Food" value={name} onChangeText={setName} placeholder="Protein bar, pad thai…" maxLength={80} />
      <TextField label="Calories" value={kcal} onChangeText={setKcal} keyboardType="decimal-pad" placeholder="kcal" />
      <View style={styles.row}>
        <View style={styles.flex}>
          <TextField label="Protein" value={protein} onChangeText={setProtein} keyboardType="decimal-pad" placeholder="g" />
        </View>
        <View style={styles.flex}>
          <TextField label="Carbs" value={carbs} onChangeText={setCarbs} keyboardType="decimal-pad" placeholder="g" />
        </View>
        <View style={styles.flex}>
          <TextField label="Fat" value={fat} onChangeText={setFat} keyboardType="decimal-pad" placeholder="g" />
        </View>
      </View>
      <TextField label="Weight (optional)" helper="With a weight you can change the portion later." value={grams} onChangeText={setGrams} keyboardType="decimal-pad" placeholder="g" error={error} />
      <View style={[styles.choices, { borderTopColor: t.color.borderStrong }]}>
        <T variant="heading" accessibilityRole="header">Where are these numbers from?</T>
        <ChoiceGroup>
          <Choice label="A label or menu" selected={fromLabel} onPress={() => setFromLabel(true)} radio />
          <Choice label="My own estimate" detail="Shown with ≈ in your diary" selected={!fromLabel} onPress={() => setFromLabel(false)} radio />
        </ChoiceGroup>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: "row", gap: space.sm },
  choices: { gap: space.sm, paddingTop: space.sm },
});
