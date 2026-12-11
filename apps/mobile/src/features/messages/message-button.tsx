import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Alert } from "react-native";
import { Button } from "@/components/button";
import { dmApi, dmErrorMessage } from "./api";

/**
 * "Message" on someone's profile, only when we follow each other (and nobody blocked). Asks the server
 * again whenever my follow changes, since their follow-back decides it too.
 */
export function MessageButton({ userId, following }: { userId: string; following: boolean }) {
  const [can, setCan] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    dmApi.canMessage(userId).then(
      (yes) => live && setCan(yes),
      () => live && setCan(false),
    );
    return () => {
      live = false;
    };
  }, [userId, following]);
  if (!can) return null;
  return (
    <Button
      label="Message"
      variant="secondary"
      busy={busy}
      accessibilityHint="Opens a private conversation. You follow each other."
      onPress={async () => {
        setBusy(true);
        try {
          const id = await dmApi.open(userId);
          router.push({ pathname: "/messages/[id]", params: { id } });
        } catch (e) {
          Alert.alert("Couldn't open messages", dmErrorMessage(e));
        } finally {
          setBusy(false);
        }
      }}
    />
  );
}
