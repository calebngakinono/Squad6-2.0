import type { FoodRow, MealItem, SavedMealRow } from "@squad-six/shared";
import * as ImagePicker from "expo-image-picker";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import { Icon, type SFSymbol } from "@/components/icon";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { Loading } from "@/components/loading";
import { PressScale } from "@/components/press-scale";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { TextField } from "@/components/text-field";
import { useSession } from "@/lib/session";
import { loadSavedMeals, markSavedMealUsed, searchFoods } from "@/features/nutrition/api";
import { recentItems, useDiary } from "@/features/nutrition/diary";
import { displayName, itemFromFood, kcalText, portionLabel } from "@/features/nutrition/model";
import { addToPlate, newKey, replaceItem, startPlate, type PlateItem } from "@/features/nutrition/plate";
import { startPhotoScan } from "@/features/nutrition/scans";
import { useTheme } from "@/theme/theme";
import { layout, radius, space } from "@/theme/tokens";

// Log food: every way in, on one sheet. Search is at the top (USDA reference foods, offline-free), then
// the other ways (photo, barcode, a few words, the numbers off a label), then saved meals and foods
// logged lately for repeats. Photo estimates are one option among several, never the only way.
// Opened from a meal being checked (?add=1, or ?replace=<food> to fix one food), choosing a food adds it
// to that meal and comes back.

type Method = { key: string; title: string; detail: string; symbol: SFSymbol; onPress: () => void };

