import { loadErrorMessage } from "@/lib/errors";
import Constants from "expo-constants";
import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Alert, Linking, Platform, StyleSheet, Switch, View } from "react-native";
import { Badge, Pill } from "@/components/badge";
import { Button } from "@/components/button";
import { CityPicker } from "@/components/city-picker";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { TextField } from "@/components/text-field";
import { deviceTimeZone } from "@/features/onboarding/api";
import { loadSettings, settingsApi, settingsErrorMessage, type AccountSettings } from "@/features/settings/api";
import { loadAppearance, setAppearance } from "@/features/settings/appearance";
import { refreshUnitCountry, setUnitChoice, UNIT_LABEL, useUnitChoice, useUnitSystem, type UnitChoice } from "@/features/settings/units";
import { chooseAction } from "@/lib/action-sheet";
import { APPEARANCE_CHOICES, type AppearanceChoice } from "@/features/settings/appearance-choice";
import { connectAppleHealth } from "@/features/workout/store";
import { useWorkout } from "@/features/workout/use-workout";
import { getWebsiteUrl } from "@/lib/env";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { unregisterPush } from "@/lib/push";
import { useTheme } from "@/theme/theme";
import { layout, minTouch, radius, space } from "@/theme/tokens";

const GOAL_DAYS = [1, 2, 3, 4, 5, 6, 7];

type SaveKey = "name" | "city" | "goal" | "tz" | "rankings" | "achievements";

