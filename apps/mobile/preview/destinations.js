// Intercept only the outbound links from the sample Home. All other screen modules
// (and the actual navigator) continue to use Expo Router.
import { Alert } from "react-native";
export { useFocusEffect } from "expo-router";

function destination(target) {
  const path = typeof target === "string" ? target : target.pathname;
  Alert.alert("Home preview", `Destination · ${path}`);
}

export const router = { push: destination, navigate: destination };
