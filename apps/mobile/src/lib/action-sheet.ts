import { ActionSheetIOS, Alert, Platform } from "react-native";

export type SheetItem<V> = { label: string; value: V; destructive?: boolean };

/** The system action sheet on iOS (an alert with buttons on Android). Resolves to the chosen value, or null. */
export function chooseAction<V>(title: string, items: SheetItem<V>[], message?: string, cancel = "Cancel"): Promise<V | null> {
  return new Promise((resolve) => {
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title,
          message,
          options: [...items.map((i) => i.label), cancel],
          cancelButtonIndex: items.length,
          destructiveButtonIndex: items.flatMap((item, i) => (item.destructive ? [i] : [])),
        },
        (i) => resolve(items[i]?.value ?? null),
      );
    } else {
      Alert.alert(title, message, [
        ...items.map((i) => ({ text: i.label, style: i.destructive ? ("destructive" as const) : undefined, onPress: () => resolve(i.value) })),
        { text: cancel, style: "cancel" as const, onPress: () => resolve(null) },
      ]);
    }
  });
}
