import { router, Stack } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { AuthForm } from "@/features/auth/auth-form";
import { Field } from "@/theme/theme";
import { palette, space } from "@/theme/tokens";

// For members coming back. New people start with onboarding, which creates the account near its end.
// It is the door into the app, so it is on the floodlit field like onboarding is; the native header is painted
// to match.
export default function SignInScreen() {
  return (
    <Field>
      <Screen
        header
        footer={
          <Button
            variant="ghost"
            label="New to Squad Six? Get started"
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/onboarding"))}
          />
        }
      >
        <Stack.Screen
          options={{
            headerShown: true,
            title: "",
            headerStyle: { backgroundColor: palette.field.background },
            headerTintColor: palette.field.text,
            headerUserInterfaceStyle: "dark",
            contentStyle: { backgroundColor: palette.field.background },
          }}
        />
        <View style={styles.header}>
          <T variant="sign" accessibilityRole="header">
            Welcome back
          </T>
          <T tone="textMuted">Sign in to see your squad.</T>
        </View>
        <AuthForm initialMode="sign-in" />
      </Screen>
    </Field>
  );
}

const styles = StyleSheet.create({
  header: { gap: space.sm },
});
