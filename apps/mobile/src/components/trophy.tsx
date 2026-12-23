import Svg, { Circle, Defs, LinearGradient, Path, Stop } from "react-native-svg";
import { useId } from "react";
import { View } from "react-native";
import { useTheme } from "@/theme/theme";
import { medal, size } from "@/theme/tokens";
import type { SeasonPrint } from "@/theme/seasons";

// The competition result supplies both place and edition. No implied award for an empty result.
export function Trophy({ print, place, label, locked = false }: {
  print: SeasonPrint; place: keyof typeof medal; label: string; locked?: boolean;
}) {
  const id = "cup" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const { color } = useTheme();
  const metal = medal[place];
  const edge = locked ? color.disabled : metal.mid;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${label}, ${print.period.name}, ${metal.name}${locked ? ", locked" : ""}`}>
      <Svg width={size.avatar.profile} height={size.avatar.profile} viewBox="0 0 80 80">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0.35">
            <Stop offset="0" stopColor={metal.deep} /><Stop offset="0.45" stopColor={metal.top} />
            <Stop offset="0.8" stopColor={metal.mid} /><Stop offset="1" stopColor={metal.deep} />
          </LinearGradient>
        </Defs>
        <Path d="M24 16H8Q10 38 29 38M56 16H72Q70 38 51 38" stroke={edge} strokeWidth={4} fill="none" />
        <Path d="M18 9H62L58 32Q55 44 44 49L46 58L57 63H23L34 58L36 49Q25 44 22 32Z" fill={locked ? color.borderStrong : `url(#${id})`} />
        <Path d="M24 14H56L53 31Q49 40 40 44Q31 40 27 31Z" fill={color.surfaceSunken} />
        <Circle cx="44" cy="23" r="6" fill={edge} />
        <Path d="M27 30L34 23 42 30 51 24 54 30 40 38Z" fill={locked ? color.disabled : print.accent} />
        <Path d="M20 67H60V73H20Z" fill={edge} />
      </Svg>
    </View>
  );
}