export default function LogFoodScreen() {
  const t = useTheme();
  const { session } = useSession();
  const diary = useDiary(session!.user.id);
  const params = useLocalSearchParams<{ add?: string; replace?: string; q?: string }>();
  const intoMeal = params.add === "1" || !!params.replace;
  const [query, setQuery] = useState(params.q ?? "");
  const [found, setFound] = useState<{ term: string; rows: FoodRow[] } | null>(null);
  const [searchError, setSearchError] = useState(false);
  const [saved, setSaved] = useState<SavedMealRow[]>([]);

  useEffect(() => {
    if (intoMeal) return;
    loadSavedMeals().then(setSaved, () => setSaved([]));
  }, [intoMeal]);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) return;
    let live = true;
    const timer = setTimeout(() => {
      searchFoods(term).then(
        (rows) => {
          if (!live) return;
          setFound({ term, rows });
          setSearchError(false);
        },
        () => live && setSearchError(true),
      );
    }, 220);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [query]);

  const searching = query.trim().length >= 2;
  // Results for what's typed now; older results stay hidden until the new ones arrive.
  const results = found && found.term === query.trim() ? found.rows : null;

  /** Puts a food on the meal being put together, then shows that meal. */
  function choose(item: PlateItem) {
    if (params.replace) {
      replaceItem(params.replace, item);
      return router.back();
    }
    if (params.add === "1") {
      addToPlate(item, "search");
      return router.back();
    }
    startPlate("search", [item]);
    router.replace("/meal");
  }

  function chooseFood(food: FoodRow) {
    const portion = food.portions[0];
    const grams = portion?.grams ?? 100;
    const amount = portion ? portionLabel(portion.label) : null;
    choose({ ...itemFromFood(food, grams, amount), key: newKey(), food, portions: food.portions.map((p) => ({ label: portionLabel(p.label), grams: p.grams })) });
  }

  function chooseRecent(i: MealItem) {
    choose({ ...i, key: newKey() });
  }

  function chooseSaved(m: SavedMealRow) {
    void markSavedMealUsed(m);
    startPlate("saved", m.items.map((i) => ({ ...i, key: newKey() })), { title: m.name, titleEdited: true });
    router.replace("/meal");
  }

  async function photo(source: "camera" | "library") {
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 1, exif: false };
    if (source === "camera") {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Camera is off for Squad Six", "Turn it on in the Settings app, or choose a photo you already took.");
        return;
      }
    }
    const result = source === "camera" ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    const uri = result.canceled ? null : result.assets[0]?.uri;
    if (!uri) return;
    startPhotoScan(uri);
    router.back();
  }

  const methods: Method[] = [
    ...(intoMeal
      ? []
      : [
          { key: "camera", title: "Scan a meal", detail: "Take a photo for an estimate you can check", symbol: "camera.fill" as const, onPress: () => void photo("camera") },
          { key: "library", title: "Choose a photo", detail: "A meal photo you already took", symbol: "photo.on.rectangle" as const, onPress: () => void photo("library") },
        ]),
    { key: "barcode", title: "Scan a barcode", detail: "Packaged food, from its label", symbol: "barcode.viewfinder", onPress: () => router.push({ pathname: "/barcode", params: params.replace ? { replace: params.replace } : intoMeal ? { add: "1" } : {} }) },
    ...(intoMeal
      ? []
      : [{ key: "describe", title: "Describe it", detail: "“Two eggs, toast and a latte”", symbol: "text.bubble" as const, onPress: () => router.push("/describe-meal") }]),
    { key: "label", title: "Read a label", detail: "Photograph the nutrition panel on the pack", symbol: "doc.text.viewfinder", onPress: () => router.push({ pathname: "/read-label", params: params.replace ? { replace: params.replace } : intoMeal ? { add: "1" } : {} }) },
    { key: "manual", title: "Enter the numbers", detail: "From a label or menu, or your own estimate", symbol: "number", onPress: () => router.push({ pathname: "/quick-add", params: params.replace ? { replace: params.replace } : intoMeal ? { add: "1" } : {} }) },
  ];

  const recents = recentItems(diary, 8);

  return (
    <Screen header>
      <Stack.Screen
        options={{
          headerShown: true,
          title: params.replace ? "Find the food" : intoMeal ? "Add a food" : "Log food",
          presentation: "modal",
          headerLeft: () => (
            <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={space.sm} style={styles.headerButton}>
              <T variant="label" tone="accent">
                Cancel
              </T>
            </Pressable>
          ),
        }}
      />
      <TextField
        label="Search foods"
        value={query}
        onChangeText={setQuery}
        placeholder="Banana, chicken curry, oat milk…"
        autoCorrect={false}
        autoFocus={!!params.replace}
        returnKeyType="search"
        clearButtonMode="while-editing"
      />

      {searching ? (
        <View style={styles.section}>
          {searchError ? <Notice message="Search isn't reachable right now. Check your connection, or enter the numbers." /> : null}
          {results === null && !searchError ? <Loading label="Searching" /> : null}
          {results && results.length === 0 ? (
            <T variant="body" tone="textMuted">
              No match for “{query.trim()}”. Try a simpler word (“rice” rather than a dish name), or enter the numbers.
            </T>
          ) : null}
          {results && results.length > 0 ? (
            <ListGroup>
              {results.map((f, i) => (
                <ListRow
                  key={f.id}
                  title={displayName(f.name)}
                  titleLines={2}
                  subtitle={`${Math.round(f.kcal_100g)} kcal per 100 g${f.portions[0] ? ` · ${portionLabel(f.portions[0].label)}` : ""}`}
                  onPress={() => chooseFood(f)}
                  divider={i > 0}
                  inset
                />
              ))}
            </ListGroup>
          ) : null}
          <T variant="caption" tone="textMuted">
            Reference values from USDA FoodData Central.
          </T>
        </View>
      ) : (
        <>
          {!intoMeal ? (
            <PressScale
              accessibilityRole="button"
              accessibilityLabel="Scan a meal"
              accessibilityHint="Take a photo for an estimate you check before saving"
              onPress={() => void photo("camera")}
              style={[styles.scan, { backgroundColor: t.color.board }]}
            >
              <View style={[styles.scanIcon, { backgroundColor: t.color.boardFill }]}>
                <Icon name="camera.fill" size={26} color={t.color.onAccent} />
              </View>
              <View style={styles.scanText}>
                <T variant="headline" tone="onBoard">
                  Scan a meal
                </T>
                <T variant="small" tone="onBoardMuted">
                  An estimate from a photo. You check every food before it’s saved.
                </T>
              </View>
            </PressScale>
          ) : null}

          <ListGroup>
            {methods
              .filter((m) => m.key !== "camera")
              .map((m, i) => (
                <ListRow
                  key={m.key}
                  title={m.title}
                  subtitle={m.detail}
                  leading={<Icon name={m.symbol} size={20} color={t.color.accentText} />}
                  onPress={m.onPress}
                  chevron
                  divider={i > 0}
                  inset
                />
              ))}
          </ListGroup>

          {saved.length > 0 ? (
            <View style={styles.section}>
              <SectionHeader title="Saved meals" />
              <ListGroup>
                {saved.slice(0, 8).map((m, i) => (
                  <ListRow
                    key={m.id}
                    title={m.name}
                    subtitle={`${m.items.length} ${m.items.length === 1 ? "food" : "foods"}`}
                    value={`${kcalText(m.items.reduce((s, x) => s + x.kcal, 0), m.items.some((x) => x.estimated))} kcal`}
                    figure
                    onPress={() => chooseSaved(m)}
                    divider={i > 0}
                    inset
                  />
                ))}
              </ListGroup>
            </View>
          ) : null}

          {recents.length > 0 ? (
            <View style={styles.section}>
              <SectionHeader title="Logged lately" />
              <ListGroup>
                {recents.map((r, i) => (
                  <ListRow
                    key={`${r.name}-${i}`}
                    title={r.name}
                    subtitle={r.amount ?? (r.grams ? `${Math.round(r.grams)} g` : undefined)}
                    value={`${kcalText(r.kcal, r.estimated)} kcal`}
                    figure
                    onPress={() => chooseRecent(r)}
                    divider={i > 0}
                    inset
                  />
                ))}
              </ListGroup>
            </View>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerButton: { minHeight: 44, justifyContent: "center" },
  section: { gap: layout.headingGap },
  scan: { flexDirection: "row", alignItems: "center", gap: space.md, padding: layout.cardPadding, borderRadius: radius.card, borderCurve: "continuous" },
  scanIcon: { width: 56, height: 56, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  scanText: { flex: 1, gap: space.xxs },
});
