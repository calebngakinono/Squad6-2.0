import { useBrandFonts } from "@/theme/fonts";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect, useState } from "react";
import { ThemeProvider, useTheme } from "@/theme/theme";
import { useStackOptions } from "@/theme/navigation";
import { OnboardingStatusProvider, useOnboardingStatus } from "@/features/onboarding/status";
import { restoreAppearance } from "@/features/settings/appearance";
import { SessionProvider, useSession } from "@/lib/session";
import { useNotificationRouting } from "@/features/notifications/routing";
import { loadPrefs } from "@/features/notifications/prefs";
import { NotificationToasts } from "@/features/notifications/toast";
import { registerPush } from "@/lib/push";
import { refreshUnitCountry } from "@/features/settings/units";
import { startImportDetection, stopImportDetection } from "@/features/workout/import/store";

SplashScreen.preventAutoHideAsync();

// A link opened with the app closed (an invite) gets the tabs underneath it, so there is a way back.
export const unstable_settings = { anchor: "(tabs)" };

function RootNavigator({ fontsSettled, appearanceSettled }: { fontsSettled: boolean; appearanceSettled: boolean }) {
  const { session, loading } = useSession();
  const { status } = useOnboardingStatus();
  const t = useTheme();
  const stackOptions = useStackOptions();
  const signedIn = !!session;
  const userId = session?.user.id ?? null;

  // Workouts from other apps in Apple Health: watched from launch (also when iOS wakes the app in the
  // background for a new one), so they can be offered without opening a workout first.
  useEffect(() => {
    if (!userId) {
      stopImportDetection();
      return;
    }
    void loadPrefs(userId).catch(() => {});
    // Units follow the profile city (US city: lb, ft, mi; elsewhere metric).
    void refreshUnitCountry(userId).catch(() => {});
    startImportDetection(userId);
    // Pushes from the server reach this phone (only if notifications are already allowed).
    void registerPush(userId);
  }, [userId]);
  // While signed in, wait for the onboarding check so the wrong screen never flashes.
  // Also wait for the font (loaded or failed) so text never re-flows after the splash hides.
  // And for the saved Appearance setting, so the wrong light/dark look never flashes.
  const ready = fontsSettled && appearanceSettled && !loading && (!signedIn || status !== "loading");
  // If the onboarding check failed (e.g. offline), fall back to the app rather than blocking it.
  const needsOnboarding = signedIn && status === "needed";
  const inApp = ready && signedIn && !needsOnboarding;
  // A tapped notification opens what it's about, once the app's screens are there to open it over. Any earlier
  // (the tap that launched the app) and the router stacks a second app on the first, with no way back.
  useNotificationRouting(inApp);

  // The window behind every screen follows the theme, so transitions never flash white in dark mode.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(t.color.background).catch(() => {});
  }, [t.color.background]);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <>
      <Stack screenOptions={stackOptions}>
        {/* Signed out (or not set up yet), the app opens on onboarding's welcome screen, which has
            "I already have an account". Without redirectTo the router picked Sign in, so brand-new
            people were greeted with "Welcome back". */}
        <Stack.Protected guard={signedIn && !needsOnboarding} redirectTo="/onboarding">
          {/* The five tabs. Everything below opens over them, without the tab bar: a live workout
              needs the whole screen, and the others are short tasks with their own way back. */}
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="create-squad" />
          <Stack.Screen name="squad-commitments" />
          <Stack.Screen name="hall-of-fame" />
          <Stack.Screen name="recap" />
          <Stack.Screen name="training-places" />
          <Stack.Screen name="training-place" />
          <Stack.Screen name="join" />
          <Stack.Screen name="strength" />
          <Stack.Screen name="strength-plan" />
          <Stack.Screen name="exercise-picker" options={{ presentation: "modal" }} />
          <Stack.Screen name="exercise" options={{ presentation: "modal" }} />
          <Stack.Screen name="reorder" options={{ presentation: "modal" }} />
          <Stack.Screen name="workout" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="profile" />
          <Stack.Screen name="social-post/[id]" />
          <Stack.Screen name="social-new" options={{ presentation: "modal" }} />
          <Stack.Screen name="athlete/[id]" />
          <Stack.Screen name="achievement/[id]" />
          <Stack.Screen name="squad-page/[id]" />
          <Stack.Screen name="follow-list" />
          <Stack.Screen name="media-viewer" options={{ presentation: "fullScreenModal" }} />
          <Stack.Screen name="blocked-people" />
          <Stack.Screen name="import-workout" />
          <Stack.Screen name="notification-settings" />
          <Stack.Screen name="chat" />
          <Stack.Screen name="messages/index" />
          <Stack.Screen name="messages/[id]" />
          <Stack.Screen name="past-workout/[id]" />
          {/* Nutrition: logging a meal is a short task in sheets over the tabs (each way in, then the
              meal check); saving dismisses them all back to the diary. */}
          <Stack.Screen name="log-food" options={{ presentation: "modal" }} />
          <Stack.Screen name="meal" options={{ presentation: "modal" }} />
          <Stack.Screen name="quick-add" options={{ presentation: "modal" }} />
          <Stack.Screen name="barcode" options={{ presentation: "modal" }} />
          <Stack.Screen name="describe-meal" options={{ presentation: "modal" }} />
          <Stack.Screen name="nutrition-goals" />
          <Stack.Screen name="nutrition-setup" />
          <Stack.Screen name="read-label" options={{ presentation: "modal" }} />
          <Stack.Screen name="nutrition-week" />
          <Stack.Screen name="weight" />
        </Stack.Protected>
        {/* Onboarding comes first for new people and creates the account near its end. */}
        <Stack.Protected guard={!signedIn || needsOnboarding}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="sign-in" />
        </Stack.Protected>
        {/* Outside both groups: the recovery code signs the person in partway through, and the screen
            still has to save their new password after that. */}
        <Stack.Screen name="reset-password" />
      </Stack>
      {inApp ? <NotificationToasts /> : null}
    </>
  );
}

export default function RootLayout() {
  // The brand fonts load at runtime (no native rebuild). If they fail, the app uses the system font.
  const [fontsLoaded, fontError] = useBrandFonts();
  useEffect(() => {
    if (fontError) console.warn("Brand font failed to load; using the system font.", fontError);
  }, [fontError]);
  // Settings > Appearance (Dark by default, Light or System), saved on this phone.
  const [appearanceSettled, setAppearanceSettled] = useState(false);
  useEffect(() => {
    restoreAppearance().finally(() => setAppearanceSettled(true));
  }, []);

  return (
    <ThemeProvider fontsLoaded={fontsLoaded}>
      <SessionProvider>
        <OnboardingStatusProvider>
          <StatusBar style="auto" />
          <RootNavigator fontsSettled={fontsLoaded || !!fontError} appearanceSettled={appearanceSettled} />
        </OnboardingStatusProvider>
      </SessionProvider>
    </ThemeProvider>
  );
}
