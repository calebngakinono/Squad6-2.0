import { Stack } from "expo-router";
import { Children, type ReactNode, type RefObject } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { useSharePicture, type CardHandle } from "@/lib/share-image";
import { layout, space } from "@/theme/tokens";
import { Button } from "./button";
import { ButtonRow } from "./button-row";
import { Screen } from "./screen";
import { SheetClose } from "./sheet-close";

/** The picture takes this much of the screen's height at most, so the ways to share it are on the screen as well. */
const SHARE = 0.55;
/** With something under it that changes the picture, both have to be on the screen. */
const CHANGING = 0.44;

type Props = {
  title: string;
  /** What the picture is called where it ends up. */
  name: string;
  poster: (at: { width: number; picture: RefObject<CardHandle | null> }) => ReactNode;
  /** Buttons for ways out other than the phone's own. One stands beside it, two have a row under it, and large words a line for each. */
  others?: ReactNode;
  /** What to put on the picture. */
  choices?: ReactNode;
  /** What came of the ways out. */
  children?: ReactNode;
};

// Something of mine on its way out: its picture as large as it fits, and under it the ways to share it.
export function ShareSheet({ title, name, poster, others, choices, children }: Props) {
  const { width, height, fontScale } = useWindowDimensions();
  const { picture, busy, share } = useSharePicture();
  const wide = Math.min(width, layout.modalWidth) - 2 * layout.gutter;
  const ways = Children.toArray(others);
  const beside = ways.length === 1 && fontScale <= layout.largeText;
  // Beside another one there is no room for its sign on a small phone.
  const own = <Button label="Share picture" icon={beside ? undefined : "square.and.arrow.up"} busy={busy !== null} onPress={() => share(name)} />;
  return (
    <Screen
      header
      footer={
        beside ? (
          <ButtonRow>
            {own}
            {ways}
          </ButtonRow>
        ) : (
          <>
            {own}
            {ways.length > 0 ? <ButtonRow>{ways}</ButtonRow> : null}
          </>
        )
      }
    >
      <Stack.Screen options={{ title, headerLeft: () => <SheetClose label="Close" /> }} />
      <View style={styles.middle}>
        {poster({ width: Math.round(Math.min(wide, height * (choices ? CHANGING : SHARE) * 0.8)), picture })}
        {choices ?? <View style={styles.said}>{children}</View>}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  middle: { flexGrow: 1, alignItems: "center", justifyContent: "center", gap: space.inset },
  // Its room is always there, so the picture stays where it is when the words come.
  said: { alignSelf: "stretch", minHeight: 21 },
});
