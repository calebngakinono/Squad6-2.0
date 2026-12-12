import type { OffProduct } from "@squad-six/shared";
import { CameraView, useCameraPermissions, type BarcodeScanningResult, type BarcodeSettings } from "expo-camera";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { lookupBarcode } from "@/features/nutrition/api";
import { itemFromProduct } from "@/features/nutrition/model";
import { addToPlate, newKey, replaceItem, startPlate } from "@/features/nutrition/plate";
import { SheetCancel } from "@/features/nutrition/ui";
import { useTheme } from "@/theme/theme";
import { radius, space, track } from "@/theme/tokens";

// Scan a packaged food's barcode. The label values come from Open Food Facts (a free, crowd-sourced
// database, credited below). A product with incomplete label values isn't guessed: the person can
// search for it or enter the numbers off the pack instead.

type Found = { code: string; product: NonNullable<OffProduct["product"]> };

// Defined once, outside the component. Options rebuilt on every render made the navigator render this
// screen again, endlessly; each pass handed the camera new settings, and on an iPhone the camera sessions
// piled up until iOS killed the frozen app (crash reports of 2026-12-11: 512 capture threads).
const SCREEN_OPTIONS = { headerShown: true, title: "Scan a barcode", headerLeft: () => <SheetCancel /> };
const SCANNER_SETTINGS = { barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e"] } satisfies BarcodeSettings;

export default function BarcodeScreen() {
  const t = useTheme();
  const params = useLocalSearchParams<{ add?: string; replace?: string }>();
  const [permission, requestPermission] = useCameraPermissions();
  const [phase, setPhase] = useState<"scanning" | "looking" | "missing" | "incomplete" | "error">("scanning");
  const [found, setFound] = useState<Found | null>(null);
  const handled = useRef(false);

  async function onScanned(result: BarcodeScanningResult) {
    if (handled.current) return;
    handled.current = true;
    setPhase("looking");
    try {
      const r = await lookupBarcode(result.data);
      if (!r.found) return setPhase("missing");
      const serving = r.product.serving_quantity && r.product.serving_quantity > 0 && r.product.serving_quantity <= 2000 ? r.product.serving_quantity : 100;
      const item = itemFromProduct(r.code, r.product, serving);
      if (!item) {
        setFound({ code: r.code, product: r.product });
        return setPhase("incomplete");
      }
      const plateItem = { ...item, key: newKey(), amount: item.amount ?? (serving === 100 ? "100 g" : null) };
      if (params.replace) {
        replaceItem(params.replace, plateItem);
        return router.back();
      }
      if (params.add === "1") {
        addToPlate(plateItem, "barcode");
        return router.back();
      }
      startPlate("barcode", [plateItem]);
      router.replace("/meal");
    } catch {
      setPhase("error");
    }
  }

  function again() {
    handled.current = false;
    setFound(null);
    setPhase("scanning");
  }

  const other = (
    <>
      <Button label="Photograph the label" onPress={() => router.replace({ pathname: "/read-label", params: { ...params, name: found?.product.product_name ?? "" } })} />
      <Button label="Scan again" variant="secondary" onPress={again} />
      <Button label="Enter the numbers" variant="ghost" onPress={() => router.replace({ pathname: "/quick-add", params: { ...params, name: found?.product.product_name ?? "" } })} />
    </>
  );
  const showingResult = permission?.granted === true && (phase === "missing" || phase === "incomplete" || phase === "error");

  return (
    <Screen header scroll={false} footer={showingResult ? other : undefined}>
      <Stack.Screen options={SCREEN_OPTIONS} />
      {!permission ? (
        <Loading label="Opening the camera" fill />
      ) : !permission.granted ? (
        <EmptyState
          title="Camera needed for barcodes"
          message="Squad Six uses the camera only while this screen is open, to read the barcode."
          action={permission.canAskAgain ? { label: "Allow camera", onPress: () => void requestPermission() } : { label: "Open Settings", onPress: () => void Linking.openSettings() }}
        />
      ) : phase === "scanning" ? (
        <View style={styles.fill}>
          <View style={[styles.camera, { backgroundColor: t.color.surfaceSunken }]}>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={SCANNER_SETTINGS}
              onBarcodeScanned={(r) => void onScanned(r)}
            />
            <View pointerEvents="none" style={styles.frame}>
              {(["topLeft", "topRight", "bottomLeft", "bottomRight"] as const).map((corner) => (
                <View key={corner} style={[styles.corner, styles[corner]]} />
              ))}
            </View>
          </View>
          <T variant="body" tone="textMuted" align="center">
            Line up the barcode inside the frame.
          </T>
          <T variant="caption" tone="textMuted" align="center">
            Product data from Open Food Facts (ODbL).
          </T>
        </View>
      ) : phase === "looking" ? (
        <Loading label="Looking it up" fill />
      ) : (
        <View style={styles.result}>
          {phase === "missing" ? <Notice tone="info" message="That product isn't in Open Food Facts yet. Photograph its nutrition label, or enter the numbers off the pack." /> : null}
          {phase === "incomplete" ? (
            <Notice tone="info" message={`${found?.product.product_name ?? "This product"} is missing some label values, so we won't guess them. Photograph the label, or enter the numbers off the pack.`} />
          ) : null}
          {phase === "error" ? <Notice message="Couldn't look it up. Check your connection and try again." /> : null}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, gap: space.md },
  camera: { flex: 1, borderRadius: radius.card, borderCurve: "continuous", overflow: "hidden", alignItems: "center", justifyContent: "center" },
  // A viewfinder: four chalk corners, drawn in the track's chalk so they read over any camera image.
  frame: { width: "78%", aspectRatio: 2 },
  corner: { position: "absolute", width: 36, height: 36, borderColor: track.chalk },
  topLeft: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: radius.tile },
  topRight: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: radius.tile },
  bottomLeft: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: radius.tile },
  bottomRight: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: radius.tile },
  result: { gap: space.lg, paddingTop: space.md },
});
