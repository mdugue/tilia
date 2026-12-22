import type { PosterStyle } from "../art";
import type { ArtWordsData } from "../art-words";
import type { FoldBack } from "../back-parts";
import type { CardSetup } from "../card-fit";
import type { FontFile } from "../fonts";
import type { PosterLayout } from "../layout";
import type { FontMetrics } from "../metrics";
import type { PaperFit, Panels } from "../paper";
import type { View } from "./paint";
import type { PickArea } from "./scene";

/** A poster's style without what only the page has: functions become data. */
export type StyleData = Omit<
  PosterStyle,
  "measure" | "titleMeasure" | "words"
> & {
  metrics: FontMetrics;
  titleMetrics: FontMetrics;
  words: ArtWordsData;
};

/** What is drawn on a sheet. */
export type SheetContent =
  | {
      kind: "poster";
      layout: PosterLayout;
      /** How far the drawing is shrunk on the sheet. */
      scale: number;
    }
  | {
      kind: "card";
      fit: PaperFit;
      greeting: string;
      layout: PosterLayout;
      /** The whole sheet as it is printed; without it the card's front. */
      printed: Pick<CardSetup, "foldMarks" | "folded"> | null;
    }
  /** The back of a folded plan. */
  | { kind: "back"; back: FoldBack; panels: Panels };

/**
 * Everything a sheet is drawn from, as plain data: `artOf` makes its marks,
 * in the worker that paints it as on the page that prints it.
 */
export interface SheetData {
  content: SheetContent;
  style: StyleData;
  /** The sheet, in millimetres. */
  width: number;
  height: number;
  /** How far the paper's colour runs past it, for a print shop. */
  bleed: number;
}

/** What the page asks the worker that draws. */
export type DrawRequest =
  | {
      kind: "sheet";
      id: number;
      sheet: SheetData;
      /** The files of the faces it is set in. */
      fonts: readonly FontFile[];
    }
  | {
      kind: "paint";
      id: number;
      /** The sheet to paint: an answer for another one would not fit. */
      sheet: number;
      view: View;
      width: number;
      height: number;
    }
  /** The sheet's drawing as SVG text (`svgText`). */
  | { kind: "svg"; id: number; sheet: number }
  | {
      kind: "pictures";
      id: number;
      /** Pictures the page read for the worker, by their address. */
      pictures: readonly { href: string; picture: ImageBitmap }[];
    };

export type DrawReply =
  | {
      kind: "sheet";
      id: number;
      picks: readonly PickArea[];
      /** Pictures a worker cannot read (drawings): the page reads them. */
      unread: readonly string[];
    }
  | { kind: "pictures"; id: number }
  | { kind: "paint"; id: number; picture: ImageBitmap | null }
  | { kind: "svg"; id: number; svg: string | null }
  | { kind: "failed"; id: number; message: string };
