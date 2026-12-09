import type { SocialFollowRow } from "@squad-six/shared";
import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Avatar } from "@/components/avatar";
import { CertifiedMark } from "@/components/certified-mark";
import { EmptyState } from "@/components/empty-state";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { loadErrorMessage } from "@/lib/errors";
import { useCertified } from "@/features/photos/avatars";
import { loadFollowList } from "@/features/social/api";
import { SquadAvatar } from "@/features/squads/squad-photo";

// Who follows someone, or who and which squads they follow.
export default function FollowListScreen() {
  const { id, which, name } = useLocalSearchParams<{ id: string; which: "followers" | "following"; name?: string }>();
  const [rows, setRows] = useState<SocialFollowRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const certified = useCertified(rows?.filter((r) => r.kind === "person").map((r) => r.id) ?? []);

  const load = useCallback(async () => {
    try {
      setRows(await loadFollowList(id, which === "following" ? "following" : "followers"));
      setError(null);
    } catch (e) {
      setError(loadErrorMessage(which === "following" ? "who they follow" : "followers", e));
    }
  }, [id, which]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const title = which === "following" ? "Following" : "Followers";
  return (
    <Screen header>
      <Stack.Screen options={{ headerShown: true, title: name ? `${title} · ${name}` : title }} />
      {error && <Notice message={error} action={{ label: "Try again", onPress: () => void load() }} />}
      {rows === null && !error && <Loading label={`Loading ${title.toLowerCase()}`} />}
      {rows?.length === 0 && <EmptyState title={which === "following" ? "Not following anyone yet" : "No followers yet"} />}
      {rows && rows.length > 0 && (
        <ListGroup>
          {rows.map((r, i) => (
            <ListRow
              key={`${r.kind}:${r.id}`}
              leading={r.kind === "squad" ? <SquadAvatar squadId={r.id} name={r.name} size={36} /> : <Avatar name={r.name} path={r.avatar_path} size={36} />}
              title={r.name || (r.kind === "squad" ? "Squad" : "Squad Six athlete")}
              titleAccessory={r.kind === "person" && certified[r.id] ? <CertifiedMark /> : undefined}
              titleAccessoryLabel="certified"
              subtitle={[r.kind === "squad" ? "Squad" : null, r.city, r.i_follow ? "You follow" : null].filter(Boolean).join(" · ")}
              divider={i < rows.length - 1}
              onPress={() =>
                r.kind === "squad"
                  ? router.push({ pathname: "/squad-page/[id]", params: { id: r.id } })
                  : router.push({ pathname: "/athlete/[id]", params: { id: r.id } })
              }
            />
          ))}
        </ListGroup>
      )}
    </Screen>
  );
}
