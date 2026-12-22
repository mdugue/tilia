import type { PosterStyle } from "../art";
import type { ArtWordsData } from "../art-words";
import type { FoldBack } from "../back-parts";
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

/** Everything a poster on its sheet is drawn from. */
export interface SheetData {
  layout: PosterLayout;
  style: StyleData;
  /** The sheet, in millimetres, and how far the drawing is shrunk on it. */
  width: number;
  height: number;
  scale: number;
  bleed: number;
  /** A card's front in place of the poster: its paper and greeting. */
  card: { fit: PaperFit; greeting: string } | null;
  /** The back of a folded plan in place of its front. */
  back: { back: FoldBack; panels: Panels } | null;
  fonts: readonly FontFile[];
}

/** What the page asks the worker that draws. */
export type DrawRequest =
  | { kind: "sheet"; id: number; sheet: SheetData }
  | {
      kind: "paint";
      id: number;
      /** The sheet to paint: an answer for another one would not fit. */
      sheet: number;
      view: View;
      width: number;
      height: number;
    }
  | { kind: "markup"; id: number; sheet: number }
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
  | { kind: "markup"; id: number; markup: string | null }
  | { kind: "failed"; id: number; message: string };
