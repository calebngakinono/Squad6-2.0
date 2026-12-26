import { router } from "expo-router";
import { ArtScreen } from "@/components/art-screen";
import { Button } from "@/components/button";

// A link that leads nowhere: too old, or cut short when it was copied. Without this file the router shows its
// own "Unmatched Route" page.
export default function NotFoundScreen() {
  return (
    <ArtScreen
      title="Wrong turn"
      body="This link doesn't lead anywhere. It may be old, or part of it may be missing."
      footer={<Button label="Go to Home" onPress={() => router.dismissTo("/")} />}
    />
  );
}
