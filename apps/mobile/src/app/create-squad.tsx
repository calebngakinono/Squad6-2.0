import { router } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { CityPicker } from "@/components/city-picker";
import type { Lamp } from "@/components/lantern-lake";
import { Notice } from "@/components/notice";
import { PictureHeader, usePictureHeader } from "@/components/picture-header";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { TextField } from "@/components/text-field";
import { loadSquadActivity } from "@/features/history/api";
import { loadMyCityId, loadSquadHome, squadApi } from "@/features/squads/api";
import { squadErrorMessage } from "@/features/squads/errors";
import { RANKED_AT, SQUAD_MAX } from "@/features/squads/invite";
import { whoIsIn } from "@/features/squads/joining";
import { SquadTop } from "@/features/squads/squad-top";
import { haptic } from "@/lib/haptics";
import { part } from "@/lib/page-parts";
import { useSession } from "@/lib/session";
import { openTab } from "@/lib/tab-link";
import { usePage } from "@/lib/use-page";
import { space } from "@/theme/tokens";

const parts = (userId: string) => ({
  home: part("your squad", loadSquadHome(userId)),
  cityId: part("your city", loadMyCityId(userId)),
  workouts: part("your workouts", loadSquadActivity(1)),
});

export default function CreateSquadScreen() {
  const { session } = useSession();
  return <CreateSquad userId={session!.user.id} />;
}

// Your own lantern hangs on an empty line. The squad gets its name on the shore while you type it, and then its first invitation.
function CreateSquad({ userId }: { userId: string }) {
  const { top, closed, named, onWords, onScroll } = usePictureHeader();
  const { data, today, refresh } = usePage(userId, parts);
  const [made, setMade] = useState<{ id: string; name: string } | null>(null);
  const [typed, setTyped] = useState("");
  const [picked, setPicked] = useState<number | null>();
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const name = typed.trim();
  const free = useNameCheck(name);
  // The city given in onboarding, until they choose another.
  const cityId = picked === undefined ? (data?.cityId ?? null) : picked;
  const mine = data?.home?.kind === "in-squad" ? data.home.squad : null;
  const asked = data?.home?.kind === "no-squad" ? data.home.pending : [];
  const squad = mine ?? made;
  const trained = data?.workouts?.some((w) => w.is_me && w.local_date === today && w.status !== "rejected");
  const members = mine?.members.length ?? 1;
  const lamps = Array.from({ length: SQUAD_MAX }, (_, i): Lamp => (i >= members ? (made && i === members ? "you" : "open") : i > 0 || trained ? "lit" : "asked"));

  async function create() {
    if (cityId === null) return;
    setBusy(true);
    setError(null);
    try {
      const id = await squadApi.create(name, cityId, description.trim());
      haptic.success();
      setMade({ id: id!, name });
      void refresh(false);
    } catch (e) {
      setError(squadErrorMessage(e as { message?: string }));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen
      header="picture"
      onScroll={onScroll}
      page={squad ? "squad" : "form"}
      footer={
        made ? (
          <>
            <Button label="Invite athletes" onPress={() => router.push("/invite")} />
            <Button label="Open your squad" variant="ghost" onPress={() => openTab("/squad")} />
          </>
        ) : squad ? (
          <Button label="Open your squad" onPress={() => openTab("/squad")} />
        ) : (
          <>
            {error ? <Notice message={error} /> : null}
            <Button label="Start the squad" onPress={() => void create()} busy={busy} disabled={name.length < 2 || cityId === null || free === false} />
          </>
        )
      }
    >
      <PictureHeader closed={closed} title={named ? (squad?.name ?? "Start a squad") : ""} />
      <SquadTop
        title={squad?.name ?? (name || "Your squad")}
        typing={!squad}
        squad={squad}
        lamps={lamps}
        line={squad ? whoIsIn(members) : "You’ll be its captain."}
        place={mine?.city}
        today={today}
        header={top}
        onWords={onWords}
      />
      {made ? (
        <View style={styles.words}>
          <T variant="heading" accessibilityRole="header">
            Your squad is up
          </T>
          <T tone="textSecondary">{`Your lantern lights on the days you train. The other hooks are free: whoever uses your invitation asks to join, and you decide. With ${RANKED_AT} athletes you’re in the standings.`}</T>
        </View>
      ) : squad ? (
        <View style={styles.words}>
          <T variant="heading" accessibilityRole="header">
            You have a squad already
          </T>
          <T tone="textSecondary">One squad at a time. You’d have to leave this one before you can start another.</T>
        </View>
      ) : (
        <>
          <TextField
            label="Squad name"
            helper={name.length < 2 ? "At least 2 characters. It can’t be changed later." : free ? `“${name}” is available.` : free === undefined ? "Checking the name…" : "No two squads have the same name."}
            error={free === false ? "Another squad already has that name. Try a different one." : null}
            value={typed}
            onChangeText={setTyped}
            maxLength={40}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="done"
          />
          <View style={styles.city}>
            <CityPicker label="City" value={cityId} onChange={setPicked} />
            <T variant="small" tone="textMuted">
              Squads compete with others in the same city and country. Only the city is shown, never an exact location.
            </T>
          </View>
          <TextField
            label="About the squad (optional)"
            helper="For anybody who looks it up. It can’t be changed later."
            value={description}
            onChangeText={setDescription}
            maxLength={280}
            multiline
          />
          {asked.length > 0 ? (
            <Notice tone="info" message={asked.length === 1 ? `Starting your own squad cancels your request to join ${asked[0].squadName}.` : `Starting your own squad cancels your ${asked.length} requests to join others.`} />
          ) : null}
        </>
      )}
    </Screen>
  );
}

/**
 * Whether no other squad has this name, asked shortly after typing stops. Undefined until that is known, null if it can't be
 * found out right now: the server checks again when the squad is started.
 */
function useNameCheck(name: string): boolean | null | undefined {
  const [checked, setChecked] = useState<{ name: string; free: boolean | null } | null>(null);
  useEffect(() => {
    if (name.length < 2) return;
    let live = true;
    const timer = setTimeout(() => {
      squadApi.nameAvailable(name).then(
        (free) => live && setChecked({ name, free }),
        () => live && setChecked({ name, free: null }),
      );
    }, 400);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [name]);
  return checked?.name === name ? checked.free : undefined;
}

const styles = StyleSheet.create({
  words: { gap: space.xs },
  city: { gap: space.sm },
});
