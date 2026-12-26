import { JOIN_NOTE_MAX } from "@squad-six/shared";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Keyboard, StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { CodeField, type CodeKind } from "@/components/code-field";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { PictureHeader, usePictureHeader } from "@/components/picture-header";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { TextField } from "@/components/text-field";
import { TextLink } from "@/components/text-link";
import { loadInvitation, squadApi } from "@/features/squads/api";
import { SquadAgreesOn } from "@/features/squads/commitments";
import { normalizeInviteCode, squadErrorMessage } from "@/features/squads/errors";
import { lampsOutside } from "@/features/squads/invite";
import { inviteCharacters } from "@/features/squads/invite-link";
import { doorOf, doorWords, lampsAt, whoIsIn, type Door, type Invitation } from "@/features/squads/joining";
import { clearPendingInvite } from "@/features/squads/pending-invite";
import { SquadTop } from "@/features/squads/squad-top";
import { isOffline } from "@/lib/errors";
import { haptic } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { openTab } from "@/lib/tab-link";
import { deviceToday } from "@/lib/today";
import { space } from "@/theme/tokens";

const CODE: CodeKind = { length: 8, read: inviteCharacters, input: { autoCapitalize: "characters", autoCorrect: false, autoComplete: "off", spellCheck: false } };

/** What a code turned out to be. */
type Answer = { invitation: Invitation } | { wrong: string } | { failed: string; offline: boolean };

// Opened from the Squad tab, Home or an invite link (squadsix://join?code=XXXXXXXX). A second invite tapped while this
// is open starts over with its own code: the request must go to the squad on screen.
export default function JoinScreen() {
  const { session } = useSession();
  const { code } = useLocalSearchParams<{ code?: string }>();
  return <Join key={code} userId={session!.user.id} invite={code ? normalizeInviteCode(code) : null} />;
}

