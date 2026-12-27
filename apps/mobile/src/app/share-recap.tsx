import { periodById } from "@squad-six/shared";
import { Redirect } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Pill } from "@/components/badge";
import { Button } from "@/components/button";
import { ShareSheet } from "@/components/share-sheet";
import { RecapPoster } from "@/features/recaps/poster";
import { recapToShare, type SharedRecap } from "@/features/recaps/share";
import { cardOf, choicesOf, chosenWith, FIRST_CHOICE } from "@/features/recaps/view";
import { compose } from "@/features/social/compose";
import { space } from "@/theme/tokens";

export default function ShareRecapScreen() {
  const [recap] = useState(recapToShare);
  return recap ? <ShareRecap {...recap} /> : <Redirect href="/" />;
}

// A season on its way out, as a picture through the phone's own share sheet or as a post. Both have only what is chosen under it.
function ShareRecap({ name, of, posted }: SharedRecap) {
  const [chosen, setChosen] = useState(FIRST_CHOICE);
  const card = of ? cardOf(of, chosen) : posted;
  return (
    <ShareSheet
      title="Share this season"
      name={`${periodById(card.season).name} recap`}
      poster={(at) => <RecapPoster {...at} card={card} name={name} />}
      others={
        of ? (
          <Button
            label="Post on Social"
            variant="secondary"
            accessibilityHint="Add a caption and choose who sees it before posting"
            onPress={() => compose({ kind: "season", card }, { fixed: true })}
          />
        ) : null
      }
      choices={
        of ? (
          <View style={styles.choices}>
            {choicesOf(of).map(({ key, chip }) => (
              <Pill key={key} label={chip} selected={chosen.includes(key)} onPress={() => setChosen((now) => chosenWith(now, key))} />
            ))}
          </View>
        ) : undefined
      }
    />
  );
}

const styles = StyleSheet.create({
  choices: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: space.sm },
});
