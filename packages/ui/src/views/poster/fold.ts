import type { ArtWords } from "./art-words";
import { boxName, BOX_WIDTH } from "./layout";
import type { PosterBox, PosterLayout, TreeForm } from "./layout";
import type { Measure } from "./metrics";
import {
  GOOD_SHARE,
  MAX_SCALE,
  panelSize,
  PAPERS,
  READABLE_POINTS,
  readabilityOf,
  readableShare,
  smallestPoints,
} from "./paper";
import type { PaperFit, Panels, SheetSide } from "./paper";
import { drawingHeight, frameOf } from "./register";

/*
 * "Faltplan": a poster on a sheet that is folded like a road map. No format
 * is fixed: one pocket size, and the sheet grows panel by panel. Which
 * sheet a tree goes on follows from the tree: the smallest one on which its
 * names are as large as asked for, with few creases through them.
 * Everything in millimetres.
 */

/** One panel, which is what the folded plan measures in the hand. */
const POCKET: readonly [number, number] = [105, 198];
/** Rows are folded first, in a zigzag: an odd number shows one panel of the front outside. */
const ROWS = [1, 3, 5] as const;
/** Fewer panels in one row are an A4 sheet, and that is offered as such. */
const LEAST_COLUMNS: Record<(typeof ROWS)[number], number> = {
  1: 4,
  3: 3,
  5: 3,
};
const MOST_COLUMNS = 16;
/** A pack of more layers does not fold flat any more. */
const MOST_LAYERS = 48;
/** What a print shop's roll takes: its width, and the longest sheet of the A sizes. */
const ROLL_WIDTH = 841;
const ROLL_LENGTH = 1682;

/** How large the names of a folded plan are to come out at least, in points. */
export const FOLD_TEXTS = ["compact", "easy", "large"] as const;
export type FoldText = (typeof FOLD_TEXTS)[number];
const FOLD_POINTS: Record<FoldText, number> = {
  compact: READABLE_POINTS,
  easy: 8,
  large: 10,
};

export interface FoldSheet {
  /** "A4-across", else the panels: "5x3". */
  id: string;
  /** Folded so that the middle of a fan has a panel of its own; no use to others. */
  forFans?: true;
  panels: Panels;
  width: number;
  height: number;
}

/** A sheet of an A size, whole: its panels take the size that divides it. */
const wholeSheet = (
  size: "A0" | "A1" | "A2" | "A3" | "A4",
  side: "upright" | "across" | "fan",
  columns: number,
  rows: number
): FoldSheet => {
  const [short, long] = PAPERS.find(({ id }) => id === size)?.size ?? [0, 0];
  const across = side === "across";
  return {
    height: across ? short : long,
    id: `${size}-${side}`,
    panels: { columns, rows },
    width: across ? long : short,
    ...(side === "fan" ? { forFans: true } : {}),
  };
};

/** Whether a sheet is printed and folded as it is bought, with nothing to cut off. */
export const isWhole = ({ id }: { id: string }): boolean => id.startsWith("A");

/** The sheets a home printer takes. */
const HOME_SHEETS: readonly FoldSheet[] = [
  wholeSheet("A4", "upright", 3, 3),
  wholeSheet("A4", "across", 4, 3),
  wholeSheet("A3", "upright", 3, 3),
  wholeSheet("A3", "across", 4, 3),
];

/**
 * The sheets of a print shop, with nothing to cut off: each folds into about
 * 99 × 210 or 105 × 198 mm. With an even number of rows the front lies
 * wholly inside; the columns are even too, or the panel at the other end
 * would stand on its head.
 */
const LARGE_SHEETS: readonly FoldSheet[] = [
  wholeSheet("A2", "upright", 4, 3),
  wholeSheet("A2", "across", 6, 2),
  wholeSheet("A1", "upright", 6, 4),
  wholeSheet("A1", "across", 8, 3),
  wholeSheet("A0", "upright", 8, 6),
  wholeSheet("A0", "across", 12, 4),
  wholeSheet("A0", "fan", 7, 5),
];

/** Pocket sheets that are an A size but for a millimetre. */
const AS_WHOLE = new Set(["4x3", "8x3"]);

