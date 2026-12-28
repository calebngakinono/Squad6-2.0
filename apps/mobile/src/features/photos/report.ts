import { Alert } from "react-native";

/** Offers to report someone else's photo, asks once more, and says what happens (Apple requires a way to report). */
export function offerPhotoReport(what: string, send: () => Promise<unknown>): void {
  Alert.alert(what, undefined, [
    {
      text: "Report photo",
      style: "destructive",
      onPress: () =>
        Alert.alert("Report this photo?", "Squad Six reviews reported photos and removes anything that breaks the rules. They aren't told who reported it.", [
          { text: "Cancel", style: "cancel" },
          {
            text: "Report",
            style: "destructive",
            onPress: () =>
              send().then(
                () => Alert.alert("Thanks for reporting", "We'll take a look."),
                () => Alert.alert("Couldn't report it", "Try again in a minute."),
              ),
          },
        ]),
    },
    { text: "Cancel", style: "cancel" },
  ]);
}
