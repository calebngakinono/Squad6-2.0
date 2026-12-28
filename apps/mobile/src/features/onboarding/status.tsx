import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";

export type OnboardingStatus = "loading" | "needed" | "done" | "error";
type Ctx = { status: OnboardingStatus; refresh: () => Promise<void> };

const OnboardingStatusContext = createContext<Ctx>({ status: "loading", refresh: async () => {} });

async function readStatus(userId: string): Promise<OnboardingStatus> {
  const { data, error } = await supabase.from("profile_private").select("onboarding_completed_at").eq("user_id", userId).single();
  if (error) return "error";
  return data.onboarding_completed_at ? "done" : "needed";
}

// Whether the signed-in athlete still has to go through onboarding. The root navigator uses it to
// decide which screens exist.
export function OnboardingStatusProvider({ children }: { children: ReactNode }) {
  const { session } = useSession();
  const userId = session?.user.id;
  // Kept with the account it belongs to, so a new sign-in never sees the previous account's status. (A `key` per
  // account did that too, but it also threw away every screen at the moment of signing in.)
  const [known, setKnown] = useState<{ userId: string; status: OnboardingStatus } | null>(null);
  const status = known && known.userId === userId ? known.status : "loading";

  const refresh = useCallback(async () => {
    if (userId) setKnown({ userId, status: await readStatus(userId) });
  }, [userId]);

  useEffect(() => {
    let active = true;
    if (!userId) return;
    readStatus(userId).then((found) => active && setKnown({ userId, status: found }));
    return () => {
      active = false;
    };
  }, [userId]);

  return <OnboardingStatusContext.Provider value={{ status, refresh }}>{children}</OnboardingStatusContext.Provider>;
}

export const useOnboardingStatus = () => useContext(OnboardingStatusContext);
