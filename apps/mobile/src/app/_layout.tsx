import { useBrandFonts } from "@/theme/fonts";
import { Stack, ThemeProvider as NavigationThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect, useState } from "react";
import { sheet } from "@/components/sheet-close";
import { ThemeProvider, useTheme } from "@/theme/theme";
import { useNavigationTheme, useStackOptions } from "@/theme/navigation";
import { palette } from "@/theme/tokens";
import { placeFor, type Place } from "@/features/auth/place";
import { OnboardingStatusProvider, useOnboardingStatus } from "@/features/onboarding/status";
import { restoreAppearance } from "@/features/settings/appearance";
import { SessionProvider, useSession } from "@/lib/session";
import { useNotificationRouting } from "@/features/notifications/routing";
import { loadPrefs } from "@/features/notifications/prefs";
import { NotificationToasts } from "@/features/notifications/toast";
import { registerPush } from "@/lib/push";
import { refreshUnitCountry } from "@/features/settings/units";
import { startImportDetection, stopImportDetection } from "@/features/workout/import/store";
import { hydrateWorkout } from "@/features/workout/store";

SplashScreen.preventAutoHideAsync();

// A link opened with the app closed (an invite) gets the tabs underneath it, so there is a way back.
export const unstable_settings = { anchor: "(tabs)" };

function RootNavigator({ fontsSettled, appearanceSettled }: { fontsSettled: boolean; appearanceSettled: boolean }) {
  const { session, loading } = useSession();
  const { status } = useOnboardingStatus();
  const t = useTheme();
  const stackOptions = useStackOptions();
  const userId = session?.user.id ?? null;
  const [last, setLast] = useState<Place | null>(null);
  const place = placeFor(last, { loading, signedIn: !!session, status });
  if (place && place !== last) setLast(place);

  // Workouts from other apps in Apple Health: watched from launch (also when iOS wakes the app in the
  // background for a new one), so they can be offered without opening a workout first.
  useEffect(() => {
    if (!userId) {
      stopImportDetection();
      return;
    }
    // A workout that is still running comes back wherever the app opens: a notification can skip Home.
    void hydrateWorkout(userId);
    void loadPrefs(userId).catch(() => {});
    // Units follow the profile city (US city: lb, ft, mi; elsewhere metric).
    void refreshUnitCountry(userId).catch(() => {});
    startImportDetection(userId);
    // Pushes from the server reach this phone (only if notifications are already allowed).
    void registerPush(userId);
  }, [userId]);
  // Wait until it is known which screens to show, so the wrong one never flashes.
  // Also wait for the font (loaded or failed) so text never re-flows after the splash hides.
  // And for the saved Appearance setting, so the wrong light/dark look never flashes.
  const ready = fontsSettled && appearanceSettled && place !== null;
  const inApp = ready && place === "app";
  // A tapped notification opens what it's about, once the app's screens are there to open it over. Any earlier
  // (the tap that launched the app) and the router stacks a second app on the first, with no way back.
  useNotificationRouting(inApp);

  // What shows behind the screens, at their corners as they move: the theme's ground, or the navy field that every
  // screen before the app sits on.
  const ground = inApp ? t.color.background : palette.field.background;
  const navigationTheme = useNavigationTheme(ground);
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(ground).catch(() => {});
  }, [ground]);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <NavigationThemeProvider value={navigationTheme}>
      <Stack screenOptions={stackOptions}>
        {/* Signed out (or not set up yet), the app opens on onboarding's welcome screen, which has a way to
            sign in. Without redirectTo the router picked Sign in, so brand-new people were greeted with
            "Welcome back". */}
        <Stack.Protected guard={inApp} redirectTo="/onboarding">
          {/* The five tabs. Everything below opens over them, without the tab bar: a live workout
              needs the whole screen, and the others are short tasks with their own way back. */}
          {/* Signing in and out fades: a slide would read as going back a step. */}
          <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
          <Stack.Screen name="create-squad" />
          <Stack.Screen name="squad-commitments" />
          <Stack.Screen name="edit-commitments" />
          <Stack.Screen name="squad-settings" />
          <Stack.Screen name="hall-of-fame" />
          <Stack.Screen name="recap" />
          <Stack.Screen name="training-places" />
          <Stack.Screen name="training-place" />
          <Stack.Screen name="join" />
          <Stack.Screen name="invite" options={sheet} />
          <Stack.Screen name="strength" />
          <Stack.Screen name="strength-plan" />
          <Stack.Screen name="exercise-picker" options={sheet} />
          <Stack.Screen name="exercise" options={sheet} />
          <Stack.Screen name="reorder" options={sheet} />
          <Stack.Screen name="workout" />
          <Stack.Screen name="share-workout" options={sheet} />
          <Stack.Screen name="share-achievement" options={sheet} />
          <Stack.Screen name="share-recap" options={sheet} />
          <Stack.Screen name="settings" />
          <Stack.Screen name="change-password" />
          <Stack.Screen name="profile" />
          <Stack.Screen name="social-post/[id]" />
          <Stack.Screen name="social-new" options={sheet} />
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
          <Stack.Screen name="history" />
          <Stack.Screen name="past-workout/[id]" />
          {/* Nutrition: logging a meal is a short task in sheets over the tabs (each way in, then the
              meal check); saving dismisses them all back to the diary. */}
          <Stack.Screen name="log-food" options={sheet} />
          <Stack.Screen name="meal" options={sheet} />
          <Stack.Screen name="quick-add" options={sheet} />
          <Stack.Screen name="barcode" options={sheet} />
          <Stack.Screen name="describe-meal" options={sheet} />
          <Stack.Screen name="nutrition-goals" />
          <Stack.Screen name="nutrition-setup" />
          <Stack.Screen name="read-label" options={sheet} />
          <Stack.Screen name="nutrition-week" />
          <Stack.Screen name="weight" />
        </Stack.Protected>
        {/* Onboarding comes first for new people and creates the account near its end. */}
        <Stack.Protected guard={!inApp}>
          <Stack.Screen name="onboarding" options={{ animation: "fade" }} />
          <Stack.Screen name="sign-in" />
          <Stack.Screen name="email-sign-in" />
        </Stack.Protected>
        {/* Outside both groups: the recovery code signs the person in partway through, and the screen
            still has to save their new password after that. */}
        <Stack.Screen name="reset-password" />
      </Stack>
      {inApp ? <NotificationToasts /> : null}
    </NavigationThemeProvider>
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
