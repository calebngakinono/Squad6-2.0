import { router, Stack, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { Notice } from "@/components/notice";
import { PasswordField } from "@/components/password-field";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { TextField, type TextFieldHandle } from "@/components/text-field";
import { TextLink } from "@/components/text-link";
import type { AuthMode } from "@/features/auth/account-choices";
import { ConfirmEmail } from "@/features/auth/confirm-email";
import { useClearPasswordOnLeaving } from "@/features/auth/leaving";
import { credentialsProblem, emailAuthProblem, needsConfirming, type AuthProblem } from "@/features/auth/messages";
import { useResumeOnboarding } from "@/features/auth/resume-onboarding";
import { haptic } from "@/lib/haptics";
import { supabase } from "@/lib/supabase";
import { artHeader, fieldHeader } from "@/theme/navigation";
import { Field } from "@/theme/theme";
import { space } from "@/theme/tokens";

// Email and password, to sign in or to create the account near the end of onboarding. A screen of its own, so both
// fields and the button stay in view above the keyboard. The session listener moves the app on once signed in.
export default function EmailSignInScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<AuthMode>(params.mode === "sign-up" ? "sign-up" : "sign-in");
  const [typedEmail, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<AuthProblem | null>(null);
  const [confirming, setConfirming] = useState(false);
  const emailRef = useRef<TextFieldHandle>(null);
  const passwordRef = useRef<TextFieldHandle>(null);
  const email = typedEmail.trim();
  const isSignUp = mode === "sign-up";
  useResumeOnboarding();
  useClearPasswordOnLeaving(busy || confirming, () => setPassword(""));

  function fail(found: AuthProblem) {
    haptic.error();
    setProblem(found);
    if (found.field) (found.field === "email" ? emailRef : passwordRef).current?.focus();
  }

  // The return key hands over the field's own text: after fast typing or a password manager, state can be a beat behind.
  async function submit(typed = password) {
    if (busy || !email || !typed) return;
    const found = credentialsProblem(mode, email, typed);
    if (found) return fail(found);
    setBusy(true);
    setProblem(null);
    const { data, error } = isSignUp
      ? await supabase.auth.signUp({ email, password: typed })
      : await supabase.auth.signInWithPassword({ email, password: typed });
    // Signed in: keep waiting, the app opens once the account has loaded.
    if (data.session) return;
    setBusy(false);
    if (!error || needsConfirming(error)) setConfirming(true);
    else fail(emailAuthProblem(error));
  }

  // For the two ways out that useClearPasswordOnLeaving is too late for: a screen pushed on top, and the other
  // form's field taking this one's place. The field itself goes first, as it may be gone before the state arrives.
  function emptyPassword() {
    passwordRef.current?.clear();
    setPassword("");
  }

  function forgot() {
    emptyPassword();
    setProblem(null);
    router.push({ pathname: "/reset-password", params: email ? { email } : {} });
  }

  function signInInstead() {
    emptyPassword();
    setConfirming(false);
    setProblem(null);
    setMode("sign-in");
  }

  if (confirming) {
    return (
      <>
        <Stack.Screen options={artHeader} />
        <ConfirmEmail email={email} password={password} onChangeEmail={() => setConfirming(false)} onSignIn={signInInstead} />
      </>
    );
  }

  return (
    <Field>
      <Screen
        header
        contentStyle={styles.content}
        footer={<Button label={isSignUp ? "Create account" : "Sign in"} busy={busy} disabled={!email || !password} onPress={() => void submit()} testID="auth-submit" />}
      >
        <Stack.Screen options={fieldHeader} />
        <T variant="title" accessibilityRole="header">
          {isSignUp ? "Create your account" : "Sign in with email"}
        </T>
        <View style={styles.fields}>
          <TextField
            ref={emailRef}
            testID="auth-email"
            label="Email"
            value={typedEmail}
            onChangeText={(v) => {
              setEmail(v);
              setProblem(null);
            }}
            error={problem?.field === "email" ? problem.message : null}
            autoFocus
            autoCapitalize="none"
            autoComplete={isSignUp ? "email" : "username"}
            keyboardType="email-address"
            // An address is not a word: no autocorrect and no red spell-check underline.
            autoCorrect={false}
            spellCheck={false}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => passwordRef.current?.focus()}
          />
          <PasswordField
            // A new field per mode: iOS decides once whether to offer a saved password or a new one.
            key={mode}
            ref={passwordRef}
            testID="auth-password"
            label="Password"
            value={password}
            onChangeText={(v) => {
              setPassword(v);
              setProblem(null);
            }}
            error={problem?.field === "password" ? problem.message : null}
            helper={isSignUp ? "At least 8 characters." : undefined}
            action={isSignUp ? undefined : { label: "Forgot password?", onPress: forgot }}
            // Switched from creating an account: the address is there already, only the password is left.
            autoFocus={!isSignUp && !!email}
            autoComplete={isSignUp ? "new-password" : "current-password"}
            returnKeyType="go"
            submitBehavior="submit"
            onSubmitEditing={(e) => void submit(e.nativeEvent.text)}
          />
          {problem && !problem.field ? <Notice message={problem.message} /> : null}
          {isSignUp ? <TextLink lead="Already have an account?" label="Sign in" onPress={signInInstead} /> : null}
        </View>
      </Screen>
    </Field>
  );
}

const styles = StyleSheet.create({
  // Close together, so both fields clear the button and the keyboard on the shortest phones too (375 × 667).
  content: { paddingTop: space.sm, gap: space.md },
  fields: { gap: space.md },
});