const pocketSheets = (): FoldSheet[] => {
  const sheets: FoldSheet[] = [];
  const [panelWidth, panelHeight] = POCKET;
  for (const rows of ROWS) {
    for (
      let columns = LEAST_COLUMNS[rows];
      columns <= MOST_COLUMNS;
      columns += 1
    ) {
      const width = columns * panelWidth;
      const height = rows * panelHeight;
      const id = `${columns}x${rows}`;
      if (
        !AS_WHOLE.has(id) &&
        columns * rows <= MOST_LAYERS &&
        Math.min(width, height) <= ROLL_WIDTH &&
        Math.max(width, height) <= ROLL_LENGTH
      ) {
        sheets.push({
          height,
          id,
          panels: { columns, rows },
          width,
        });
      }
    }
  }
  return sheets;
};

const bySize = (
  a: { width: number; height: number },
  b: { width: number; height: number }
): number => a.width * a.height - b.width * b.height;

/** Every sheet a plan can go on, the smallest first. */
export const FOLD_SHEETS: readonly FoldSheet[] = [
  ...HOME_SHEETS,
  ...LARGE_SHEETS,
  ...pocketSheets(),
].toSorted(bySize);

/**
 * Offered for a fan beside the sheet that fits: its middle wants a panel of
 * its own, so an odd number of columns. All others are offered the A sizes.
 */
const OFFERED_FOR_FANS = new Set([
  "A4-upright",
  "A3-upright",
  "3x3",
  "5x3",
  "7x5",
  "A0-fan",
]);

/** The smallest paper a plan can be printed on, to be cut out of it. */
export const paperUnder = (width: number, height: number): string | null => {
  const short = Math.min(width, height);
  const long = Math.max(width, height);
  const found = PAPERS.filter(isWhole).find(
    ({ size }) => size[0] >= short && size[1] >= long
  );
  return found?.id ?? null;
};

/** A plan's sheet, how the drawing stands on it, and in which form. */
export interface FoldFit extends PaperFit {
  panels: Panels;
  form: TreeForm;
  /** Where the drawing would stand; `PosterLayout.fold` says where it does. */
  left: number;
  top: number;
}

interface Judged {
  fit: FoldFit;
  /** Paper used, dearer with names on creases and with empty panels. */
  cost: number;
}

/** One form a tree can take, laid out. */
export interface FoldForm {
  form: TreeForm;
  layout: PosterLayout;
}

/** Room kept between a text and a crease, in mm on the paper. */
export const CREASE_ROOM = 1.5;
/** A crease may run through this much of a box at its top and foot: no text is there. */
export const TEXT_INSET = 3;
/** The drawing is tried at this many places, in thirds and sixths of its spare room. */
const PLACES_ACROSS = [-3, -2, -1, 0, 1, 2, 3] as const;
const PLACES_DOWN = [0, 1, 2, 3, 4, 5, 6] as const;
/** Less room than this, in mm, is none. */
const NO_ROOM = 1e-6;
/** Where it stands when all places are as good: the middle, a little above it. */
const MIDDLE_DOWN = 2.8;
const NAME_COST = 0.15;
/** Boxes above one another leave each other little room to step aside, so more names stay there. */
const STAGGERED_NAME_COST = 0.9;
const ROOT_COST = 0.15;
/** For standing off the middle, by the share of the sheet it is off. */
const PLACE_COST = 0.6;
const EMPTY_COST = 0.25;
/** A sheet that is no A size is cut out of a larger one, which is paid for too. */
const CUT_COST = 0.15;
/** Another form of the tree must save this much to be taken over the first. */
const FORM_GAIN = 0.95;
const SQUARE_MM = 1e4;

/** The panel a place on the sheet lies in, counted along one side. */
const panelAt = (at: number, panel: number): number => Math.floor(at / panel);

type PanelSize = ReturnType<typeof panelSize>;

/** Creases through the drawing standing at `left`, `top`, and the panels it uses. */
const judgePlace = (
  boxes: readonly PosterBox[],
  scale: number,
  left: number,
  top: number,
  { width: panelWidth, height: panelHeight }: PanelSize
): { crossed: number; root: boolean; used: number } => {
  let crossed = 0;
  let root = false;
  const used = new Set<number>();
  // Half a box holds a name on two lines beside a crease, give or take.
  const half = (BOX_WIDTH / 2) * scale;
  for (const box of boxes) {
    const x0 = left + box.x * scale;
    const x1 = x0 + BOX_WIDTH * scale;
    const y0 = top + (box.y + TEXT_INSET) * scale;
    const y1 = y0 + (box.height - 2 * TEXT_INSET) * scale;
    used.add(
      panelAt((y0 + y1) / 2, panelHeight) * MOST_COLUMNS +
        panelAt((x0 + x1) / 2, panelWidth)
    );
    const across = panelAt(y0, panelHeight) !== panelAt(y1, panelHeight);
    const crease = panelAt(x1, panelWidth) * panelWidth;
    const down = crease > x0;
    if (across || (down && Math.max(crease - x0, x1 - crease) < half * 1.4)) {
      crossed += 1;
    }
    root ||= box.role === "root" && (across || down);
  }
  return { crossed, root, used: used.size };
};

