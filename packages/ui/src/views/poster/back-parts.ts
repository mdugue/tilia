import type { CoverPicture } from "./cover-picture";
import { fittedSize, wrappedTo } from "./metrics";
import type { Measure } from "./metrics";
import { panelSize } from "./paper";
import type { Panels } from "./paper";

/*
 * What a folded plan's back carries besides its cover, and which panels it
 * goes on: the register first and whole, then what was switched on besides
 * it, as far as there is room. The back never makes the sheet larger.
 * Everything in millimetres.
 */

export interface RegisterLine {
  personId: string;
  name: string;
  years: string;
  squares: string;
  /** The letter the names from here on begin with, where a new one starts. */
  letter: string | null;
}

/** Someone on the front, and lines about them. */
export interface PersonEntry {
  personId: string;
  name: string;
  years: string;
  squares: string;
  lines: readonly string[];
}

/** A part made of entries, the nearest relatives first. */
export interface EntryPart {
  heading: string;
  howTo: string;
  entries: PersonEntry[];
  /** Each line is a word with a rule to write on after it; else a fact, broken where it is too long. */
  written: boolean;
}

/** What a cover shows beside its words. */
export const COVER_MOTIFS = ["plan", "lines", "letter", "none"] as const;
export type CoverMotif = (typeof COVER_MOTIFS)[number];
/** What a cover is printed on: a deep or a full shade of the family's colour, or the sheet's own. */
export const COVER_GROUNDS = ["deep", "colour", "paper"] as const;
export type CoverGround = (typeof COVER_GROUNDS)[number];

interface CoverLook {
  /** What kind of plan it is ("Zeitstrahl"), said over its title. */
  kind: string;
  /** The plan itself, small: set for the motif "plan", else `null`. */
  picture: CoverPicture | null;
  motif: CoverMotif;
  ground: CoverGround;
  /** The first letter of the family's name; empty where no name is known. */
  letter: string;
  /** What the lines come from: the names on the plan. */
  seed: string;
}

export interface FoldBack {
  cover: boolean;
  coverLook: CoverLook;
  /** Who the plan is for, as written on its cover; empty for no one. */
  dedication: string;
  register: { heading: string; howTo: string; lines: RegisterLine[] } | null;
  /** "Weiße Flecken": whose parents are missing; each line is one to fill in. */
  gaps: EntryPart | null;
  /** Lives in a few facts, one on each line. */
  lives: EntryPart | null;
  /** Ruled panels to write on. */
  notes: { heading: string } | null;
}

/** `back` with nothing but its cover. */
export const coverOnly = (back: FoldBack): FoldBack => ({
  ...back,
  gaps: null,
  lives: null,
  notes: null,
  register: null,
});

/** Room inside a panel, off its creases. */
export const PAD = 9;
export const LINE_TEXT = 2.9;
const LINE_STEP = 4.3;
/** A register with room to spare grows by this much at most. */
const MOST_GROWTH = 1.25;
/** A crowded register shrinks no further than this share of its size. */
const LEAST_SHRINK = 0.6;
/** Beside other parts it gives up this much of its size for their panels. */
const SHARING_SHRINK = 0.8;
export const HEADING = 6;
export const HOW_TO = 2.9;
export const HOW_TO_STEP = HOW_TO * 1.35;
const HEAD_ROOM = 14;
/** Names stand in from the letter they begin with. */
export const LETTER_ROOM = 6;
/** Lines to write on are this far apart. */
export const WRITE_STEP = 7.5;
/** Room under an entry. */
const ENTRY_GAP = 3;
/** An entry of a life has at most this many lines under its name. */
const MOST_LIFE_LINES = 9;
/** Of a life too long for that the last facts stay, its children and its death. */
const LAST_FACTS = 2;
const LEFT_OUT = "…";
/** A name set smaller than this share of its line's size gives way to no more squares. */
const LEAST_NAME = 0.7;
/** More covers than this are not made in one file. */
export const MOST_COVERS = 20;

/** Who the plans are for, one a line of what was written. */
export const dedicationsIn = (written: string): string[] =>
  written
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
/** More ruled panels than this are not written full. */
const MOST_NOTES = 4;

export interface Cell {
  x: number;
  y: number;
}

/** The panels free for the parts, in reading order. */
export const freePanels = (
  { columns, rows }: Panels,
  cover: boolean
): { column: number; row: number }[] =>
  Array.from({ length: columns * rows }, (_, index) => ({
    column: index % columns,
    row: Math.floor(index / columns),
  })).filter(
    ({ column, row }) =>
      !cover ||
      row > 0 ||
      !(column === columns - 1 || (column === 0 && columns % 2 === 0))
  );

/** The heading takes this much with its explanation on `lines` lines. */
const headOf = (lines: number): number => HEAD_ROOM + (lines - 1) * HOW_TO_STEP;

/** A name in the register, or below it the squares that found no room beside it. */
interface RegisterRow extends RegisterLine {
  /** The last one of its person. */
  ends: boolean;
}

