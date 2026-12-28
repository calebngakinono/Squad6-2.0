import { router, useIsFocused } from "expo-router";
import { useEffect } from "react";
import { useOnboardingStatus } from "@/features/onboarding/status";

// For the sign-in screens. An account that has finished onboarding opens the app by itself (app/_layout.tsx);
// one that has not, such as an account just made, goes back to the onboarding already open underneath. Left to the
// router, a second onboarding would open on top of the first.
export function useResumeOnboarding() {
  const focused = useIsFocused();
  const { status } = useOnboardingStatus();
  useEffect(() => {
    if (focused && status === "needed") router.dismissTo("/onboarding");
  }, [focused, status]);
}
