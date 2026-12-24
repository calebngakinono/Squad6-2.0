// Keep Home links to the sample destinations inside the isolated router.
import { router as native } from "expo-router";
import { Alert } from "react-native";
export { useFocusEffect } from "expo-router";

const routes = new Set(["/profile", "/settings", "/squad", "/standings", "/workout", "/strength", "/nutrition"]);
function open(target) {
  const path = typeof target === "string" ? target : target.pathname;
  if (routes.has(path.split("?")[0])) native.navigate(target);
  else Alert.alert("Outside this navigation sample", path);
}

export const router = { navigate: open, push: open };
