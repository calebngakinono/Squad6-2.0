import { useId } from "react";
import { Image, StyleSheet, View } from "react-native";
import Svg, { ClipPath, Defs, Path, Image as Photo } from "react-native-svg";
import { emblemOf } from "@/theme/emblems";
import { emblems, emblemSets } from "@/theme/print-files";
import type { Layer } from "@/theme/prints";
import { Shapes } from "./print";

/** Up to this height the emblem is its ready-made picture. Drawing fifty for a list keeps the app busy for a tenth of a second. */
const SMALL = 40;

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
  const { scene, set } = emblemOf(squadId);
  const small = size <= SMALL;
  return (
    <View style={{ width: size, height: size, alignItems: "center" }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {small ? <Image source={emblems[scene].small[set]()} style={[StyleSheet.absoluteFill, { width: size, height: size }]} resizeMode="contain" accessible={false} accessibilityIgnoresInvertColors /> : null}
      {photo || !small ? <Drawn {...emblems[scene].drawing()} colors={small ? null : emblemSets[set]} photo={photo} height={size} /> : null}
    </View>
  );
}

type DrawnProps = { size: [number, number]; art: Layer[]; colors: Record<string, string> | null; photo?: string | null; height: number };

/** The emblem as shapes, unless its picture is already there (no `colors`), and the photo inside the rim. */
function Drawn({ size: [w, h], art, colors, photo, height }: DrawnProps) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const inside = art.flatMap((layer) => (Array.isArray(layer) ? [] : [layer.clip]))[0];
  return (
    <Svg width={(height * w) / h} height={height} viewBox={`0 0 ${w} ${h}`}>
      {colors ? <Shapes art={art} ink={(tone) => colors[tone]} id={`s${id}`} /> : null}
      {photo ? (
        <>
          <Defs>
            <ClipPath id={`p${id}`}>
              <Path d={inside} />
            </ClipPath>
          </Defs>
          <Photo href={{ uri: photo }} width={w} height={h} preserveAspectRatio="xMidYMid slice" clipPath={`url(#p${id})`} />
        </>
      ) : null}
    </Svg>
  );
}
