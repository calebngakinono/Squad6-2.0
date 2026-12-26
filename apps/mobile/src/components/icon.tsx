import { SymbolView } from "expo-symbols";
import type { AndroidSymbol } from "expo-symbols";
import Svg, { Path } from "react-native-svg";
import { LINE, signs } from "@/theme/sign-files";

// Two kinds of icon. What belongs to Squad Six (tabs, activities, seasons, the cup) has its own sign, drawn in
// design/assets/icons.mjs. What people know from their phone (close, share, search, a chevron) stays the platform's:
// its SF Symbol on iPhone and the closest Material Symbol on Android, both drawn by expo-symbols. Only names in this
// table can be used, so a new one can't ship without its Android match: add a row here first.
const ICONS = {
  stopwatch: "timer",
  "arrow.up.right": "north_east",
  magnifyingglass: "search",
  "arrow.left.arrow.right": "swap_horiz",
  "arrow.right": "arrow_forward",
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
  "figure.elliptical": "directions_run",
  "figure.strengthtraining.traditional": "fitness_center",
  "person.badge.plus": "person_add",
  "person.fill": "person",
  "doc.text.viewfinder": "document_scanner",
  "fork.knife": "restaurant",
  flame: "local_fire_department",
  "flame.fill": "local_fire_department",
  heart: "favorite",
  "heart.fill": "favorite",
  "info.circle": "info",
  "line.3.horizontal": "menu",
  "list.number": "format_list_numbered",
  minus: "remove",
  "minus.circle": "do_not_disturb_on",
  number: "dialpad",
  paperplane: "send",
  trash: "delete",
  "photo.on.rectangle": "photo_library",
  "play.circle": "play_circle",
  "play.fill": "play_arrow",
  plus: "add",
  scalemass: "monitor_weight",
  "square.and.arrow.up": "ios_share",
  "square.and.pencil": "edit_square",
  "wand.and.stars": "edit_note",
  "star.fill": "star",
  target: "target",
  "text.bubble": "chat",
  xmark: "close",
} as const satisfies Record<string, AndroidSymbol>;

/** One of our own signs. */
export type Sign = keyof typeof signs;
/** An icon the app knows: one of our signs, or a platform symbol by its SF Symbol name. */
export type SFSymbol = Sign | keyof typeof ICONS;
const isSign = (name: SFSymbol): name is Sign => name in signs;

type Props = {
  /** One of our signs ("run") or an SF Symbol name ("flame.fill"). */
  name: SFSymbol;
  size?: number;
  color: string;
  /** One even tone, for a symbol iOS would otherwise draw partly faded (eye.slash looks switched off). */
  flat?: boolean;
};

// Decorative: the text next to it carries the meaning, so screen readers skip it.
export function Icon({ name, size = 18, color, flat = false }: Props) {
  return (
    isSign(name) ? <OwnSign name={name} size={size} color={color} /> : <SymbolView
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
      <Path d={line} fill="none" stroke={color} strokeWidth={LINE} strokeLinejoin="round" />
      <Path d={solid} fill={color} fillRule="evenodd" />
    </Svg>
  );
}
