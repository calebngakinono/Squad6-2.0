import { router, Stack } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { TextField } from "@/components/text-field";
import { requestScan, SCAN_ERROR_TEXT } from "@/features/nutrition/api";
import { startPlate } from "@/features/nutrition/plate";
import { itemsFromEstimate } from "@/features/nutrition/scans";
import { SheetCancel } from "@/features/nutrition/ui";
import { space } from "@/theme/tokens";

// Describe a meal in a few words ("two eggs, toast with butter, a flat white"). The words get the same
// treatment as a photo: foods and portions are estimated, each is matched to a USDA reference food, and
// the person checks the result before it's saved. When estimates are off, it says so and points to search.

export default function DescribeMealScreen() {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function estimate() {
    const words = text.trim();
    if (words.length < 2) return;
    setBusy(true);
    setProblem(null);
    const answer = await requestScan({ kind: "text", text: words });
    if (!answer.ok) {
      setBusy(false);
      return setProblem(SCAN_ERROR_TEXT[answer.error]);
    }
    const r = answer.result;
    if (r.status !== "ok") {
      setBusy(false);
      return setProblem(r.message);
    }
    const items = await itemsFromEstimate(r.foods);
    setBusy(false);
    startPlate("describe", items, { title: r.title, questions: r.questions, note: words.slice(0, 200) });
    router.replace("/meal");
  }

  return (
    <Screen header footer={<Button label="Estimate" busy={busy} disabled={text.trim().length < 2} onPress={() => void estimate()} />}>
      <Stack.Screen options={{ headerShown: true, title: "Describe it", headerLeft: () => <SheetCancel /> }} />
      <T variant="display" accessibilityRole="header" maxFontSizeMultiplier={1.2} style={styles.headline}>
        Say it in a few words
      </T>
      <TextField
        label="What did you have?"
        helper="Amounts help: “a large bowl”, “2 slices”, “about 200 g”. Mention oil, butter and sauces."
        value={text}
        onChangeText={setText}
        placeholder="Two eggs, toast with butter and a flat white"
        multiline
        maxLength={500}
        autoFocus
      />
      {problem ? (
        <View style={styles.problem}>
          <Notice tone="info" message={problem} action={{ label: "Search instead", onPress: () => router.back() }} />
        </View>
      ) : null}
      <T variant="caption" tone="textMuted">
        You’ll see each food and its portion to check before anything is saved.
      </T>
    </Screen>
  );
}

const styles = StyleSheet.create({
  problem: { gap: space.sm },
  headline: { fontSize: 44, lineHeight: 44, textTransform: "uppercase", letterSpacing: -0.3 },
});
