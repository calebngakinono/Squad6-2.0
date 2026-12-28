import * as AppleAuthentication from "expo-apple-authentication";
import { router } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Icon } from "@/components/icon";
import { Notice } from "@/components/notice";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { borderWidth, radius, size, space, state } from "@/theme/tokens";
import { appleSignInAvailable, googleSignInAvailable, signInWithApple, signInWithGoogle, type SocialResult } from "./social";

export type AuthMode = "sign-in" | "sign-up";

// Apple, Google or email, as equals: nobody has to remember which one we would rather they used. On the Sign in
// screen and on onboarding's account step. After Apple or Google the session listener moves the app on.
export function AccountChoices({ mode }: { mode: AuthMode }) {
  const t = useTheme();
  const [busy, setBusy] = useState<"apple" | "google" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [apple, setApple] = useState(Platform.OS === "ios");
  useEffect(() => {
    appleSignInAvailable().then(setApple);
  }, []);

  async function choose(which: "apple" | "google", signIn: () => Promise<SocialResult>) {
    if (busy) return;
    setBusy(which);
    setError(null);
    const result = await signIn();
    // Signed in: keep waiting, the app opens once the account has loaded.
    if (result.status === "signed-in") return;
    setBusy(null);
    if (result.status === "error") setError(result.message);
  }

  const verb = mode === "sign-in" ? "Sign in" : "Continue";
  return (
    <View style={styles.choices}>
      {error ? <Notice message={error} /> : null}
      {apple ? (
        busy === "apple" ? (
          <View style={[styles.bar, styles.provider]} accessibilityRole="progressbar" accessibilityLabel="Signing in with Apple">
            <ActivityIndicator color={INK} />
          </View>
        ) : (
          // Apple's own button, as Apple and Expo ask, with the height, corners and width of the rest.
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType[mode === "sign-in" ? "SIGN_IN" : "CONTINUE"]}
            buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
            cornerRadius={radius.bar}
            style={[styles.apple, busy && styles.waiting]}
            onPress={() => choose("apple", signInWithApple)}
          />
        )
      ) : null}
      {googleSignInAvailable() ? (
        <Choice label={`${verb} with Google`} mark={<GoogleMark />} busy={busy === "google"} waiting={busy === "apple"} provider onPress={() => choose("google", signInWithGoogle)} />
      ) : null}
      <Choice
        label={`${verb} with email`}
        mark={<Icon name="envelope" size={size.icon.action} color={t.color.text} />}
        waiting={busy !== null}
        onPress={() => router.push({ pathname: "/email-sign-in", params: { mode } })}
      />
    </View>
  );
}

type ChoiceProps = {
  label: string;
  mark: ReactNode;
  onPress: () => void;
  busy?: boolean;
  /** Another way in is already under way. */
  waiting?: boolean;
  /** White, like Apple's button beside it: no company's way in stands out over another's. */
  provider?: boolean;
};

function Choice({ label, mark, onPress, busy = false, waiting = false, provider = false }: ChoiceProps) {
  const t = useTheme();
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: busy || waiting, busy }}
      disabled={busy || waiting}
      onPress={onPress}
      style={({ pressed }) => [
        styles.bar,
        provider ? styles.provider : { borderWidth: borderWidth.thin, borderColor: t.color.borderStrong, backgroundColor: pressed ? t.color.surfacePressed : "transparent" },
        provider && pressed && styles.providerPressed,
        waiting && styles.waiting,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={INK} />
      ) : (
        <>
          {mark}
          <T variant="action" maxFontSizeMultiplier={1.6} style={provider && styles.onProvider}>
            {label}
          </T>
        </>
      )}
    </PressScale>
  );
}

// Google's mark in Google's colours, as its branding rules ask.
function GoogleMark() {
  return (
    <Svg width={size.icon.action} height={size.icon.action} viewBox="0 0 48 48" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </Svg>
  );
}

// Google's own colours for its light button.
const INK = "#1F1F1F";
const styles = StyleSheet.create({
  choices: { gap: space.inset },
  apple: { height: size.control, width: "100%" },
  bar: {
    minHeight: size.control,
    borderRadius: radius.bar,
    borderCurve: "continuous",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  provider: { backgroundColor: "#FFFFFF" },
  providerPressed: { backgroundColor: "#E3E8ED" },
  onProvider: { color: INK },
  waiting: { opacity: state.disabledOpacity },
});
