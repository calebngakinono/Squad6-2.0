import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { CODE_LENGTH, CodeField } from "@/components/code-field";
import { Notice } from "@/components/notice";
import { PasswordField } from "@/components/password-field";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { TextField, type TextFieldHandle } from "@/components/text-field";
import { TextLink } from "@/components/text-link";
import { useClearPasswordOnLeaving } from "@/features/auth/leaving";
import { passwordProblem, type AuthProblem } from "@/features/auth/messages";
import { recoveryProblem } from "@/features/auth/recovery";
import { useOnboardingStatus } from "@/features/onboarding/status";
import { haptic } from "@/lib/haptics";
import { supabase } from "@/lib/supabase";
import { fieldHeader } from "@/theme/navigation";
import { Field } from "@/theme/theme";
import { space } from "@/theme/tokens";

const TITLE = { email: "Reset your password", code: "Check your email", password: "Choose a new password" };

// Forgot password, without leaving the app: an emailed 6-digit code, then a new password. Supabase's
// recovery code signs the person in; the new password is saved straight after. Reachable signed out
// (from the email sign-in) and kept outside the signed-in/out route groups, so the screen survives the moment
// the code signs the person in. If only the saving fails, the last step asks for the password again.
export default function ResetPasswordScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const { status } = useOnboardingStatus();
  const [typedEmail, setEmail] = useState(params.email ?? "");
  const [step, setStep] = useState<keyof typeof TITLE>("email");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<AuthProblem | null>(null);
  const [resent, setResent] = useState(false);
  const [done, setDone] = useState(false);
  const emailRef = useRef<TextFieldHandle>(null);
  const codeRef = useRef<TextFieldHandle>(null);
  const passwordRef = useRef<TextFieldHandle>(null);
  const fields = { email: emailRef, code: codeRef, password: passwordRef };
  const email = typedEmail.trim().toLowerCase();
  useClearPasswordOnLeaving(busy, () => setPassword(""));

  // Done here: into the app, or back to onboarding if this account never finished it.
  useEffect(() => {
    if (!done || status === "loading") return;
    if (status === "needed") router.dismissTo("/onboarding");
    else router.replace("/");
  }, [done, status]);

  function fail(found: AuthProblem) {
    haptic.error();
    setBusy(false);
    setProblem(found);
    if (found.field === "code") setCode("");
    if (found.field) fields[found.field].current?.focus();
  }

  async function sendCode() {
    if (busy || !email.includes("@")) return;
    setBusy(true);
    setProblem(null);
    setResent(false);
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) return fail(recoveryProblem(error, "email"));
    setBusy(false);
    setCode("");
    setResent(step === "code");
    setStep("code");
  }

  // The return key hands over the field's own text, as in email-sign-in.
  async function setNewPassword(typed = password) {
    if (busy || !typed || (step === "code" && code.length !== CODE_LENGTH)) return;
    const weak = passwordProblem(typed);
    if (weak) return fail({ field: "password", message: weak });
    setBusy(true);
    setProblem(null);
    setResent(false);
    if (step === "code") {
      const { error } = await supabase.auth.verifyOtp({ email, token: code, type: "recovery" });
      if (error) return fail(recoveryProblem(error, "code"));
    }
    const { error } = await supabase.auth.updateUser({ password: typed });
    if (!error) return setDone(true);
    // The code is used up and the person is signed in: only the password is left to do.
    setStep("password");
    fail(recoveryProblem(error, "password"));
  }

  function changeEmail() {
    setProblem(null);
    setResent(false);
    setStep("email");
  }

  return (
    <Field>
      <Screen
        header
        contentStyle={styles.content}
        footer={
          step === "email" ? (
            <Button label="Send code" busy={busy} disabled={!email.includes("@")} onPress={() => void sendCode()} />
          ) : (
            <Button
              label="Set new password"
              busy={busy}
              disabled={!password || (step === "code" && code.length !== CODE_LENGTH)}
              onPress={() => void setNewPassword()}
            />
          )
        }
      >
        <Stack.Screen options={fieldHeader} />
        <View style={styles.header}>
          <T variant="title" accessibilityRole="header">
            {TITLE[step]}
          </T>
          {step === "email" ? <T tone="textMuted">{"We'll email you a 6-digit code."}</T> : null}
          {/* The same answer whether or not the account exists, so nobody can test which emails have one. */}
          {step === "code" ? (
            <T tone="textMuted">
              {"If there's an account for "}
              <T>{email}</T>, we sent it a 6-digit code. It works for one hour.
            </T>
          ) : null}
          {step === "password" ? <T tone="textMuted">{"Your code worked and you're signed in. Your old password stays until you save a new one."}</T> : null}
        </View>
        <View style={styles.fields}>
          {step === "email" ? (
            <TextField
              ref={emailRef}
              label="Email"
              testID="reset-email"
              value={typedEmail}
              onChangeText={(v) => {
                setEmail(v);
                setProblem(null);
              }}
              error={problem?.field === "email" ? problem.message : null}
              autoFocus={!params.email}
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              autoComplete="email"
              keyboardType="email-address"
              returnKeyType="send"
              submitBehavior="submit"
              onSubmitEditing={() => void sendCode()}
            />
          ) : (
            <>
              {step === "code" ? (
                <CodeField
                  ref={codeRef}
                  label="6-digit code"
                  testID="reset-code"
                  value={code}
                  onChange={(digits) => {
                    setCode(digits);
                    setProblem(null);
                  }}
                  onFilled={() => passwordRef.current?.focus()}
                  error={problem?.field === "code" ? problem.message : null}
                  autoFocus
                />
              ) : null}
              <PasswordField
                ref={passwordRef}
                testID="reset-password"
                label="New password"
                value={password}
                onChangeText={(v) => {
                  setPassword(v);
                  setProblem(null);
                }}
                autoComplete="new-password"
                helper="At least 8 characters."
                error={problem?.field === "password" ? problem.message : null}
                returnKeyType="go"
                submitBehavior="submit"
                onSubmitEditing={(e) => void setNewPassword(e.nativeEvent.text)}
              />
            </>
          )}
          {problem && !problem.field ? <Notice message={problem.message} /> : null}
          {resent ? <Notice tone="success" message="Sent a new code. The old one no longer works." /> : null}
          {step === "code" ? (
            <View>
              <TextLink lead="Didn't get it?" label="Send a new code" disabled={busy} onPress={() => void sendCode()} />
              <TextLink lead="Wrong address?" label="Change it" disabled={busy} onPress={changeEmail} />
            </View>
          ) : null}
          {step === "password" ? <TextLink label="Skip for now" disabled={busy} onPress={() => setDone(true)} /> : null}
        </View>
      </Screen>
    </Field>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: space.sm, gap: space.md },
  header: { gap: space.sm },
  fields: { gap: space.md },
});