export interface PlacedRegister {
  cells: Cell[];
  /** Its explanation, in lines. */
  howTo: string[];
  text: number;
  rows: RegisterRow[];
  /** A place for each row; fewer than rows where some find none. */
  places: Cell[];
}

interface PlacedEntry extends Cell {
  personId: string;
  name: string;
  /** As many of its squares as leave the name readable; the register has them all. */
  squares: string;
  /** Its lines, broken to the panel's width. */
  lines: string[];
}

export interface PlacedEntries {
  /** Where the heading stands. */
  head: Cell;
  howTo: string[];
  entries: PlacedEntry[];
}

export interface PlacedBack {
  /** Between a panel's inner edges. */
  wide: number;
  high: number;
  register: PlacedRegister | null;
  gaps: PlacedEntries | null;
  lives: PlacedEntries | null;
  notes: Cell[];
}

interface Room {
  wide: number;
  high: number;
  measure: Measure;
}

/** Whether `name` stays readable in a line of `wide` mm beside `squares`. */
const fitsBeside = (
  name: string,
  squares: string,
  { wide, measure }: Pick<Room, "wide" | "measure">
): boolean => {
  const room = wide - (measure(squares, true) + 1) * LINE_TEXT;
  return fittedSize(name, LINE_TEXT, room, measure) >= LEAST_NAME * LINE_TEXT;
};

/** The register's lines; someone in so many squares that the name would shrink away has them on lines of their own. */
const rowsOf = (
  lines: readonly RegisterLine[],
  { wide, measure }: Room
): RegisterRow[] => {
  const room = wide - LETTER_ROOM;
  return lines.flatMap((line): RegisterRow[] => {
    const { name, squares, years } = line;
    if (fitsBeside(`${name}  ${years}`, squares, { measure, wide: room })) {
      return [{ ...line, ends: true }];
    }
    const under = wrappedTo(squares, room / LINE_TEXT, (text) =>
      measure(text, true)
    );
    return [
      { ...line, ends: false, squares: "" },
      ...under.map((text, index) => ({
        ends: index === under.length - 1,
        letter: null,
        name: "",
        personId: line.personId,
        squares: text,
        years: "",
      })),
    ];
  });
};

const placeRegister = (
  { howTo: explained, lines }: NonNullable<FoldBack["register"]>,
  cells: readonly Cell[],
  others: number,
  room: Room
): PlacedRegister => {
  const { wide, high, measure } = room;
  const rows = rowsOf(lines, room);
  const { length } = rows;
  const howTo = wrappedTo(explained, wide / HOW_TO, measure);
  const head = headOf(howTo.length);
  const heldOn = (panels: number, step: number): number =>
    panels === 0
      ? 0
      : Math.max(0, Math.floor((high - head) / step)) +
        (panels - 1) * Math.floor(high / step);
  const panelsFor = (shrink: number): number => {
    let panels = Math.min(1, cells.length);
    while (
      panels < cells.length &&
      heldOn(panels, LINE_STEP * shrink) < length
    ) {
      panels += 1;
    }
    return panels;
  };
  const wanted = panelsFor(1);
  // Other parts get a panel each where slightly smaller names free one.
  const count =
    others === 0
      ? wanted
      : Math.min(
          wanted,
          Math.max(panelsFor(SHARING_SHRINK), cells.length - others)
        );
  let shrink = MOST_GROWTH;
  while (shrink > LEAST_SHRINK && heldOn(count, LINE_STEP * shrink) < length) {
    shrink = Math.max(LEAST_SHRINK, shrink * 0.95);
  }
  const step = LINE_STEP * shrink;
  const used = cells.slice(0, count);
  return {
    cells: used,
    howTo,
    places: used.flatMap((cell, index) => {
      const from = index === 0 ? head : 0;
      return Array.from(
        { length: Math.max(0, Math.floor((high - from) / step)) },
        (_, line) => ({ x: cell.x, y: cell.y + from + (line + 0.8) * step })
      );
    }),
    rows,
    text: LINE_TEXT * shrink,
  };
};

/** The height of one line under a name. */
export const stepOf = ({ written }: EntryPart): number =>
  written ? WRITE_STEP : LINE_STEP;

/** A life's facts in lines of the panel's width; one too long gives up facts from its middle. */
const factLines = (
  facts: readonly string[],
  { wide, measure }: Room
): string[] => {
  const kept = facts.map((fact) => wrappedTo(fact, wide / LINE_TEXT, measure));
  let shortened = false;
  while (
    kept.flat().length + (shortened ? 1 : 0) > MOST_LIFE_LINES &&
    kept.length > LAST_FACTS + 1
  ) {
    kept.splice(-LAST_FACTS - 1, 1);
    shortened = true;
  }
  if (shortened) {
    kept.splice(-LAST_FACTS, 0, [LEFT_OUT]);
  }
  // Still too long by a single endless fact: the longest ends early.
  while (kept.flat().length > MOST_LIFE_LINES) {
    const [longest = []] = kept.toSorted((a, b) => b.length - a.length);
    longest.splice(-2, 2, `${longest.at(-2)}${LEFT_OUT}`);
  }
  return kept.flat();
};

