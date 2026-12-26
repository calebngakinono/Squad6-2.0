import { router, Stack } from "expo-router";
import { ArtScreen } from "@/components/art-screen";
import { TextLink } from "@/components/text-link";
import { AccountChoices } from "@/features/auth/account-choices";
import { useResumeOnboarding } from "@/features/auth/resume-onboarding";
import { artHeader } from "@/theme/navigation";

// For members coming back. New people start with onboarding, which creates the account near its end.
export default function SignInScreen() {
  useResumeOnboarding();
  return (
    <>
      <Stack.Screen options={artHeader} />
      <ArtScreen
        title="Welcome back"
        body="Sign in to see your squad."
        footer={
          <>
            <AccountChoices mode="sign-in" />
            <TextLink
              align="center"
              lead="New to Squad Six?"
              label="Get started"
              onPress={() => (router.canGoBack() ? router.back() : router.replace("/onboarding"))}
            />
          </>
        }
      />
    </>
  );
}