/** This much on either side of a fan's middle stays clear of creases: its name stands there, at scale 1. */
const HEART = { high: 9, wide: 17 } as const;
/** A fan folded through the person in its middle is only taken where nothing else is. */
const HEART_COST = 4;

/**
 * A drawing without boxes standing at `left`, `top`: whether a crease runs
 * through the middle of a fan, and through how many of the stems' middles.
 * A timeline's rows are moved off the creases later (`fold-rows.ts`).
 */
const judgeHearts = (
  layout: PosterLayout,
  scale: number,
  left: number,
  top: number,
  { width: panelWidth, height: panelHeight }: PanelSize
): { crossed: number; root: boolean } => {
  const wide = HEART.wide * scale;
  const high = HEART.high * scale;
  const onCrease = ({ x, y }: { x: number; y: number }): boolean => {
    const across = left + x * scale;
    const down = top + y * scale;
    return (
      panelAt(across - wide, panelWidth) !==
        panelAt(across + wide, panelWidth) ||
      panelAt(down - high, panelHeight) !== panelAt(down + high, panelHeight)
    );
  };
  return {
    crossed: (layout.sun?.fans ?? []).filter(onCrease).length,
    root: layout.fan ? onCrease(layout.fan.centre) : false,
  };
};

/** A drawing on one sheet: as large as it fits, where fewest creases meet its names. */
const judge = ({ form, layout }: FoldForm, sheet: FoldSheet): Judged | null => {
  const { width, height, panels } = sheet;
  const frame = frameOf(layout, width, height);
  const room = width - 2 * frame.margin;
  const high = drawingHeight(layout);
  const fitted = Math.min(room / layout.width, frame.room / high);
  if (!(fitted > 0)) {
    return null;
  }
  const scale = Math.min(fitted, MAX_SCALE);
  const spareX = (room - layout.width * scale) / 2;
  const spareY = frame.room - high * scale;
  const panel = panelSize(panels, sheet);
  const boxed = layout.boxes.length > 0;
  const count = Math.max(
    1,
    boxed ? layout.boxes.length : (layout.sun?.fans.length ?? 0)
  );
  const nameCost = form === "staggered" ? STAGGERED_NAME_COST : NAME_COST;
  const rootCost = boxed ? ROOT_COST : HEART_COST;
  const all = panels.columns * panels.rows;
  const placeAt = (left: number, top: number) =>
    boxed
      ? judgePlace(layout.boxes, scale, left, top, panel)
      : {
          ...judgeHearts(layout, scale, left, top, panel),
          used: all,
        };
  let best = { burden: Number.POSITIVE_INFINITY, left: 0, top: 0, used: 1 };
  // Where the drawing fills the sheet, all places along that side are one.
  for (const i of spareX < NO_ROOM ? [0] : PLACES_ACROSS) {
    for (const j of spareY < NO_ROOM ? [0] : PLACES_DOWN) {
      const left = frame.margin + spareX + (spareX * i) / 3;
      const top = frame.margin + frame.head + (spareY * j) / 6;
      const { crossed, root, used } = placeAt(left, top);
      const burden =
        (crossed / count) * nameCost +
        (root ? rootCost : 0) +
        Math.hypot(
          (spareX * i) / 3 / width,
          (spareY * (j - MIDDLE_DOWN)) / 6 / height
        ) *
          PLACE_COST;
      if (burden < best.burden) {
        best = { burden, left, top, used };
      }
    }
  }
  const share = readableShare(layout.nameSizes, scale);
  const empty = 1 - best.used / all;
  return {
    cost:
      ((width * height) / SQUARE_MM) *
      (1 + best.burden + EMPTY_COST * empty + (isWhole(sheet) ? 0 : CUT_COST)),
    fit: {
      form,
      height,
      landscape: width > height,
      left: best.left,
      panels,
      paper: {
        home: false,
        id: sheet.id,
        size: [Math.min(width, height), Math.max(width, height)],
      },
      readability: readabilityOf(share, fitted > MAX_SCALE),
      scale,
      share,
      smallest: smallestPoints(layout.nameSizes, scale),
      top: best.top,
      width,
    },
  };
};

const standsOn = (sheet: FoldSheet, side: SheetSide): boolean =>
  side === "auto" || (side === "across") === sheet.width > sheet.height;

