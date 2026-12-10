import { useState } from "react";
import { Alert } from "react-native";
import { Button } from "@/components/button";
import { haptic } from "@/lib/haptics";
import { followSquad, followUser, socialErrorMessage, unfollowSquad, unfollowUser } from "./api";
import { refreshFeeds } from "./use-feed";

/** Follow / Following for a person or a squad. Updates at once and puts it back if the server refuses. */
export function FollowButton({ kind, id, following, onChange }: { kind: "person" | "squad"; id: string; following: boolean; onChange: (now: boolean) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      label={following ? "Following" : "Follow"}
      variant={following ? "secondary" : "primary"}
      busy={busy}
      accessibilityHint={following ? "Stops following" : "Their posts show first in your For you feed"}
      onPress={async () => {
        const next = !following;
        onChange(next);
        setBusy(true);
        haptic.select();
        try {
          if (kind === "person") await (next ? followUser(id) : unfollowUser(id));
          else await (next ? followSquad(id) : unfollowSquad(id));
          refreshFeeds();
        } catch (e) {
          onChange(!next);
          Alert.alert("Couldn't do that", socialErrorMessage(e) ?? "Check your connection and try again.");
        } finally {
          setBusy(false);
        }
      }}
    />
  );
}
