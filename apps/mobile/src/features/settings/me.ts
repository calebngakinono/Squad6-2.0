import { useCallback, useState } from "react";
import { people } from "@/features/squads/api";
import { remembered } from "@/lib/remembered";
import { useShown } from "@/lib/use-page";

type Me = { name: string | null; city: string | null };
const known = remembered<Me>();

/** My own name and city, as others see them. What was read last is there at once, and until then it isn't known. */
export function useMe(userId: string): Me | undefined {
  const [me, setMe] = useState(() => known.get(userId));
  useShown(
    useCallback(() => {
      people([userId]).then(
        (all) => {
          const read = all.get(userId);
          if (!read) return;
          known.set(userId, read);
          setMe(read);
        },
        () => {},
      );
    }, [userId]),
  );
  return me;
}
