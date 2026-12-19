import { awardContext, CABINET_SECTIONS, type AchievementDefinition, type EarnedAchievement } from "@squad-six/shared";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";
import { Icon } from "@/components/icon";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { ShowMoreRow } from "@/components/show-more-row";
import { SectionHeader } from "@/components/section-header";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { layout } from "@/theme/tokens";
import { loadAthleteAchievements, loadDefinitions, loadSquadAchievements } from "./api";

export type CabinetOwner = { kind: "athlete" | "squad"; id: string };
export type Cabinet = { earned: EarnedAchievement[]; defs: Map<string, AchievementDefinition> };

/** An athlete's or squad's achievements with their definitions, reloaded whenever the screen comes back. */
export function useCabinet(owner: CabinetOwner): { cabinet: Cabinet | null; failed: boolean } {
  const [cabinet, setCabinet] = useState<Cabinet | null>(null);
  const [failed, setFailed] = useState(false);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      Promise.all([loadDefinitions(), owner.kind === "athlete" ? loadAthleteAchievements(owner.id) : loadSquadAchievements(owner.id)]).then(
        ([defs, earned]) => {
          if (!live) return;
          setCabinet({ defs, earned: earned.filter((e) => defs.has(e.definition_key)) });
          setFailed(false);
        },
        () => live && setFailed(true),
      );
      return () => {
        live = false;
      };
    }, [owner.kind, owner.id]),
  );
  return { cabinet, failed };
}

export const earnedDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

const PREVIEW = 4;

type Props = {
  owner: CabinetOwner;
  cabinet: Cabinet | null;
  failed: boolean;
  /** "Your trophy cabinet", "Trophy cabinet". */
  title?: string;
  /** What to say when there's nothing (others who hide theirs also show nothing). */
  emptyText: string;
  /** The achievement shown next to my name, marked in the list (my own cabinet only). */
  featuredId?: string | null;
};

// The trophy cabinet: everything earned, best kinds first (championships, monthly awards, special,
// consistency, milestones), newest first within a kind. Tap one to see how and when it was earned.
// Artwork per badge comes later from the design work.
export function TrophyCabinet({ owner, cabinet, failed, title = "Trophy cabinet", emptyText, featuredId }: Props) {
  const t = useTheme();
  const [all, setAll] = useState(false);
  if (failed && !cabinet) return null;
  const order = (e: EarnedAchievement) => {
    const kind = cabinet!.defs.get(e.definition_key)!.kind;
    return CABINET_SECTIONS.findIndex((s) => s.kinds.includes(kind));
  };
  const rows = cabinet ? [...cabinet.earned].sort((a, b) => order(a) - order(b) || b.earned_at.localeCompare(a.earned_at)) : [];
  const shown = all ? rows : rows.slice(0, PREVIEW);
  return (
    <View style={{ gap: layout.headingGap }}>
      <SectionHeader title={title} subtitle={cabinet && rows.length > 0 ? `${rows.length} earned` : undefined} />
      {cabinet === null ? null : rows.length === 0 ? (
        <T variant="small" tone="textMuted">
          {emptyText}
        </T>
      ) : (
        <ListGroup>
          {shown.map((e) => {
            const d = cabinet.defs.get(e.definition_key)!;
            const featured = e.id === featuredId;
            return (
              <ListRow
                key={e.id}
                leading={<Icon name="medal.fill" size={22} color={featured ? t.color.accentText : t.color.textMuted} />}
                title={d.name}
                titleLines={1}
                subtitle={`${featured ? "Shown next to your name · " : ""}${awardContext(e) ?? `Earned ${earnedDate(e.earned_at)}`}`}
                onPress={() => router.push({ pathname: "/achievement/[id]", params: { id: e.id, kind: owner.kind } })}
              />
            );
          })}
          {rows.length > PREVIEW ? <ShowMoreRow expanded={all} total={rows.length} noun="achievements" onToggle={() => setAll((v) => !v)} /> : null}
        </ListGroup>
      )}
    </View>
  );
}

