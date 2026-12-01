import { Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Linking, StyleSheet, Switch, View } from "react-native";
import { Button } from "@/components/button";
import { Choice } from "@/components/choice";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { askForNotifications, notificationsAllowed } from "@/lib/notifications";
import { registerPush } from "@/lib/push";
import { useSession } from "@/lib/session";
import { loadPrefs, savePrefs, useNotificationPrefs, type NotificationPrefs } from "@/features/notifications/prefs";
import { appleHealthOn, syncImports } from "@/features/workout/import/store";
import { connectAppleHealth } from "@/features/workout/store";
import { useWorkout } from "@/features/workout/use-workout";
import { useTheme } from "@/theme/theme";
import { space } from "@/theme/tokens";

const QUIET: readonly { label: string; start: string; end: string }[] = [
  { label: "9:30 PM to 7:30 AM", start: "21:30", end: "07:30" },
  { label: "10 PM to 7 AM", start: "22:00", end: "07:00" },
  { label: "11 PM to 8 AM", start: "23:00", end: "08:00" },
  { label: "Off", start: "00:00", end: "00:00" },
];

// Settings → Notifications: workouts from other apps (ask, or add automatically) and quiet hours, plus
// whether iOS lets Squad Six notify at all. Choices are saved to the account, so the server's own
// notifications follow them too.
export default function NotificationSettingsScreen() {
  const { session } = useSession();
  const userId = session!.user.id;
  const prefs = useNotificationPrefs(userId);
  const { health } = useWorkout();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      void notificationsAllowed().then(setAllowed);
      void loadPrefs(userId).catch(() => {});
    }, [userId]),
  );

  const change = (patch: Partial<NotificationPrefs>) => {
    setError(null);
    void savePrefs(userId, patch).catch(() => setError("Couldn't save that. Check your connection and try again."));
  };
  const healthOn = health.connected || appleHealthOn(userId);

  return (
    <Screen header>
      <Stack.Screen options={{ headerShown: true, title: "Notifications" }} />

      {allowed === false && (
        <Notice
          message="Notifications are off for Squad Six, so these choices only show inside the app."
          action={{
            label: "Turn on",
            onPress: async () => {
              const ok = await askForNotifications();
              setAllowed(ok);
              if (ok) void registerPush(userId);
              else void Linking.openSettings();
            },
          }}
        />
      )}
      {error && <Notice message={error} tone="warning" />}

      <View style={styles.section}>
        <SectionHeader title="Workouts from other apps" subtitle="Train with Ladder, Apple Fitness or your watch: Squad Six finds the workout in Apple Health." />
        {!healthOn ? (
          <View style={styles.block}>
            <T tone="textMuted">Connect Apple Health so Squad Six can find workouts other apps save there. It only reads workouts and heart rate.</T>
            <Button
              label="Connect Apple Health"
              variant="secondary"
              onPress={async () => {
                await connectAppleHealth();
                if (!appleHealthOn(userId)) Alert.alert("Apple Health isn't connected", "You can allow it in the Health app under Sharing → Apps → Squad Six.");
                else void syncImports(userId);
              }}
            />
          </View>
        ) : (
          <>
            <Toggle
              label="Ask me about new workouts"
              detail="A notification and a card on Home: “Did you just complete this workout?”"
              value={prefs.workout_detection}
              onChange={(v) => change({ workout_detection: v })}
            />
            <Toggle
              label="Add them automatically"
              detail="Skip the question. They're checked the same way: points need heart rate from a watch."
              value={prefs.auto_import}
              onChange={(v) => change({ auto_import: v })}
            />
          </>
        )}
      </View>

      <View style={styles.section}>
        <SectionHeader title="From Squad Six" subtitle="Only what's worth a buzz. Each kind is capped so it never floods you." />
        <Toggle label="Workout verified" detail="When a workout is scored, with its points." value={prefs.scoring} onChange={(v) => change({ scoring: v })} />
        <Toggle label="Squad messages" detail="New messages in your squad's chat, grouped (at most one every 10 minutes)." value={prefs.squad_messages} onChange={(v) => change({ squad_messages: v })} />
        <Toggle label="Squad activity" detail="When a teammate's workout counts (up to 4 a day)." value={prefs.squad_activity} onChange={(v) => change({ squad_activity: v })} />
        <Toggle label="Challenges" detail="When you reach a challenge tier." value={prefs.challenges} onChange={(v) => change({ challenges: v })} />
        <Toggle label="Weekly goal" detail="Late in the week, when one more workout reaches your goal." value={prefs.goal_progress} onChange={(v) => change({ goal_progress: v })} />
        <Toggle label="Reminders" detail="A nudge at 5 PM after three days without a workout. Off unless you want it." value={prefs.reminders} onChange={(v) => change({ reminders: v })} />
      </View>

      <View style={styles.section}>
        <SectionHeader title="Quiet hours" subtitle="No notifications in this window. Anything new waits in the app." />
        {QUIET.map((q) => (
          <Choice
            key={q.label}
            radio
            label={q.label}
            selected={prefs.quiet_start === q.start && prefs.quiet_end === q.end}
            onPress={() => change({ quiet_start: q.start, quiet_end: q.end })}
          />
        ))}
      </View>
    </Screen>
  );
}

function Toggle({ label, detail, value, onChange }: { label: string; detail: string; value: boolean; onChange: (v: boolean) => void }) {
  const t = useTheme();
  return (
    <View style={styles.toggle}>
      <View style={styles.toggleText}>
        <T variant="label">{label}</T>
        <T variant="small" tone="textMuted">
          {detail}
        </T>
      </View>
      <Switch accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ true: t.color.accent, false: t.color.track }} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.sm },
  block: { gap: space.sm },
  toggle: { flexDirection: "row", alignItems: "center", gap: space.md, paddingVertical: space.xs },
  toggleText: { flex: 1, gap: 2 },
});
