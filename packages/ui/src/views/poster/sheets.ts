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

const onSheet = (
  { height, width }: PaperFit,
  style: StyleData,
  bleed: number,
  content: SheetContent
): SheetData => ({ bleed, content, height, style, width });

const frontOf = (
  { fit, layout }: Laid,
  isCard: boolean,
  greeting: string
): SheetContent =>
  isCard
    ? { fit, greeting, kind: "card", layout, printed: null }
    : { kind: "poster", layout, scale: fit.scale };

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
  const isCard = card !== null;
  const greeting = card?.greeting ?? "";
  const front = useMemo(
    () =>
      laid && style
        ? onSheet(laid.fit, style, bleed, frontOf(laid, isCard, greeting))
        : null,
    [laid, style, bleed, isCard, greeting]
  );
  const backSheets = useMemo(() => {
    const panels = laid?.fit.panels;
    return panels && style && !isCard
      ? backs.map((back, index) =>
          onSheet(laid.fit, style, bleed, {
            back: index === 0 ? back : coverOnly(back),
            kind: "back",
            panels,
          })
        )
      : [];
  }, [laid, style, bleed, isCard, backs]);
  const printed = useMemo(
    () =>
      card && front?.content.kind === "card"
        ? {
            ...front,
            content: { ...front.content, printed: card },
            ...cardSheet(front.content.fit, card.folded),
          }
        : null,
    [front, card]
  );
  return useMemo(
    () => (laid && front ? { backs: backSheets, front, laid, printed } : null),
    [laid, front, backSheets, printed]
  );
};
