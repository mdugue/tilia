import { useMemo } from "react";

import { artWordsData } from "./art-words";
import type { ArtWords } from "./art-words";
import { coverOnly } from "./back-parts";
import type { FoldBack } from "./back-parts";
import { cardSheet } from "./card-fit";
import type { CardSetup } from "./card-fit";
import type { SheetContent, SheetData, StyleData } from "./draw/protocol";
import type { PosterLayout } from "./layout";
import type { PaperFit } from "./paper";

/** A poster laid out, and the paper it goes on. */
export interface Laid {
  fit: PaperFit;
  layout: PosterLayout;
}

/** The sheets a poster or a card is seen, saved and printed from. */
export interface Sheets {
  laid: Laid;
  /** The poster, or the front of a card. */
  front: SheetData;
  /**
   * A folded plan's backs, one for each cover: the first is whole, of the
   * others only the covers are drawn, since nothing else differs.
   */
  backs: readonly SheetData[];
  /** The paper a card is printed on. */
  printed: SheetData | null;
}

/**
 * Everything there is to draw, as data; `null` while nothing is laid out.
 * Each sheet stays the same object while it would look the same: whoever
 * draws one keeps the drawing for it.
 */
export const useSheets = (
  laid: Laid | null,
  look: Omit<StyleData, "words">,
  words: ArtWords,
  {
    backs,
    bleed,
    card,
  }: { backs: readonly FoldBack[]; bleed: number; card: CardSetup | null }
): Sheets | null => {
  const layout = laid?.layout;
  const style = useMemo(
    () => (layout ? { ...look, words: artWordsData(words, layout) } : null),
    [look, words, layout]
  );
  return useMemo(() => {
    if (!(laid && style)) {
      return null;
    }
    const { fit } = laid;
    const { height, panels, scale, width } = fit;
    const on = (content: SheetContent): SheetData => ({
      bleed,
      content,
      height,
      style,
      width,
    });
    if (card) {
      const { greeting } = card;
      const drawn = {
        fit,
        greeting,
        kind: "card",
        layout: laid.layout,
      } as const;
      return {
        backs: [],
        front: on({ ...drawn, printed: null }),
        laid,
        printed: {
          ...on({ ...drawn, printed: card }),
          ...cardSheet(fit, card.folded),
        },
      };
    }
    return {
      backs: panels
        ? backs.map((back, index) =>
            on({
              back: index === 0 ? back : coverOnly(back),
              kind: "back",
              panels,
            })
          )
        : [],
      front: on({ kind: "poster", layout: laid.layout, scale }),
      laid,
      printed: null,
    };
  }, [laid, style, backs, bleed, card]);
};
