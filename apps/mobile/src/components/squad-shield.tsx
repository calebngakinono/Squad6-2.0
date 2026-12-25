import { useId } from "react";
import { View } from "react-native";
import Svg, { ClipPath, Defs, Image, Path } from "react-native-svg";
import { emblemOf } from "@/theme/emblems";
import { emblems } from "@/theme/print-files";
import type { Layer } from "@/theme/prints";
import { Shapes } from "./print";

type Props = {
  squadId: string;
  /** A link to the squad's photo. The emblem stands in without one, while it loads and when it can't. */
  photo?: string | null;
  /** The shield's height. It is centered in a square of this size, like a person's round picture. */
  size: number;
};

// Squads are shields, people are round: one look tells them apart. The rim keeps the squad's own color around a photo.
// Decorative, because the squad's name is always beside it.
export function SquadShield({ squadId, photo, size }: Props) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const { scene, colors } = emblemOf(squadId);
  const { size: [w, h], art }: { size: [number, number]; art: Layer[] } = emblems[scene].drawing();
  const inside = art.find((layer) => !Array.isArray(layer)) as Exclude<Layer, unknown[]>;
  return (
    <View style={{ width: size, height: size, alignItems: "center" }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={(size * w) / h} height={size} viewBox={`0 0 ${w} ${h}`}>
        <Shapes art={art} ink={(tone) => colors[tone]} id={`s${id}`} />
        {photo ? (
          <>
            <Defs>
              <ClipPath id={`p${id}`}>
                <Path d={inside.clip} />
              </ClipPath>
            </Defs>
            <Image href={{ uri: photo }} width={w} height={h} preserveAspectRatio="xMidYMid slice" clipPath={`url(#p${id})`} />
          </>
        ) : null}
      </Svg>
    </View>
  );
}
