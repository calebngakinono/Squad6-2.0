import { router, usePathname } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { AppState, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeOutUp, SlideInUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { T } from "@/components/screen-text";
import { notificationsModule } from "@/lib/notifications";
import { elevationStyle, useTheme } from "@/theme/theme";
import { layout, radius, space } from "@/theme/tokens";

type Toast = { id: string; title: string; body: string; url: string };

const SHOW_MS = 4500;

// While the app is open, iOS banners are held back (lib/notifications); a push that arrives then shows as
// this small card at the top instead, which opens what it's about. Not shown when you're already there
// (a chat message while the chat is open).
export function NotificationToasts() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const pathRef = useRef(path);
  useEffect(() => {
    pathRef.current = path;
  }, [path]);
  const [toast, setToast] = useState<Toast | null>(null);

  useEffect(() => {
    const N = notificationsModule();
    if (!N) return;
    const sub = N.addNotificationReceivedListener((n) => {
      const data = n.request.content.data as { url?: unknown; kind?: unknown } | undefined;
      // Only server pushes (they carry a kind); step cues and detection have their own place in the app.
      if (AppState.currentState !== "active" || typeof data?.kind !== "string" || typeof data.url !== "string") return;
      if (data.url === pathRef.current) return;
      setToast({ id: n.request.identifier, title: n.request.content.title ?? "Squad Six", body: n.request.content.body ?? "", url: data.url });
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast((cur) => (cur?.id === toast.id ? null : cur)), SHOW_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;
  return (
    <View pointerEvents="box-none" style={[styles.layer, { top: insets.top + space.xs }]}>
      <Animated.View key={toast.id} entering={SlideInUp.springify().damping(18)} exiting={FadeOutUp}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${toast.title}. ${toast.body}`}
          accessibilityHint="Opens it"
          accessibilityLiveRegion="polite"
          onPress={() => {
            setToast(null);
            router.push(toast.url as Parameters<typeof router.push>[0]);
          }}
          style={({ pressed }) => [
            styles.card,
            { backgroundColor: pressed ? t.color.surfacePressed : t.color.surfaceRaised },
            elevationStyle(t.elevation.raised, t.color),
          ]}
        >
          <T variant="label" numberOfLines={1}>
            {toast.title}
          </T>
          <T variant="small" tone="textMuted" numberOfLines={2}>
            {toast.body}
          </T>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: "absolute", left: layout.gutter, right: layout.gutter, zIndex: 100 },
  card: { borderRadius: radius.tile, borderCurve: "continuous", paddingHorizontal: space.md, paddingVertical: space.sm + space.xs, gap: 2 },
});
