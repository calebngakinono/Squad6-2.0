import { router, Stack } from "expo-router";
import { useState } from "react";
import { Button } from "@/components/button";
import { Notice } from "@/components/notice";
import { PasswordField } from "@/components/password-field";
import { Screen } from "@/components/screen";
import { useClearPasswordOnLeaving } from "@/features/auth/leaving";
import { passwordProblem, type AuthProblem } from "@/features/auth/messages";
import { recoveryProblem } from "@/features/auth/recovery";
import { haptic } from "@/lib/haptics";
import { supabase } from "@/lib/supabase";

// Settings > Change password, for accounts that sign in with email. Apple and Google accounts have no password here.
export default function ChangePasswordScreen() {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<AuthProblem | null>(null);
  const [changed, setChanged] = useState(false);
  useClearPasswordOnLeaving(busy, () => setPassword(""));

  // The return key hands over the field's own text, as in email-sign-in.
  async function save(typed = password) {
    if (busy || !typed) return;
    const weak = passwordProblem(typed);
    if (!weak) setBusy(true);
    const { error } = weak ? { error: null } : await supabase.auth.updateUser({ password: typed });
    setBusy(false);
    const found: AuthProblem | null = weak ? { field: "password", message: weak } : error ? recoveryProblem(error, "password") : null;
    setProblem(found);
    setChanged(!found);
    if (found) haptic.error();
    else haptic.success();
  }

  return (
    <Screen
      header
      footer={
        changed ? (
          <Button label="Done" onPress={() => router.back()} />
        ) : (
          <Button label="Save new password" busy={busy} disabled={!password} onPress={() => void save()} />
        )
      }
    >
      <Stack.Screen options={{ headerShown: true, title: "Change password" }} />
      {changed ? (
        <Notice tone="success" message="Password changed. Use it next time you sign in." />
      ) : (
        <>
          <PasswordField
            testID="change-password"
            label="New password"
            value={password}
            onChangeText={(v) => {
              setPassword(v);
              setProblem(null);
            }}
            autoFocus
            autoComplete="new-password"
            helper="At least 8 characters."
            error={problem?.field === "password" ? problem.message : null}
            returnKeyType="go"
            submitBehavior="submit"
            onSubmitEditing={(e) => void save(e.nativeEvent.text)}
          />
          {problem && !problem.field ? <Notice message={problem.message} /> : null}
        </>
      )}
    </Screen>
  );
}