interface FoldChoice {
  /** The sheet that fits this tree. */
  best: FoldFit | undefined;
  /** The sheets on offer, the best among them, the smallest first. */
  fits: FoldFit[];
}

/** Whether nearly all names are at least `points` high. */
const reaches = (forms: readonly FoldForm[], fit: FoldFit, points: number) => {
  const sizes = forms.find(({ form }) => form === fit.form)?.layout.nameSizes;
  return readableShare(sizes ?? [], fit.scale, points) >= GOOD_SHARE;
};

/** The forms with anyone in them, each judged on every sheet. */
interface JudgedForms {
  drawn: readonly FoldForm[];
  sheets: readonly { on: readonly Judged[]; sheet: FoldSheet }[];
}

/** Judges `forms` on every sheet: the long part of choosing one, and the same for any text size. */
export const judgeForms = (forms: readonly FoldForm[]): JudgedForms => {
  const drawn = forms.filter(({ layout }) => layout.shown > 0);
  return {
    drawn,
    sheets: FOLD_SHEETS.map((sheet) => ({
      on: drawn.flatMap((each) => judge(each, sheet) ?? []),
      sheet,
    })),
  };
};

/**
 * The sheet a tree goes on: of all sheets and all forms offered, the one
 * that uses the least paper with the names as large as `text` asks for.
 * Where none is, at least readable; and where not even that, the sheet
 * they come out largest on.
 */
export const chooseFold = (
  { drawn, sheets }: JudgedForms,
  text: FoldText,
  side: SheetSide = "auto"
): FoldChoice => {
  const fan = drawn.some(({ layout }) => layout.fan);
  const judged = sheets.filter(
    ({ sheet }) => standsOn(sheet, side) && (fan || !sheet.forFans)
  );
  const cheapest = (points: number): FoldFit | undefined => {
    const perForm = drawn.flatMap(({ form }) => {
      const enough = judged
        .flatMap(({ on }) => on)
        .filter(({ fit }) => fit.form === form && reaches(drawn, fit, points))
        .toSorted((a, b) => a.cost - b.cost);
      return enough.slice(0, 1);
    });
    let [best] = perForm;
    for (const next of perForm.slice(1)) {
      if (best && next.cost < best.cost * FORM_GAIN) {
        best = next;
      }
    }
    return best?.fit;
  };
  const largest = judged
    .flatMap(({ on }) => on)
    .toSorted((a, b) => b.fit.scale - a.fit.scale || a.cost - b.cost)[0]?.fit;
  const best =
    cheapest(FOLD_POINTS[text]) ?? cheapest(READABLE_POINTS) ?? largest;
  const isOffered = (sheet: FoldSheet): boolean =>
    fan ? OFFERED_FOR_FANS.has(sheet.id) : isWhole(sheet);
  const fits = judged.flatMap(({ on, sheet }): FoldFit[] => {
    if (sheet.id === best?.paper.id) {
      return [best];
    }
    // The form that suits the sheet: larger names, or else less paper.
    const [suited] = on.toSorted(
      (a, b) => b.fit.scale - a.fit.scale || a.cost - b.cost
    );
    return suited && isOffered(sheet) ? [suited.fit] : [];
  });
  return { best, fits };
};

/** What the texts of a box need, measured as they are drawn. */
export interface TextMeasure {
  measure: Measure;
  words: Pick<ArtWords, "name" | "years">;
  nameStyle: Parameters<ArtWords["name"]>[1];
}

/** How many names of a folded plan still lie on a crease. */
export const namesOnCreases = (
  layout: PosterLayout,
  fit: FoldFit,
  { measure, nameStyle, words }: TextMeasure
): number => {
  const panel = panelSize(fit.panels, fit);
  const place = layout.fold ?? fit;
  let count = 0;
  for (const box of layout.boxes) {
    const middle = box.x + BOX_WIDTH / 2;
    const name = boxName(words.name(box.personId, nameStyle), measure);
    const half = name.width / 2;
    const crosses = (from: number, to: number, size: number) =>
      panelAt(from, size) !== panelAt(to, size);
    if (
      crosses(
        place.left + (middle - half) * fit.scale,
        place.left + (middle + half) * fit.scale,
        panel.width
      ) ||
      crosses(
        place.top + (box.y + TEXT_INSET) * fit.scale,
        place.top + (box.y + box.height - TEXT_INSET) * fit.scale,
        panel.height
      )
    ) {
      count += 1;
    }
  }
  return count;
};
