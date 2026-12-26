import {
  ATHLETE_RECAP_FIELDS,
  DEFAULT_RECAP_FIELDS,
  localDateIn,
  recapCard,
  recapFieldAvailable,
  recapStatusLine,
  SQUAD_RECAP_FIELDS,
  type AthleteRecap,
  type RecapField,
  type SquadRecap,
} from "@squad-six/shared";
import { Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Share, StyleSheet, Switch, View } from "react-native";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { FilterChip } from "@/components/filter-chip";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { activityLabel } from "@/features/history/view";
import { loadAthleteRecap, loadSquadRecap } from "@/features/recaps/api";
import { loadSquadHome } from "@/features/squads/api";
import { inviteMessage, SQUAD_MAX } from "@/features/squads/invite";
import { periodOptions } from "@/features/standings/view";
import { loadErrorMessage } from "@/lib/errors";
import { useSession } from "@/lib/session";
import { shareCardImage, type CardHandle } from "@/lib/share-image";
import { useTheme } from "@/theme/theme";
import { layout, radius, space } from "@/theme/tokens";

type Recap = (AthleteRecap & { kind: "athlete" }) | (SquadRecap & { kind: "squad" });
type Invite = { squadName: string; code: string } | null;

// A season recap (mine, or my squad's) as a card to share. The athlete picks which numbers go on it; nothing
// else is shown (no times, places, heart rate, body or food data). The squad recap can also send an invite.
export default function RecapScreen() {
  const t = useTheme();
  const { kind: kindParam } = useLocalSearchParams<{ kind?: string }>();
  const kind = kindParam === "squad" ? "squad" : "athlete";
  const { session } = useSession();
  const userId = session!.user.id;
  const today = localDateIn(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const seasons = periodOptions(today).filter((o) => o.value === "this_season" || /^\d{4}-(winter|spring|summer|fall)$/.test(o.value));
  const [period, setPeriod] = useState("this_season");
  const [recap, setRecap] = useState<{ period: string; recap: Recap | null } | null>(null);
  const [invite, setInvite] = useState<Invite>(null);
  const [error, setError] = useState<string | null>(null);
  const [chosen, setChosen] = useState<Set<RecapField>>(() => new Set(DEFAULT_RECAP_FIELDS));
  const cardRef = useRef<CardHandle>(null);

  const load = useCallback(async () => {
    try {
      if (kind === "athlete") {
        const r = await loadAthleteRecap(period);
        setRecap({ period, recap: r ? { ...r, kind: "athlete" } : null });
      } else {
        const [r, home] = await Promise.all([loadSquadRecap(period), loadSquadHome(userId).catch(() => null)]);
        setRecap({ period, recap: r ? { ...r, kind: "squad" } : null });
        const squad = home?.kind === "in-squad" ? home.squad : null;
        setInvite(squad?.inviteCode && squad.members.length < SQUAD_MAX ? { squadName: squad.name, code: squad.inviteCode } : null);
      }
      setError(null);
    } catch (e) {
      setError(loadErrorMessage("the recap", e));
    }
  }, [kind, period, userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const current = recap?.period === period ? recap : null;
  // A season without a workout has nothing worth a card.
  const r = current?.recap?.workouts ? current.recap : null;
  const fields = kind === "squad" ? SQUAD_RECAP_FIELDS : ATHLETE_RECAP_FIELDS;
  const card = r ? recapCard(r, chosen, activityLabel) : null;
  const toggle = (f: RecapField, on: boolean) =>
    setChosen((cur) => {
      const next = new Set(cur);
      if (on) next.add(f);
      else next.delete(f);
      return next;
    });

  return (
    <Screen header>
      <Stack.Screen options={{ headerShown: true, title: kind === "squad" ? "Squad recap" : "Season recap" }} />
      <View style={styles.filters}>
        <FilterChip label="Season" value={period} onChange={setPeriod} options={seasons} />
      </View>
      {error && <Notice message={error} action={{ label: "Try again", onPress: () => void load() }} />}
      {!current && !error && <Loading label="Loading the recap" />}
      {current && !r && (
        <EmptyState
          scene={kind === "squad" && !current.recap ? "no_squad" : "no_workouts"}
          title={kind === "squad" && !current.recap ? "No squad, no squad recap" : "Nothing to recap yet"}
          message={
            kind === "athlete" ? "Your season appears here once a workout counts." : current.recap ? "The season appears here once a workout of the squad counts." : "Join or start a squad to see its season."
          }
        />
      )}

      {r && card && (
        <>
          <View
            ref={cardRef}
            collapsable={false}
            style={[styles.card, { backgroundColor: t.color.accentSoft }]}
            accessible
            accessibilityLabel={`${r.period_name} recap${r.kind === "squad" ? ` for ${r.squad_name}` : ""}. ${card.figures
              .map((f) => `${f.value} ${f.label}`)
              .join(", ")}. ${card.lines.join(". ")}`}
          >
            <View style={styles.cardHead}>
              <T variant="caption" tone="accent" style={styles.brand}>
                SQUAD SIX
              </T>
              <T variant="sign" numberOfLines={1}>
                {r.period_name}
              </T>
              <T variant="caption" tone="textMuted" numberOfLines={1}>
                {r.kind === "squad" ? r.squad_name : recapStatusLine(r.status)}
              </T>
            </View>
            {card.figures.length > 0 && (
              <View style={styles.figures}>
                {card.figures.map((f) => (
                  <View key={f.label} style={styles.figure}>
                    <T variant="display" numeric numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>
                      {f.value}
                    </T>
                    <T variant="caption" tone="textMuted">
                      {f.label}
                    </T>
                  </View>
                ))}
              </View>
            )}
            {card.lines.map((line) => (
              <T key={line} variant="label" numberOfLines={2}>
                {line}
              </T>
            ))}
          </View>
          <Button label="Share as image" onPress={() => void shareCardImage(cardRef)} accessibilityHint="Opens the share sheet with this card as a picture" />
          {invite && (
            <Button
              label="Invite someone to the squad"
              variant="secondary"
              onPress={() => void Share.share({ message: inviteMessage(invite.squadName, invite.code) })}
            />
          )}
          {r.status !== "final" && (
            <T variant="small" tone="textMuted">
              {r.status === "running"
                ? "The season is still on: these numbers grow until it ends."
                : "The season has ended; ranks are provisional until it closes, 14 days after its last day."}
            </T>
          )}

          <View style={styles.section}>
            <SectionHeader title="On the card" subtitle="Only what you switch on is shared." />
            <ListGroup>
              {fields.map((f) => {
                const available = recapFieldAvailable(r, f.key);
                return (
                  <ListRow
                    key={f.key}
                    title={f.label}
                    subtitle={available ? undefined : "Nothing to show this season"}
                    trailing={
                      <Switch
                        accessibilityLabel={f.label}
                        disabled={!available}
                        value={available && chosen.has(f.key)}
                        onValueChange={(on) => toggle(f.key, on)}
                        trackColor={{ true: t.color.accent, false: t.color.track }}
                      />
                    }
                  />
                );
              })}
            </ListGroup>
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  card: { borderRadius: radius.card, borderCurve: "continuous", padding: space.lg, gap: space.md, overflow: "hidden" },
  cardHead: { gap: 2 },
  brand: { letterSpacing: 1.5 },
  figures: { flexDirection: "row", flexWrap: "wrap", columnGap: space.xl, rowGap: space.md },
  figure: { minWidth: "40%", flexShrink: 1 },
  section: { gap: layout.headingGap },
});
