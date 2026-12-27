import { SymbolView } from "expo-symbols";
import type { AndroidSymbol } from "expo-symbols";
import Svg, { Path } from "react-native-svg";
import { LINE, signs } from "@/theme/sign-files";

// Two kinds of icon. What belongs to Squad Six (tabs, activities, seasons, the cup) has its own sign, drawn in
// design/assets/icons.mjs. What people know from their phone (close, share, search, a chevron) stays the platform's:
// its SF Symbol on iPhone and the closest Material Symbol on Android, both drawn by expo-symbols. Only names in this
// table can be used, so a new one can't ship without its Android match: add a row here first.
const ICONS = {
  "arrow.up.right": "north_east",
  magnifyingglass: "search",
  "arrow.left.arrow.right": "swap_horiz",
  "arrow.up": "arrow_upward",
  "barcode.viewfinder": "barcode_scanner",
  "bubble.left.and.bubble.right": "forum",
  "bubble.left.and.bubble.right.fill": "forum",
  "bubble.right": "chat_bubble",
  camera: "photo_camera",
  "camera.fill": "photo_camera",
  "chart.bar.fill": "bar_chart",
  checkmark: "check",
  "checkmark.circle.fill": "check_circle",
  "checkmark.seal.fill": "verified",
  "chevron.down": "expand_more",
  "chevron.right": "chevron_right",
  "chevron.up": "expand_less",
  ellipsis: "more_horiz",
  "ellipsis.circle": "more_horiz",
  envelope: "mail",
  eye: "visibility",
  "eye.slash": "visibility_off",
  "person.badge.plus": "person_add",
  "person.fill": "person",
  "doc.text.viewfinder": "document_scanner",
  "flame.fill": "local_fire_department",
  heart: "favorite",
  "heart.fill": "favorite",
  "info.circle": "info",
  "line.3.horizontal": "menu",
  minus: "remove",
  "minus.circle": "do_not_disturb_on",
  number: "dialpad",
  paperplane: "send",
  trash: "delete",
  "photo.on.rectangle": "photo_library",
  "pause.fill": "pause",
  "play.circle": "play_circle",
  "play.fill": "play_arrow",
  plus: "add",
  scalemass: "monitor_weight",
  "square.and.arrow.up": "ios_share",
  "square.and.pencil": "edit_square",
  target: "target",
  "text.bubble": "chat",
  video: "videocam",
  xmark: "close",
} as const satisfies Record<string, AndroidSymbol>;

/** One of our own signs. */
export type Sign = keyof typeof signs;
/** An icon the app knows: one of our signs, or a platform symbol by its SF Symbol name. */
export type IconName = Sign | keyof typeof ICONS;
const isSign = (name: IconName): name is Sign => name in signs;

type Props = {
  /** One of our signs ("run") or an SF Symbol name ("flame.fill"). */
  name: IconName;
  size?: number;
  color: string;
  /** One even tone, for a symbol iOS would otherwise draw partly faded (eye.slash looks switched off). */
  flat?: boolean;
};

// Decorative: the text next to it carries the meaning, so screen readers skip it.
export function Icon({ name, size = 18, color, flat = false }: Props) {
  if (isSign(name)) return <OwnSign name={name} size={size} color={color} />;
  return (
    <SymbolView
      name={{ ios: name, android: ICONS[name] }}
      size={size}
      tintColor={color}
      type={flat ? "monochrome" : "hierarchical"}
      fallback={null}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size }}
    />
  );
}

function OwnSign({ name, size, color }: { name: Sign; size: number; color: string }) {
  const { line, solid } = signs[name];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {line ? <Path d={line} fill="none" stroke={color} strokeWidth={LINE} strokeLinejoin="round" /> : null}
      {solid ? <Path d={solid} fill={color} fillRule="evenodd" /> : null}
    </Svg>
  );
}
