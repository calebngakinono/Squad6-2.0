import { periodById } from "@squad-six/shared";
import { Redirect } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Pill } from "@/components/badge";
import { ShareSheet } from "@/components/share-sheet";
import { RecapPoster } from "@/features/recaps/poster";
import { recapToShare, type SharedRecap } from "@/features/recaps/share";
import { choicesOf, chosenWith, FIRST_CHOICE } from "@/features/recaps/view";
import { space } from "@/theme/tokens";

export default function ShareRecapScreen() {
  const [recap] = useState(recapToShare);
  return recap ? <ShareRecap {...recap} /> : <Redirect href="/" />;
}

// A season on its way out. Its picture has only what is chosen under it.
function ShareRecap(recap: SharedRecap) {
  const [chosen, setChosen] = useState(FIRST_CHOICE);
  return (
    <ShareSheet
      title="Share this season"
      name={`${periodById(recap.recap.period_id).name} recap`}
      poster={(at) => <RecapPoster {...recap} {...at} chosen={chosen} />}
      choices={
        <View style={styles.choices}>
          {choicesOf(recap).map(({ key, chip }) => (
            <Pill key={key} label={chip} selected={chosen.includes(key)} onPress={() => setChosen((now) => chosenWith(now, key))} />
          ))}
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  choices: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: space.sm },
});
