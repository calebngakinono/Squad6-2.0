import { useEffect, useEffectEvent, useState } from "react";
import { AppState, View } from "react-native";
import { ArtScreen } from "@/components/art-screen";
import { Button } from "@/components/button";
import { Notice } from "@/components/notice";
import { T } from "@/components/screen-text";
import { TextLink } from "@/components/text-link";
import { supabase } from "@/lib/supabase";
import { emailAuthProblem, needsConfirming } from "./messages";

type Props = { email: string; password: string; onChangeEmail: () => void; onSignIn: () => void };

// The account exists and waits for its email to be confirmed. The link opens in a browser, so coming back to the
// app signs in with the details just typed. The password is only ever kept on this screen.
export function ConfirmEmail({ email, password, onChangeEmail, onSignIn }: Props) {
  const [busy, setBusy] = useState<"check" | "resend" | null>(null);
  const [note, setNote] = useState<{ tone: "danger" | "success" | "info"; text: string } | null>(null);

  async function check(asked: boolean) {
    if (busy) return;
    if (asked) {
      setBusy("check");
      setNote(null);
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    // Signed in: keep waiting, the app opens once the account has loaded.
    if (!error || !asked) return;
    setBusy(null);
    setNote({ tone: needsConfirming(error) ? "info" : "danger", text: emailAuthProblem(error).message });
  }

  const cameBack = useEffectEvent(() => void check(false));
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") cameBack();
    });
    return () => sub.remove();
  }, []);

  async function resend() {
    setBusy("resend");
    setNote(null);
    const { error } = await supabase.auth.resend({ type: "signup", email });
    setBusy(null);
    setNote(error ? { tone: "danger", text: emailAuthProblem(error).message } : { tone: "success", text: "Sent again. It can take a minute to arrive." });
  }

  return (
    <ArtScreen
      title="Check your email"
      body={
        <T tone="textSecondary">
          We sent a link to <T>{email}</T>. Open it to confirm your account, then come back here.
        </T>
      }
      footer={<Button label="I've confirmed it" busy={busy === "check"} disabled={busy === "resend"} onPress={() => void check(true)} />}
    >
      <View>
        <TextLink lead="Didn't get it?" label="Send it again" disabled={busy !== null} onPress={() => void resend()} />
        <TextLink lead="Wrong address?" label="Change it" disabled={busy !== null} onPress={onChangeEmail} />
        <TextLink lead="Already have an account?" label="Sign in" disabled={busy !== null} onPress={onSignIn} />
      </View>
      {note ? <Notice tone={note.tone} message={note.text} /> : null}
    </ArtScreen>
  );
}
