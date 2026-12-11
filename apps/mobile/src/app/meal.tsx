import { MEAL_SLOTS } from "@squad-six/shared";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { Alert, Image, Pressable, StyleSheet, View } from "react-native";
import { Badge } from "@/components/badge";
import { Button } from "@/components/button";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { Segmented } from "@/components/segmented";
import { TextField } from "@/components/text-field";
import { useSession } from "@/lib/session";
import { requestScan, saveMealForLater, SCAN_ERROR_TEXT, uploadMealPhoto } from "@/features/nutrition/api";
import { itemsFromEstimate } from "@/features/nutrition/scans";
import { deleteMeal, saveMeal } from "@/features/nutrition/diary";
import { gramStep, kcalText, SLOT_LABEL, sum } from "@/features/nutrition/model";
import { autoTitle, regram, removeItem, replaceItem, toPayload, updatePlate, usePlate, type PlateItem } from "@/features/nutrition/plate";
import { useMealPhoto } from "@/features/nutrition/meal-photo";
import { Figure, MacroRow, SheetCancel, sourceText, Stepper } from "@/features/nutrition/ui";
import { useTheme } from "@/theme/theme";
import { radius, space, state } from "@/theme/tokens";

// Check a meal before it goes in the diary. Every food shows where its numbers came from; estimates are
// marked and the unsure ones are flagged first, because a photo can't weigh food. Portions change with
// − / + or a common serving; a food the estimate couldn't match has no numbers until it's found or typed
// in. Nothing is saved until Save; going back leaves the draft behind, and every way in starts a fresh one.

/** Back to the diary, past any log-food screens that led here. */
const done = () => router.dismissTo("/nutrition");

const SLOT_OPTIONS = MEAL_SLOTS.map((s) => ({ value: s, label: SLOT_LABEL[s] }));

