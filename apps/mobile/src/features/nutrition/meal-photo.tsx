import { useEffect, useState } from "react";
import { Image, StyleSheet, View, type ImageStyle, type StyleProp } from "react-native";
import { Icon } from "@/components/icon";
import { photoUrl } from "@/features/photos/api";
import { useTheme } from "@/theme/theme";
import { radius } from "@/theme/tokens";

/** A saved meal's photo (private bucket, short-lived link), or null while loading or when it can't be read. */
export function useMealPhoto(path: string | null): string | null {
  const [url, setUrl] = useState<{ path: string; url: string | null } | null>(null);
  useEffect(() => {
    if (!path) return;
    let live = true;
    void photoUrl("meal-photos", path).then((u) => live && setUrl({ path, url: u }));
    return () => {
      live = false;
    };
  }, [path]);
  return path && url?.path === path ? url.url : null;
}

/** A meal's thumbnail in lists: its photo, or a plate icon on a soft tile. */
export function MealThumb({ path, uri, size = 44 }: { path: string | null; uri?: string | null; size?: number }) {
  const t = useTheme();
  const remote = useMealPhoto(uri ? null : path);
  const source = uri ?? remote;
  const box: StyleProp<ImageStyle> = { width: size, height: size, borderRadius: radius.field - 2 };
  if (source) return <Image source={{ uri: source }} style={[styles.image, box]} resizeMode="cover" accessibilityIgnoresInvertColors />;
  return (
    <View style={[styles.empty, box, { backgroundColor: t.color.surfaceSunken }]}>
      <Icon name="fork.knife" size={size * 0.42} color={t.color.textMuted} />
    </View>
  );
}

const styles = StyleSheet.create({
  image: { borderCurve: "continuous" },
  empty: { alignItems: "center", justifyContent: "center", borderCurve: "continuous" },
});
