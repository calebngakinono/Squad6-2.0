import { usePathname } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { AppState, StyleSheet, View } from "react-native";
import Animated, { Easing, FadeOutUp, SlideInUp, useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Toast } from "@/components/toast";
import { notificationsModule } from "@/lib/notifications";
import { layout, motion, space } from "@/theme/tokens";
import { useOpenAddress } from "./routing";

type Message = { id: string; title: string; body: string; url: string };

const SHOW_MS = 4500;

// While the app is open, iOS banners are held back (lib/notifications); a push that arrives then shows as
// this small card at the top instead, which opens what it's about. Not shown when you're already there
// (a chat message while the chat is open).
export function NotificationToasts() {
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const pathRef = useRef(path);
  useEffect(() => {
    pathRef.current = path;
  }, [path]);
  const [toast, setToast] = useState<Message | null>(null);
  const openAddress = useOpenAddress();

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
      <Animated.View key={toast.id} entering={reduced ? undefined : SlideInUp.duration(motion.duration.slow).easing(Easing.out(Easing.cubic))} exiting={reduced ? undefined : FadeOutUp}>
        <Toast title={toast.title} body={toast.body} onPress={() => {
          setToast(null);
          openAddress(toast.url);
        }} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: "absolute", left: layout.gutter, right: layout.gutter, zIndex: 100 },
});
