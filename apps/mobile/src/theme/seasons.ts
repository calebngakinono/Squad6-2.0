import { periodById, type SeasonType } from "@squad-six/shared";

// The competition service owns the period. Editions are immutable. When a new collection
// launches, append its first season ID here and retain all earlier editions and files.
const firstLight = {
  winter: { accent: "#9ADFFA", icon: "snowflake", source: () => require("@/assets/images/seasons/first-light/alpine.webp") },
  spring: { accent: "#BBEF98", icon: "leaf.fill", source: () => require("@/assets/images/seasons/first-light/spring.webp") },
  summer: { accent: "#FFC48B", icon: "sun.max.fill", source: () => require("@/assets/images/seasons/first-light/summer.webp") },
  fall: { accent: "#FFC477", icon: "mountain.2.fill", source: () => require("@/assets/images/seasons/first-light/fall.webp") },
} as const satisfies Record<SeasonType, { accent: string; icon: string; source: () => number }>;

export function seasonPrint(periodId: string) {
  const period = periodById(periodId);
  if (!period.seasonType) throw new Error("Expected a season ID");
  return { ...firstLight[period.seasonType], edition: "first-light", period, season: period.seasonType };
}

export type SeasonPrint = ReturnType<typeof seasonPrint>;
