import * as ImagePicker from "expo-image-picker";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { bytesToBase64 } from "@/lib/jpeg";
import { preparePhoto } from "@/features/photos/api";
import { requestLabel, SCAN_ERROR_TEXT } from "@/features/nutrition/api";
import { SheetCancel } from "@/features/nutrition/ui";
import { useTheme } from "@/theme/theme";
import { space } from "@/theme/tokens";

// Read a nutrition label from a photo, for packaged food whose barcode isn't known. The printed values
// are copied (never estimated) and open in "Enter the numbers" for the person to check against the pack
// before anything is added. The photo isn't kept.

const r1 = (n: number) => Math.round(n * 10) / 10;

export default function ReadLabelScreen() {
  const t = useTheme();
  const params = useLocalSearchParams<{ add?: string; replace?: string; name?: string }>();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function read(source: "camera" | "library") {
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 1, exif: false };
    if (source === "camera") {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) return Alert.alert("Camera is off for Squad Six", "Turn it on in the Settings app, or choose a photo of the label.");
    }
    const picked = source === "camera" ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    const uri = picked.canceled ? null : picked.assets[0]?.uri;
    if (!uri) return;
    setBusy(true);
    setProblem(null);
    try {
      const photo = await preparePhoto(uri, "meal-photos");
      const answer = await requestLabel(bytesToBase64(photo.bytes));
      if (!answer.ok) return setProblem(SCAN_ERROR_TEXT[answer.error]);
      const r = answer.result;
      if (r.status !== "ok") return setProblem(r.message);
      // Per 100 g: shown at one serving when the label gives its weight, else at 100 g.
      const grams = r.basis === "100g" ? (r.serving_grams ?? 100) : r.serving_grams;
      const k = r.basis === "100g" ? (grams ?? 100) / 100 : 1;
      router.replace({
        pathname: "/quick-add",
        params: {
          ...(params.replace ? { replace: params.replace } : params.add ? { add: params.add } : {}),
          name: params.name || r.name,
          kcal: String(r1(r.values.kcal * k)),
          protein: String(r1(r.values.protein_g * k)),
          carbs: String(r1(r.values.carbs_g * k)),
          fat: String(r1(r.values.fat_g * k)),
          grams: grams ? String(grams) : "",
          amount: r.serving_text ?? (r.basis === "100g" && !r.serving_grams ? "100 g" : ""),
          fromLabel: "1",
        },
      });
    } catch {
      setProblem("That photo couldn't be read. Try another one.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen
      header
      footer={
        <>
          <Button label="Photograph the label" busy={busy} onPress={() => void read("camera")} />
          <Button label="Choose a photo" variant="ghost" disabled={busy} onPress={() => void read("library")} />
        </>
      }
    >
      <Stack.Screen options={{ headerShown: true, title: "Read a label", headerLeft: () => <SheetCancel /> }} />
      <View style={[styles.art, { borderTopColor: t.color.borderStrong }]}>
        <Icon name="doc.text.viewfinder" size={44} color={t.color.text} />
        <T variant="display" accessibilityRole="header" maxFontSizeMultiplier={1.2} style={styles.headline}>
          The nutrition panel, flat and close
        </T>
        <T variant="body" tone="textMuted">
          We copy what’s printed: calories, protein, carbs and fat. You check every number before it’s added.
        </T>
      </View>
      {problem ? <Notice tone="info" message={problem} action={{ label: "Type the numbers", onPress: () => router.replace({ pathname: "/quick-add", params }) }} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  art: { gap: space.md, paddingTop: space.lg, borderTopWidth: 2 },
  headline: { fontSize: 44, lineHeight: 44, textTransform: "uppercase", letterSpacing: -0.3 },
});
