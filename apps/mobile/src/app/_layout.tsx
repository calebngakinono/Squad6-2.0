// Per-weight imports, so only these five font files are bundled (each package index pulls in all 18).
import { BarlowCondensed_600SemiBold } from "@expo-google-fonts/barlow-condensed/600SemiBold";
import { BarlowCondensed_700Bold } from "@expo-google-fonts/barlow-condensed/700Bold";
import { BarlowCondensed_800ExtraBold } from "@expo-google-fonts/barlow-condensed/800ExtraBold";
import { Figtree_400Regular } from "@expo-google-fonts/figtree/400Regular";
import { Figtree_500Medium } from "@expo-google-fonts/figtree/500Medium";
import { Figtree_600SemiBold } from "@expo-google-fonts/figtree/600SemiBold";
import { Figtree_700Bold } from "@expo-google-fonts/figtree/700Bold";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect, useState } from "react";
import { ThemeProvider, useTheme } from "@/theme/theme";
import { useStackOptions } from "@/theme/navigation";
import { fontFaces } from "@/theme/tokens";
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
  // A tapped notification opens what it's about.
  useNotificationRouting(signedIn);
  // While signed in, wait for the onboarding check so the wrong screen never flashes.
  // Also wait for the font (loaded or failed) so text never re-flows after the splash hides.
  // And for the saved Appearance setting, so the wrong light/dark look never flashes.
  const ready = fontsSettled && appearanceSettled && !loading && (!signedIn || status !== "loading");

  // The window behind every screen follows the theme, so transitions never flash white in dark mode.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(t.color.background).catch(() => {});
  }, [t.color.background]);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  // If the onboarding check failed (e.g. offline), fall back to the app rather than blocking it.
  const needsOnboarding = signedIn && status === "needed";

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
          <Stack.Screen name="plan-workout" />
          <Stack.Screen name="plan-preview" />
          <Stack.Screen name="guide-moves" options={{ presentation: "modal" }} />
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
          <Stack.Protected guard={__DEV__}>
          </Stack.Protected>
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
      {signedIn && !needsOnboarding ? <NotificationToasts /> : null}
    </>
  );
}

export default function RootLayout() {
  // The brand fonts load at runtime (no native rebuild). If they fail, the app uses the system font.
  const [fontsLoaded, fontError] = useFonts({
    [fontFaces.display["600"]]: BarlowCondensed_600SemiBold,
    [fontFaces.display["700"]]: BarlowCondensed_700Bold,
    [fontFaces.display["800"]]: BarlowCondensed_800ExtraBold,
    [fontFaces.text["400"]]: Figtree_400Regular,
    [fontFaces.text["500"]]: Figtree_500Medium,
    [fontFaces.text["600"]]: Figtree_600SemiBold,
    [fontFaces.text["700"]]: Figtree_700Bold,
  });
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