/** `squares` beside `name`, without the last ones where it would shrink away. */
const squaresBeside = (name: string, squares: string, room: Room): string => {
  let kept = squares.split(", ");
  let shown = squares;
  while (kept.length > 1 && !fitsBeside(name, shown, room)) {
    kept = kept.slice(0, -1);
    shown = `${kept.join(", ")} ${LEFT_OUT}`;
  }
  return shown;
};

/** The entries of a part on `cells`, as many as they hold, in their order. */
const placeEntries = (
  part: EntryPart,
  cells: readonly Cell[],
  room: Room
): PlacedEntries | null => {
  const { wide, high, measure } = room;
  const [head] = cells;
  if (!head || part.entries.length === 0) {
    return null;
  }
  const step = stepOf(part);
  const howTo = part.howTo ? wrappedTo(part.howTo, wide / HOW_TO, measure) : [];
  const entries: PlacedEntry[] = [];
  let cell = 0;
  let down = headOf(howTo.length);
  for (const entry of part.entries) {
    const lines = part.written
      ? [...entry.lines]
      : factLines(entry.lines, room);
    const takes = LINE_STEP + lines.length * step;
    if (down + takes > high) {
      cell += 1;
      down = 0;
    }
    const at = cells[cell];
    if (!at || takes > high) {
      break;
    }
    const name =
      part.written && entry.years
        ? `${entry.name}  ${entry.years}`
        : entry.name;
    entries.push({
      lines,
      name,
      personId: entry.personId,
      squares: squaresBeside(name, entry.squares, room),
      x: at.x,
      y: at.y + down,
    });
    down += takes + ENTRY_GAP;
  }
  return { entries, head, howTo };
};

/** How many panels a part would fill with room for all its entries. */
const panelsWanted = (part: EntryPart, free: number, room: Room): number => {
  for (let count = 1; count <= free; count += 1) {
    const cells = Array.from({ length: count }, () => ({ x: 0, y: 0 }));
    const placed = placeEntries(part, cells, room);
    if (!placed || placed.entries.length === part.entries.length) {
      return placed ? count : 0;
    }
  }
  return free;
};

/**
 * Shares `free` panels among parts that want so many each: one for each in
 * turn, so none is left out while another has several.
 */
export const sharedOut = (
  free: number,
  wanted: readonly number[]
): number[] => {
  const given = wanted.map(() => 0);
  let left = free;
  let open = true;
  while (left > 0 && open) {
    open = false;
    for (const [index, wants] of wanted.entries()) {
      if (left > 0 && (given[index] ?? 0) < wants) {
        given[index] = (given[index] ?? 0) + 1;
        left -= 1;
        open = true;
      }
    }
  }
  return given;
};

/** Everything on the back of `sheet`, in its place. */
export const placeBack = (
  back: FoldBack,
  panels: Panels,
  sheet: { width: number; height: number },
  measure: Measure
): PlacedBack => {
  const panel = panelSize(panels, sheet);
  const room = {
    high: panel.height - 2 * PAD,
    measure,
    wide: panel.width - 2 * PAD,
  };
  const cells = freePanels(panels, back.cover).map(({ column, row }) => ({
    x: column * panel.width + PAD,
    y: row * panel.height + PAD,
  }));
  const { gaps, lives } = back;
  const others = [gaps, lives, back.notes].filter(Boolean).length;
  const register = back.register
    ? placeRegister(back.register, cells, others, room)
    : null;
  const free = cells.slice(register?.cells.length ?? 0);
  const [forGaps = 0, forLives = 0, forNotes = 0] = sharedOut(free.length, [
    gaps ? panelsWanted(gaps, free.length, room) : 0,
    lives ? panelsWanted(lives, free.length, room) : 0,
    back.notes ? MOST_NOTES : 0,
  ]);
  const afterGaps = forGaps + forLives;
  return {
    gaps: gaps && placeEntries(gaps, free.slice(0, forGaps), room),
    high: room.high,
    lives: lives && placeEntries(lives, free.slice(forGaps, afterGaps), room),
    notes: free.slice(afterGaps, afterGaps + forNotes),
    register,
    wide: room.wide,
  };
};

/** How many of a part's entries stand on the back, and how many there are. */
export interface HeldCount {
  held: number;
  of: number;
}

/** What found room, for the panel to say. */
export interface BackCounts {
  /** Names the register has no room for, however small it is set. */
  leftOut: number;
  gaps: HeldCount | null;
  lives: HeldCount | null;
  /** Ruled panels; `null` where none are asked for. */
  notes: number | null;
}

const heldOf = (
  part: EntryPart | null,
  placed: PlacedEntries | null
): HeldCount | null =>
  part && { held: placed?.entries.length ?? 0, of: part.entries.length };

export const countsOf = (back: FoldBack, placed: PlacedBack): BackCounts => ({
  gaps: heldOf(back.gaps, placed.gaps),
  leftOut: placed.register
    ? placed.register.rows
        .slice(placed.register.places.length)
        .filter(({ ends }) => ends).length
    : 0,
  lives: heldOf(back.lives, placed.lives),
  notes: back.notes && placed.notes.length,
});
