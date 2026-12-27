import type { SocialSeasonCard } from "@squad-six/shared";
import type { RefObject } from "react";
import { Poster, PosterBrand, px } from "@/components/poster";
import type { CardHandle } from "@/lib/share-image";
import { CREAM } from "@/theme/prints";
import { SeasonPicture } from "./picture";
import { spokenOf } from "./view";

type Props = {
  card: SocialSeasonCard;
  /** What its athlete is called. A squad's name is on its card. */
  name: string | null;
  /** How wide it stands on this screen. The picture itself keeps its size. */
  width: number;
  picture: RefObject<CardHandle | null>;
};

/** A season as the picture that leaves the app. */
export const RecapPoster = ({ card, name, width, picture }: Props) => (
  <Poster width={width} picture={picture} label={`${spokenOf(card, name)}.`}>
    <SeasonPicture card={card} name={name} unit={px(1)} brand={<PosterBrand color={CREAM} />} />
  </Poster>
);
