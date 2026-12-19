import { nutritionAccessLine, type NutritionAccess } from "@squad-six/shared";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { layout } from "@/theme/tokens";
import { loadNutritionAccess } from "./api";

const date = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });

/**
 * Squad Six Nutrition status: whether I have it and today's photo estimates. Purchases aren't in the app yet
 * (no store products), so it never shows a Buy button; hidden if the status can't be loaded.
 */
export function NutritionAccessSection() {
  const [access, setAccess] = useState<NutritionAccess | null>(null);
  useEffect(() => {
    let live = true;
    void loadNutritionAccess().then((a) => live && setAccess(a));
    return () => {
      live = false;
    };
  }, []);
  if (!access) return null;
  return (
    <View style={{ gap: layout.headingGap }}>
      <SectionHeader title="Squad Six Nutrition" subtitle="Optional. It never changes points, rankings or awards." />
      <T variant="small" tone="textMuted">
        {nutritionAccessLine(access, date)}
      </T>
    </View>
  );
}
