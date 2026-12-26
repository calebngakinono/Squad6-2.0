import { Stack, useFocusEffect } from "expo-router";
import { Children, useCallback, useState, type ReactNode } from "react";
import { Alert, Linking, StyleSheet, Switch, View } from "react-native";
import { Button } from "@/components/button";
import { Choice, ChoiceGroup } from "@/components/choice";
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
import { radius, size, space } from "@/theme/tokens";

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
          tone="accent"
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
        <SectionHeader title="Workouts from other apps" subtitle="From Ladder, Apple Fitness or your watch." />
        {!healthOn ? (
          <View style={styles.block}>
            <T tone="textMuted">Connect Apple Health to find workouts your other apps save. Read only.</T>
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
          <Lanes>
            <Toggle
              label="Ask me about new workouts"
              detail="We ask before adding them."
              value={prefs.workout_detection}
              onChange={(v) => change({ workout_detection: v })}
            />
            <Toggle
              label="Add them automatically"
              detail="Skip the question. Same checks."
              value={prefs.auto_import}
              onChange={(v) => change({ auto_import: v })}
            />
          </Lanes>
        )}
      </View>

      <View style={styles.section}>
        <SectionHeader title="From Squad Six" />
        <Lanes>
        <Toggle label="Workout verified" detail="With the points it earned." value={prefs.scoring} onChange={(v) => change({ scoring: v })} />
        <Toggle label="Squad messages" detail="Grouped, at most every 10 minutes." value={prefs.squad_messages} onChange={(v) => change({ squad_messages: v })} />
        <Toggle label="Direct messages" detail="From people you follow who follow you back. Grouped, at most every 10 minutes." value={prefs.direct_messages} onChange={(v) => change({ direct_messages: v })} />
        <Toggle label="Squad activity" detail="When a teammate's workout counts." value={prefs.squad_activity} onChange={(v) => change({ squad_activity: v })} />
        <Toggle label="Requests to join" detail="When someone asks to join your squad, and when a squad lets you in." value={prefs.join_requests} onChange={(v) => change({ join_requests: v })} />
        <Toggle label="Challenges" detail="When you reach a tier." value={prefs.challenges} onChange={(v) => change({ challenges: v })} />
        <Toggle label="Monthly awards" detail="When you or your squad win one, once the month is final." value={prefs.awards} onChange={(v) => change({ awards: v })} />
        <Toggle label="Weekly goal" detail="When one more workout hits your goal." value={prefs.goal_progress} onChange={(v) => change({ goal_progress: v })} />
        <Toggle label="Reminders" detail="After three quiet days." value={prefs.reminders} onChange={(v) => change({ reminders: v })} />
        <Toggle
          label="Squad commitments"
          detail="When your squad's commitments change, and its reminders if your captain turned them on."
          value={prefs.commitments}
          onChange={(v) => change({ commitments: v })}
        />
        </Lanes>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Quiet hours" />
        <ChoiceGroup>
          {QUIET.map((q) => (
            <Choice
              key={q.label}
              radio
              label={q.label}
              selected={prefs.quiet_start === q.start && prefs.quiet_end === q.end}
              onPress={() => change({ quiet_start: q.start, quiet_end: q.end })}
            />
          ))}
        </ChoiceGroup>
      </View>
    </Screen>
  );
}

/** A run of switches on one rounded card, hairlines between them: the same as a ListGroup card. */
function Lanes({ children }: { children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: t.color.surface }]}>
      {Children.toArray(children).map((c, i) => (
        <View key={i} style={i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.color.border }}>
          {c}
        </View>
      ))}
    </View>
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
  toggle: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: size.row, paddingVertical: space.sm + space.xs },
  card: { borderRadius: radius.card, borderCurve: "continuous", paddingHorizontal: space.md },
  toggleText: { flex: 1, gap: 2 },
});
