import { awardPeriod, awardPlace, CABINET_SECTIONS, type AchievementDefinition, type EarnedAchievement } from "@squad-six/shared";

// What an athlete or a squad has won, in the order it stands on their shelf. Pure, so it is unit-tested.

export type Cabinet = { earned: EarnedAchievement[]; defs: Map<string, AchievementDefinition> };

const rank = ({ kind }: AchievementDefinition) => CABINET_SECTIONS.findIndex((s) => s.kinds.includes(kind));

/** Titles first, then monthly awards, and so on. Within a kind, what came last. */
export const shelfOf = ({ earned, defs }: Cabinet): { award: EarnedAchievement; def: AchievementDefinition }[] =>
  earned
    .flatMap((award) => {
      const def = defs.get(award.definition_key);
      return def ? [{ award, def }] : [];
    })
    .sort((a, b) => rank(a.def) - rank(b.def) || b.award.earned_at.localeCompare(a.award.earned_at));

export const earnedDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

/** The line under a print. An award has its month or season on the print already, so this says where it was won. */
export const underPrint = (award: EarnedAchievement): string => awardPlace(award) ?? awardPeriod(award) ?? earnedDate(award.earned_at);