export default function MealScreen() {
  const t = useTheme();
  const { session } = useSession();
  const userId = session!.user.id;
  const plate = usePlate();
  const [busy, setBusy] = useState<"save" | "later" | "fix" | null>(null);
  const [fix, setFix] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const savedPhoto = useMealPhoto(plate?.photoUri ? null : (plate?.photoPath ?? null));

  if (!plate) return <Screen header><Stack.Screen options={{ headerShown: true, title: "Meal" }} /></Screen>;

  const photo = plate.photoUri ?? savedPhoto;
  const totals = sum(plate.items.filter((i) => !i.needsMatch));
  const estimated = plate.items.some((i) => i.estimated);
  const unsure = plate.items.filter((i) => i.confidence === "low" || i.needsMatch).length;

  async function save() {
    if (!plate) return;
    const checked = toPayload(plate);
    if ("problem" in checked) return setProblem(checked.problem);
    setBusy("save");
    let photoPath = plate.photoPath;
    let photoNote: string | null = null;
    if (plate.photoUri && !photoPath) {
      try {
        photoPath = await uploadMealPhoto(userId, plate.photoUri);
      } catch {
        photoNote = "The photo couldn't be uploaded, so the meal was saved without it.";
      }
    }
    const result = saveMeal({ ...checked.payload, photo_path: photoPath });
    setBusy(null);
    if (!result.ok) return setProblem(result.message);
    if (photoNote) Alert.alert("Saved without the photo", photoNote);
    done();
  }

  /** Re-estimates the estimated foods with the person's correction ("half that rice", "it was fried"). */
  async function applyFix() {
    if (!plate || fix.trim().length < 2) return;
    const estimates = plate.items.filter((i) => i.source === "estimate");
    const kept = plate.items.filter((i) => i.source !== "estimate");
    const listed = estimates.map((i) => `${i.name} (about ${Math.round(i.grams ?? 0)} g)`).join(", ");
    const text = `The meal was estimated as: ${listed}. The person corrects it: ${fix.trim()}`.slice(0, 500);
    setBusy("fix");
    setProblem(null);
    const answer = await requestScan({ kind: "text", text });
    if (!answer.ok) {
      setBusy(null);
      return setProblem(SCAN_ERROR_TEXT[answer.error]);
    }
    if (answer.result.status !== "ok") {
      setBusy(null);
      return setProblem(answer.result.message);
    }
    const fresh = await itemsFromEstimate(answer.result.foods);
    const items = [...fresh, ...kept];
    updatePlate({ items, questions: answer.result.questions, title: plate.titleEdited ? plate.title : autoTitle(items) });
    setFix("");
    setBusy(null);
  }

  async function later() {
    if (!plate) return;
    const checked = toPayload(plate);
    if ("problem" in checked) return setProblem(checked.problem);
    setBusy("later");
    try {
      await saveMealForLater(userId, checked.payload.title, checked.payload.items);
      Alert.alert("Saved for later", "It's under Saved meals when you log food.");
    } catch {
      setProblem("Couldn't save it for later. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  }

  function remove() {
    if (!plate) return;
    const id = plate.clientId;
    Alert.alert("Delete this meal?", "It comes off your diary for that day.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          deleteMeal(id);
          done();
        },
      },
    ]);
  }

  return (
    <Screen
      header
      footer={
        <>
          <Button label={plate.editing ? "Save changes" : "Save to diary"} busy={busy === "save"} disabled={plate.items.length === 0 || busy !== null} onPress={() => void save()} />
          <View style={styles.footerRow}>
            <View style={styles.flex}>
              <Button label="Save for later" variant="ghost" busy={busy === "later"} disabled={plate.items.length === 0 || busy !== null} onPress={() => void later()} />
            </View>
            {plate.editing ? (
              <View style={styles.flex}>
                <Button label="Delete" variant="destructiveGhost" onPress={remove} />
              </View>
            ) : null}
          </View>
        </>
      }
    >
      <Stack.Screen options={{ headerShown: true, title: plate.editing ? "Edit meal" : "Check your meal", headerLeft: () => <SheetCancel /> }} />

      {photo ? <Image source={{ uri: photo }} style={styles.photo} resizeMode="cover" accessibilityLabel="Your meal photo" /> : null}

      {problem ? <Notice message={problem} /> : null}

      <View style={styles.total} accessible accessibilityLabel={`Total ${estimated ? "about " : ""}${Math.round(totals.kcal)} calories`}>
        <Figure size={72}>{`${kcalText(totals.kcal, estimated)}`}</Figure>
        <T variant="heading" tone="textMuted">
          kcal in this meal
        </T>
      </View>
      <MacroRow eaten={totals} target={null} estimated={estimated} />

      {plate.method === "photo" || plate.method === "describe" ? (
        <Notice
          tone={unsure > 0 ? "warning" : "info"}
          message={
            plate.items.length === 0
              ? "No foods yet. Add them with search, a barcode or the numbers."
              : unsure > 0
                ? `${unsure} ${unsure === 1 ? "food needs" : "foods need"} a look. Estimates guess the portion, so adjust anything that's off.`
                : "These are estimates. Adjust any portion that looks off before saving."
          }
        />
      ) : null}

      {plate.questions.length > 0 ? (
        <View style={[styles.questions, { backgroundColor: t.color.surfaceSunken }]}>
          <T variant="label">Worth checking</T>
          {plate.questions.map((q) => (
            <T key={q} variant="small" tone="textMuted">
              {q}
            </T>
          ))}
          <T variant="caption" tone="textMuted">
            Add oil, butter or sauce as its own food if it was used.
          </T>
        </View>
      ) : null}

      {plate.items.some((i) => i.source === "estimate") ? (
        <View style={styles.fix}>
          <TextField
            label="Something off? Say what to change"
            value={fix}
            onChangeText={setFix}
            placeholder="Half that rice, and it was fried in oil"
            maxLength={200}
            returnKeyType="send"
            onSubmitEditing={() => void applyFix()}
          />
          {fix.trim().length >= 2 ? <Button label="Fix the estimate" variant="secondary" busy={busy === "fix"} disabled={busy !== null} onPress={() => void applyFix()} /> : null}
        </View>
      ) : null}

      <TextField label="Name" value={plate.title} onChangeText={(title) => updatePlate({ title, titleEdited: true })} maxLength={80} returnKeyType="done" />
      <Segmented label="Meal" options={SLOT_OPTIONS} value={plate.slot} onChange={(slot) => updatePlate({ slot })} />

      <View style={styles.items}>
        {plate.items.length > 0 ? (
          <View style={[styles.lanes, { backgroundColor: t.color.surface }]}>
            {plate.items.map((item, i) => (
              <ItemCard key={item.key} item={item} last={i === plate.items.length - 1} />
            ))}
          </View>
        ) : null}
        <Button
          label="Add a food"
          variant="secondary"
          onPress={() => router.push({ pathname: "/log-food", params: { add: "1" } })}
          accessibilityHint="Search, scan a barcode or enter the numbers"
        />
      </View>

    </Screen>
  );
}

