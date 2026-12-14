import { router, Stack } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { CityPicker } from "@/components/city-picker";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { TextField } from "@/components/text-field";
import { loadMyCityId, squadApi } from "@/features/squads/api";
import { squadErrorMessage } from "@/features/squads/errors";
import { useSession } from "@/lib/session";
import { space } from "@/theme/tokens";

export default function CreateSquadScreen() {
  const { session } = useSession();
  const userId = session?.user.id;
  const [name, setName] = useState("");
  const [cityId, setCityId] = useState<number | null>(null);
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Squad names are unique. Checked shortly after typing stops; the server checks again on create.
  const [checked, setChecked] = useState<{ name: string; ok: boolean | null } | null>(null);
  const trimmedName = name.trim();
  const nameState: "idle" | "checking" | "available" | "taken" =
    trimmedName.length < 2 ? "idle" : checked?.name !== trimmedName ? "checking" : checked.ok === null ? "idle" : checked.ok ? "available" : "taken";

  // Start from the city the person gave in onboarding; they can still pick another.
  useEffect(() => {
    if (!userId) return;
    let active = true;
    loadMyCityId(userId)
      .then((id) => {
        if (active && id !== null) setCityId((current) => current ?? id);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    if (trimmedName.length < 2) return;
    let active = true;
    const timer = setTimeout(() => {
      squadApi
        .nameAvailable(trimmedName)
        .then((ok) => active && setChecked({ name: trimmedName, ok }))
        .catch(() => active && setChecked({ name: trimmedName, ok: null })); // Couldn't check (offline): the server checks on create.
    }, 400);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [trimmedName]);

  const valid = name.trim().length >= 2 && cityId !== null && nameState !== "taken";
  const nameHelper =
    nameState === "checking" ? "Checking the name…" : nameState === "available" ? `"${name.trim()}" is available.` : "At least 2 characters. Each squad name is unique.";

  async function submit() {
    if (cityId === null) return;
    setBusy(true);
    setError(null);
    try {
      await squadApi.create(name.trim(), cityId, description.trim());
      router.back();
    } catch (e) {
      const err = e as { message?: string };
      if (err.message?.trim() === "squad_name_taken") setChecked({ name: name.trim(), ok: false });
      setError(squadErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen
      header
      footer={
        <>
          {error && <Notice message={error} />}
          <Button label="Create squad" onPress={submit} busy={busy} disabled={!valid} />
        </>
      }
    >
      <Stack.Screen options={{ headerShown: true, title: "Start a squad" }} />
      <T tone="textMuted">You&apos;ll be the captain of up to six athletes.</T>
      <View style={styles.form}>
        <TextField
          label="Squad name"
          helper={nameHelper}
          error={nameState === "taken" ? "Another squad already has that name. Try a different one." : null}
          value={name}
          onChangeText={setName}
          maxLength={40}
          autoCapitalize="words"
          autoFocus
        />
        <View style={styles.field}>
          <CityPicker label="City" value={cityId} onChange={setCityId} />
          <T variant="small" tone="textMuted">
            Squads compete with others in the same city and country. Only the city is shown, never an exact location.
          </T>
        </View>
        <TextField label="Description (optional)" value={description} onChangeText={setDescription} maxLength={280} multiline />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: space.lg },
  field: { gap: space.sm },
});
