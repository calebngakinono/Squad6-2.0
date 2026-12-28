import { router } from "expo-router";
import { Avatar } from "@/components/avatar";
import { useAvatarPaths } from "@/features/photos/avatars";
import { SquadAvatar } from "@/features/squads/squad-photo";
import { useTheme } from "@/theme/theme";
import type { CabinetOwner } from "./api";

type Props = {
  owner: CabinetOwner;
  /** Null while it is read. */
  name: string | null;
  size: number;
  mine?: boolean;
  /** A ring that stands out on a landscape. Mine is always in teal. */
  ring?: string;
};

/** Whose an award is: an athlete's round picture, or a squad's shield. */
export function Face({ owner: { kind, id }, name, size, mine = false, ring }: Props) {
  const { color } = useTheme();
  const path = useAvatarPaths([kind === "athlete" ? id : null])[id];
  if (kind === "squad") return <SquadAvatar squadId={id} size={size} />;
  return <Avatar name={name} letters={name === null ? "" : undefined} path={path} size={size} tone={mine ? "accent" : "raised"} ringColor={ring && (mine ? color.accent : ring)} ringWidth={3} />;
}

export const openOwner = ({ kind, id }: CabinetOwner) => router.push(kind === "squad" ? { pathname: "/squad-page/[id]", params: { id } } : { pathname: "/athlete/[id]", params: { id } });