export default function SettingsScreen() {
  const { session } = useSession();
  const userId = session!.user.id;
  const { health } = useWorkout();
  const t = useTheme();
  const [settings, setSettings] = useState<AccountSettings | null>(null);
  const [name, setName] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  // Which change the message is about, so it shows next to that control rather than at the top of
  // the screen where it may be scrolled out of view.
  const [message, setMessage] = useState<{ key: SaveKey; text: string; error: boolean } | null>(null);
  // Light or dark for this phone; null until the saved choice is read.
  const [appearance, setAppearanceChoice] = useState<AppearanceChoice | null>(null);
  const units = useUnitSystem();
  const unitPick = useUnitChoice();
  // Units follow the city automatically; the override is one quiet row, opened as a system sheet.
  const pickUnits = async () => {
    const next = await chooseAction<UnitChoice>("Units", [
      { label: "Automatic (from your city)", value: "auto" },
      { label: UNIT_LABEL.us, value: "us" },
      { label: UNIT_LABEL.metric, value: "metric" },
    ]);
    if (next) setUnitChoice(next);
  };
  useEffect(() => {
    loadAppearance().then(setAppearanceChoice);
  }, []);
  const website = getWebsiteUrl();
  const phoneZone = deviceTimeZone();

  const load = useCallback(async () => {
    try {
      const s = await loadSettings(userId);
      setSettings(s);
      setName(s.displayName);
      setLoadError(null);
    } catch (e) {
      setLoadError(loadErrorMessage("your settings", e));
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // Runs one change, shows the outcome, and reloads so the screen shows what the server stored.
  async function save(key: SaveKey, fn: () => Promise<void>, done: string) {
    setSaving(key);
    setMessage(null);
    try {
      await fn();
      setMessage({ key, text: done, error: false });
      await load();
    } catch (e) {
      setMessage({ key, text: settingsErrorMessage(e), error: true });
    } finally {
      setSaving(null);
    }
  }

  const feedback = (...keys: SaveKey[]) =>
    message && keys.includes(message.key) ? <Notice message={message.text} tone={message.error ? "danger" : "success"} /> : null;

  function confirmDelete() {
    Alert.alert(
      "Delete your account?",
      "This permanently deletes your profile, workouts, routes and Apple Health summaries, and removes you from your squad. Points you already earned for your squad stay in its total but no longer show your name. This can't be undone.",
      [
        { text: "Keep my account", style: "cancel" },
        {
          text: "Delete account",
          style: "destructive",
          onPress: () =>
            void (async () => {
              setSaving("delete");
              try {
                await settingsApi.deleteAccount(userId);
              } catch (e) {
                setSaving(null);
                Alert.alert("Couldn't delete your account", settingsErrorMessage(e));
              }
            })(),
        },
      ],
    );
  }

  const nameChanged = settings !== null && name.trim() !== settings.displayName && name.trim().length > 0;

  return (
    <Screen header>
      <Stack.Screen options={{ headerShown: true, title: "Settings" }} />

      {loadError && <Notice message={loadError} action={{ label: "Try again", onPress: () => void load() }} />}
      {!settings && !loadError && <Loading label="Loading settings" />}

      {settings && (
        <>
          <View style={styles.section}>
            <SectionHeader title="Profile" subtitle="Your squad and other athletes see your name and city." />
            <TextField label="Name" value={name} onChangeText={setName} maxLength={80} autoCapitalize="words" textContentType="name" />
            {nameChanged && (
              <Button
                label="Save name"
                variant="secondary"
                busy={saving === "name"}
                onPress={() => save("name", () => settingsApi.setDisplayName(userId, name), "Name saved.")}
              />
            )}
            <CityPicker
              label="City"
              value={settings.cityId}
              onChange={(id) => {
                if (id !== null && id !== settings.cityId) void save("city", () => settingsApi.setCity(userId, id).then(() => refreshUnitCountry(userId)), "City saved.");
              }}
            />
            {feedback("name", "city")}
          </View>

          <View style={styles.section}>
            <SectionHeader title="Training" />
            <View style={styles.field}>
              <T variant="label">Weekly goal</T>
              <T variant="small" tone="textMuted">
                Days a week you want to train. Your squad sees it with your days this week. It doesn&apos;t change your points.
              </T>
            </View>
            <View style={styles.pills} accessibilityRole="radiogroup" accessibilityLabel="Weekly goal in days">
              {GOAL_DAYS.map((d) => (
                <Pill
                  key={d}
                  label={String(d)}
                  selected={settings.weeklyCommitment === d}
                  disabled={saving !== null}
                  accessibilityLabel={`${d} day${d === 1 ? "" : "s"} a week`}
                  onPress={() => save("goal", () => settingsApi.setWeeklyCommitment(userId, d), "Weekly goal saved.")}
                />
              ))}
            </View>
            {feedback("goal")}
            <ListGroup card>
              <ListRow
                title="Home time zone"
                subtitle="Decides which day a workout counts for. It can change once a week."
                value={settings.homeTimezone ?? "Not set"}
              />
              <ListRow
                title="Where you train"
                subtitle="Your gym, home gym and other places, and the gym check"
                chevron
                onPress={() => router.push("/training-places")}
              />
              <ListRow
                title="Units"
                value={unitPick === "auto" ? `Automatic · ${units === "us" ? "US" : "Metric"}` : units === "us" ? "US" : "Metric"}
                onPress={() => void pickUnits()}
                accessibilityLabel={`Units, ${unitPick === "auto" ? "automatic, " : ""}${units === "us" ? "pounds, feet and miles" : "kilograms, centimetres and kilometres"}`}
              />
            </ListGroup>
            {phoneZone && phoneZone !== settings.homeTimezone && (
              <Button
                label={`Use this phone's time zone (${phoneZone})`}
                variant="secondary"
                busy={saving === "tz"}
                onPress={() => save("tz", () => settingsApi.setHomeTimezone(phoneZone), "Time zone saved.")}
              />
            )}
            {feedback("tz")}
          </View>

          {Platform.OS === "ios" && health.available && (
            <View style={styles.section}>
              <SectionHeader title="Apple Health" />
              <View style={[styles.card, { backgroundColor: t.color.surface }]}>
                {health.connected ? <Badge label="Connected" tone="success" /> : null}
                <T variant="small" tone="textMuted">
                  {health.connected
                    ? "Watch workouts are attached as evidence. Reads workouts and heart rate only; never writes anything. To stop, turn off access in the Health app → Sharing → Apps → Squad Six."
                    : "Use your watch or other apps as evidence. Reads workouts and heart rate only; never writes anything."}
                </T>
                {!health.connected && <Button label="Connect Apple Health" onPress={() => void connectAppleHealth()} />}
              </View>
            </View>
          )}

          <View style={styles.section}>
            <SectionHeader title="Rankings and achievements" />
            <View style={[styles.switchRow, styles.card, { backgroundColor: t.color.surface }]}>
              <View style={styles.switchText}>
                <T variant="label" nativeID="rankings-label">
                  Show me in the athlete rankings
                </T>
                <T variant="small" tone="textMuted">
                  {settings.hideFromRankings
                    ? "Hidden from the athlete rankings. Your points still count."
                    : "Others see your name, city and points."}
                </T>
              </View>
              <Switch
                accessibilityLabelledBy="rankings-label"
                accessibilityLabel="Show me in the athlete rankings"
                value={!settings.hideFromRankings}
                disabled={saving === "rankings"}
                trackColor={{ true: t.color.accent, false: t.color.track }}
                onValueChange={(show) =>
                  save("rankings", () => settingsApi.setHideFromRankings(userId, !show), show ? "You're back in the athlete rankings." : "You're hidden from the athlete rankings.")
                }
              />
            </View>
            {feedback("rankings")}
            <View style={[styles.switchRow, styles.card, { backgroundColor: t.color.surface }]}>
              <View style={styles.switchText}>
                <T variant="label" nativeID="achievements-label">
                  Show my achievements
                </T>
                <T variant="small" tone="textMuted">
                  {settings.hideAchievements
                    ? "Only you see your trophy cabinet, and no badge shows next to your name. You still earn them."
                    : "Others see your trophy cabinet and the badge you chose next to your name."}
                </T>
              </View>
              <Switch
                accessibilityLabelledBy="achievements-label"
                accessibilityLabel="Show my achievements"
                value={!settings.hideAchievements}
                disabled={saving === "achievements"}
                trackColor={{ true: t.color.accent, false: t.color.track }}
                onValueChange={(show) =>
                  save("achievements", () => settingsApi.setHideAchievements(userId, !show), show ? "Others can see your achievements again." : "Your achievements are hidden from others.")
                }
              />
            </View>
            {feedback("achievements")}
          </View>

          {/* Two one-row sections became one card (2026-12-10). */}
          <View style={styles.section}>
            <SectionHeader title="Notifications and privacy" />
            <ListGroup card>
              <ListRow title="Notifications" chevron onPress={() => router.push("/notification-settings")} />
              <ListRow title="Blocked people" chevron onPress={() => router.push("/blocked-people")} />
            </ListGroup>
          </View>

          {appearance && (
            <View style={styles.section}>
              <SectionHeader title="Appearance" />
              <View style={styles.pills} accessibilityRole="radiogroup" accessibilityLabel="Appearance">
                {APPEARANCE_CHOICES.map((c) => (
                  <Pill
                    key={c.value}
                    label={c.label}
                    selected={appearance === c.value}
                    onPress={() => {
                      setAppearanceChoice(c.value);
                      void setAppearance(c.value);
                    }}
                  />
                ))}
              </View>
            </View>
          )}

        </>
      )}

      {/* Always available, even when the rest of Settings cannot load (offline, or a server problem):
          nobody should be stuck signed in. */}
      <View style={styles.section}>
        <SectionHeader title="Account" />
        <ListGroup card>
          <ListRow title="Email" subtitle={session?.user.email ?? settings?.email ?? "–"} />
          {/* Only accounts that sign in with email have a password to change. */}
          {session?.user.identities?.some((i) => i.provider === "email") ? (
            <ListRow title="Change password" chevron onPress={() => router.push("/change-password")} />
          ) : null}
        </ListGroup>
        <Button
          label="Sign out"
          variant="secondary"
          onPress={async () => {
            await unregisterPush(); // this phone stops getting this account's pushes
            await supabase.auth.signOut();
          }}
        />
        <Button label="Delete account" variant="destructiveGhost" busy={saving === "delete"} onPress={confirmDelete} />
      </View>

      <View style={styles.section}>
        <SectionHeader title="About" />
        {website && (
          <ListGroup card>
            <ListRow title="Privacy policy" chevron onPress={() => Linking.openURL(`${website}/privacy`)} />
            <ListRow title="Terms of use" chevron onPress={() => Linking.openURL(`${website}/terms`)} />
            <ListRow title="Help and support" chevron onPress={() => Linking.openURL(`${website}/support`)} />
          </ListGroup>
        )}
        <T variant="caption" tone="textMuted">
          Squad Six {Constants.expoConfig?.version ?? ""}. City data © GeoNames (geonames.org), CC BY 4.0.
        </T>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  switchRow: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: minTouch },
  switchText: { flex: 1, gap: space.xxs },
  section: { gap: layout.stackGap },
  field: { gap: space.xs },
  block: { gap: space.sm },
  // A setting that isn't a list row sits on its own rounded card, like the lists (2026-12-10).
  card: { borderRadius: radius.card, borderCurve: "continuous", padding: space.md, gap: space.sm },
  pills: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
});