function ItemCard({ item, last }: { item: PlateItem; last: boolean }) {
  const t = useTheme();
  const approx = item.estimated ? "≈ " : "";

  function setGrams(grams: number, amount: string | null = null) {
    const g = Math.max(1, Math.min(5000, Math.round(grams)));
    replaceItem(item.key, regram(item, g, amount));
  }

  if (item.needsMatch) {
    return (
      <View style={[styles.item, !last && { borderBottomColor: t.color.border, borderBottomWidth: StyleSheet.hairlineWidth }]}>
        <View style={styles.itemHead}>
          <T variant="headline" style={styles.flex} numberOfLines={2}>
            {item.name}
          </T>
          <Badge label="No numbers yet" tone="warning" />
        </View>
        <T variant="small" tone="textMuted">
          {`Looks like about ${Math.round(item.grams ?? 0)} g, but there's no reference food for it. Find it or enter the numbers; we won't guess them.`}
        </T>
        <View style={styles.itemActions}>
          <View style={styles.flex}>
            <Button label="Find it" variant="secondary" onPress={() => router.push({ pathname: "/log-food", params: { replace: item.key, q: item.lookup?.split(",")[0] ?? item.name } })} />
          </View>
          <View style={styles.flex}>
            <Button label="Enter numbers" variant="secondary" onPress={() => router.push({ pathname: "/quick-add", params: { replace: item.key, name: item.name } })} />
          </View>
        </View>
        <Pressable accessibilityRole="button" onPress={() => removeItem(item.key)} hitSlop={space.sm} style={({ pressed }) => [styles.link, pressed && { opacity: state.pressedOpacity }]}>
          <T variant="small" tone="danger">
            Remove
          </T>
        </Pressable>
      </View>
    );
  }

  const scalable = item.grams !== null;
  return (
    <View style={[styles.item, !last && { borderBottomColor: t.color.border, borderBottomWidth: StyleSheet.hairlineWidth }]}>
      <View style={styles.itemHead}>
        <T variant="headline" style={styles.flex} numberOfLines={2}>
          {item.name}
        </T>
        <T variant="metric" numeric maxFontSizeMultiplier={1.3}>
          {`${approx}${Math.round(item.kcal)}`}
          <T variant="small" tone="textMuted">{" kcal"}</T>
        </T>
      </View>
      <View style={styles.itemMeta}>
        {item.confidence === "low" ? <Badge label="Unsure" tone="warning" /> : null}
        <T variant="caption" tone="textMuted" style={styles.flex}>
          {sourceText(item)}
        </T>
      </View>
      <T variant="small" tone="textMuted" numeric>
        {`${approx}P ${Math.round(item.protein_g)} g · C ${Math.round(item.carbs_g)} g · F ${Math.round(item.fat_g)} g`}
      </T>
      {scalable ? (
        <View style={styles.portionRow}>
          <Stepper
            value={String(Math.round(item.grams ?? 0))}
            unit="g"
            label={item.name}
            onMinus={() => setGrams((item.grams ?? 0) - gramStep(item.grams ?? 0))}
            onPlus={() => setGrams((item.grams ?? 0) + gramStep(item.grams ?? 0))}
          />
          {item.amount ? (
            <T variant="small" tone="textMuted" style={styles.flex} numberOfLines={1}>
              {item.amount}
            </T>
          ) : null}
        </View>
      ) : (
        <T variant="small" tone="textMuted">
          {item.amount ?? "One serving"}
        </T>
      )}
      {item.portions && item.portions.length > 1 ? (
        <View style={styles.chips}>
          {item.portions.slice(0, 5).map((p) => {
            const on = item.amount === p.label && Math.round(item.grams ?? 0) === Math.round(p.grams);
            return (
              <Pressable
                key={p.label}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => setGrams(p.grams, p.label)}
                style={({ pressed }) => [styles.chip, { backgroundColor: on ? t.color.accentSoft : pressed ? t.color.surfacePressed : t.color.surfaceSunken }]}
              >
                <T variant="small" tone={on ? "accent" : "text"} numberOfLines={1}>
                  {p.label}
                </T>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      <View style={styles.itemLinks}>
        {item.source === "estimate" ? (
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Search for the right food"
            onPress={() => router.push({ pathname: "/log-food", params: { replace: item.key, q: item.lookup?.split(",")[0] ?? item.name } })}
            hitSlop={space.sm}
            style={({ pressed }) => [styles.link, pressed && { opacity: state.pressedOpacity }]}
          >
            <T variant="small" tone="link">
              Wrong food?
            </T>
          </Pressable>
        ) : null}
        <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${item.name}`} onPress={() => removeItem(item.key)} hitSlop={space.sm} style={({ pressed }) => [styles.link, pressed && { opacity: state.pressedOpacity }]}>
          <T variant="small" tone="danger">
            Remove
          </T>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  footerRow: { flexDirection: "row", gap: space.sm },
  fix: { gap: space.sm },
  photo: { width: "100%", aspectRatio: 4 / 3, borderRadius: radius.card, borderCurve: "continuous" },
  questions: { borderRadius: radius.tile, borderCurve: "continuous", padding: space.md, gap: space.xs },
  items: { gap: space.sm },
  lanes: { borderRadius: radius.card, borderCurve: "continuous", paddingHorizontal: space.md, overflow: "hidden" },
  item: { paddingVertical: space.md, gap: space.sm },
  itemHead: { flexDirection: "row", alignItems: "flex-start", gap: space.sm },
  itemMeta: { flexDirection: "row", alignItems: "center", gap: space.sm },
  itemActions: { flexDirection: "row", gap: space.sm },
  portionRow: { flexDirection: "row", alignItems: "center", gap: space.md },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.xs },
  chip: { paddingHorizontal: space.sm + space.xs, minHeight: 32, justifyContent: "center", borderRadius: radius.pill, maxWidth: "100%" },
  itemLinks: { flexDirection: "row", gap: space.lg },
  link: { minHeight: 32, justifyContent: "center" },
  total: { gap: space.xxs },
});