// An empty line over the lake. The right code lights the squad's lanterns, and the next hook is about you.
function Join({ userId, invite }: { userId: string; invite: string | null }) {
  const { top, closed, named, onWords, onScroll } = usePictureHeader();
  const [code, setCode] = useState(invite ?? "");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [looks, setLooks] = useState(0);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);

  // The copy of the code that was saved for after signing up has done its job.
  useEffect(() => {
    if (invite) void clearPendingInvite();
  }, [invite]);

  const whole = code.length === CODE.length ? code : null;
  useEffect(() => {
    if (!whole) return;
    let live = true;
    loadInvitation(userId, whole).then(
      (invitation) => live && setAnswer(invitation ? { invitation } : { wrong: squadErrorMessage({ message: "invalid_invite_code" }) }),
      (e) => {
        if (!live) return;
        // The code is complete, and the way to try again would lie behind the keyboard.
        Keyboard.dismiss();
        // Looking again after a refusal: what is on the page stays, whether that works or not.
        setAnswer((now) => (now && "invitation" in now ? now : { failed: squadErrorMessage(e as { message?: string }), offline: isOffline(e) }));
      },
    );
    return () => {
      live = false;
    };
  }, [userId, whole, looks]);

  const invitation = answer && "invitation" in answer ? answer.invitation : null;
  const squad = invitation?.squad ?? null;
  const door = invitation ? doorOf(invitation) : null;
  const looking = whole !== null && answer === null;

  function type(next: string) {
    if (next === code) return;
    setCode(next);
    setAnswer(null);
    setRefused(null);
  }

  async function change(ask: (invitation: Invitation) => Promise<Invitation>) {
    if (!invitation) return;
    setBusy(true);
    setRefused(null);
    try {
      setAnswer({ invitation: await ask(invitation) });
    } catch (e) {
      setRefused(squadErrorMessage(e as { message?: string }));
      setLooks((n) => n + 1);
    } finally {
      setBusy(false);
    }
  }
  const askToJoin = () =>
    change(async (to) => {
      const request = await squadApi.requestToJoin(code, note);
      haptic.success();
      return { ...to, request };
    });
  const takeBack = () =>
    change(async (from) => {
      await squadApi.cancelRequest(from.request!);
      return { ...from, request: null };
    });

  const footers: Record<Door, React.ReactNode> = {
    open: <Button label="Ask to join" busy={busy} onPress={() => void askToJoin()} />,
    asked: (
      <>
        <Button label="Done" disabled={busy} onPress={() => router.back()} />
        <Button label="Cancel request" variant="ghost" busy={busy} onPress={() => void takeBack()} />
      </>
    ),
    full: <Button label="Start a squad" variant="secondary" onPress={() => router.replace("/create-squad")} />,
    mine: <Button label="Open your squad" onPress={() => openTab("/squad")} />,
    elsewhere: <Button label="Open your squad" onPress={() => openTab("/squad")} />,
  };

  return (
    <Screen
      header="picture"
      onScroll={onScroll}
      page={door ?? "code"}
      footer={
        door ? (
          <>
            {refused ? <Notice message={refused} /> : null}
            {footers[door]}
          </>
        ) : undefined
      }
    >
      <PictureHeader closed={closed} title={named ? (squad?.name ?? "Join a squad") : ""} />
      {/* A code from a link is on its way already: nothing to type. */}
      <SquadTop
        title={squad?.name ?? (looking && whole === invite ? null : "Got a code?")}
        squad={squad}
        lamps={squad && door ? lampsAt(door, squad.members) : lampsOutside(0, "open")}
        line={squad ? whoIsIn(squad.members) : looking && whole === invite ? null : "Anyone in the squad can send it to you."}
        place={squad?.city}
        today={deviceToday()}
        header={top}
        onWords={onWords}
      />
      {invitation && door ? (
        <>
          {door === "open" ? null : <DoorWords {...doorWords(door, invitation)} />}
          {invitation.about ? <T tone="textSecondary">{invitation.about}</T> : null}
          {door === "open" ? (
            <>
              {/* Commitments come before asking to join, so nobody joins without seeing them. */}
              <SquadAgreesOn joining squadId={invitation.squad.id} />
              <TextField
                label="Message to the captain (optional)"
                helper={`They also see your profile, with your city and this season’s workouts and points. ${note.length}/${JOIN_NOTE_MAX}`}
                value={note}
                onChangeText={setNote}
                multiline
                maxLength={JOIN_NOTE_MAX}
                placeholder="I run three times a week, mostly mornings."
              />
            </>
          ) : null}
          {door === "open" || door === "full" ? <TextLink label="Use another code" onPress={() => type("")} /> : null}
        </>
      ) : (
        <>
          {looking && whole === invite ? null : (
            <CodeField
              label="Invite code"
              kind={CODE}
              value={code}
              onChange={type}
              helper={looking ? "Looking for the squad…" : "Never an I, O, 0 or 1. You can paste the whole invitation, too."}
              error={answer && "wrong" in answer ? answer.wrong : null}
              autoFocus={!code}
              testID="invite-code"
            />
          )}
          {looking && whole === invite ? <Loading line label="Opening your invitation" /> : null}
          {answer && "failed" in answer ? (
            <Notice
              message={answer.failed}
              tone={answer.offline ? "info" : "danger"}
              action={{
                label: "Try again",
                onPress: () => {
                  setAnswer(null);
                  setLooks((n) => n + 1);
                },
              }}
            />
          ) : null}
        </>
      )}
    </Screen>
  );
}

function DoorWords({ title, text }: { title: string; text: string }) {
  return (
    <View style={styles.words} accessibilityLiveRegion="polite">
      <T variant="heading" accessibilityRole="header">
        {title}
      </T>
      <T tone="textSecondary">{text}</T>
    </View>
  );
}

const styles = StyleSheet.create({ words: { gap: space.xs } });
