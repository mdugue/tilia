import type { NameStyle } from "@urahn/core";
import { memo } from "react";

import type { ArtWords } from "./art-words";
import { hueOf, LEAST_LINE, mix } from "./colours";
import type { Hues, LegendEntry } from "./colours";
import type { TitleAlign } from "./fan";
import { FanPosterArt } from "./fan-art";
import { LEGEND_FONT } from "./layout";
import type { BoxStyle, LegendItem, PosterLayout } from "./layout";
import type { Measure } from "./metrics";
import {
  columnName,
  FOOT_DOT,
  FOOT_GAP,
  FOOT_ROW,
  POSTER_MARGIN,
} from "./paper";
import type { SheetFrame } from "./paper";
import { groupMark, TITLE_MARK } from "./pick";
import { drawingOrigin, entryWidth, footLegend, posterGrid } from "./register";
import { SunArt } from "./sun-art";
import { TimelineArt } from "./timeline-art";
import { TreeArt } from "./tree-art";
import { UmfeldArt } from "./umfeld-art";

/*
 * The colours of a poster are those of the paper it is printed on, not of
 * the app: they stay the same in light and dark mode, so they are fixed
 * here instead of coming from the theme tokens.
 */
export const POSTER_THEMES = {
  night: {
    background: "#151a2c",
    box: "#1e2541",
    ink: "#f3ecda",
    line: "#c9a960",
    muted: "#b8ae97",
    stroke: "#3b4670",
  },
  parchment: {
    background: "#f5eddc",
    box: "#fffaf0",
    ink: "#3b2f22",
    line: "#a58e68",
    muted: "#7a6a55",
    stroke: "#cdb994",
  },
  sage: {
    background: "#edf1e8",
    box: "#fbfdf8",
    ink: "#23322a",
    line: "#8aa190",
    muted: "#5e6f63",
    stroke: "#c3d0c2",
  },
  white: {
    background: "#ffffff",
    box: "#ffffff",
    ink: "#1d1d1f",
    line: "#b4b4ba",
    muted: "#6e6e73",
    stroke: "#d4d4d9",
  },
} as const;

export type PosterTheme = keyof typeof POSTER_THEMES;
/** The backgrounds in the order they are offered, light ones first. */
export const THEME_NAMES = [
  "parchment",
  "white",
  "sage",
  "night",
] as const satisfies readonly PosterTheme[];

/** The face of the title and a card's greeting, as chosen. */
export const POSTER_FONTS = {
  classic: '"Source Serif 4 Variable", "Source Serif 4", Georgia, serif',
  modern:
    '"Inter Variable", Inter, "Helvetica Neue", Helvetica, Arial, sans-serif',
  grotesque:
    '"Bricolage Grotesque Variable", "Bricolage Grotesque", "Inter Variable", sans-serif',
  soft: '"Fraunces Variable", Fraunces, Georgia, serif',
  elegant: '"Playfair Display Variable", "Playfair Display", Didot, serif',
} as const;

export type PosterFont = keyof typeof POSTER_FONTS;

/** Names, years and legend: a face made for print and small sizes. */
// No app font after Source Sans: an export embeds every family named here.
const TEXT_FONT = '"Source Sans 3 Variable", "Source Sans 3", sans-serif';

/** Figures that sit in the line like small letters, each as wide as it is. */
const BOOK_FIGURES = {
  fontVariantNumeric: "oldstyle-nums proportional-nums",
} as const;

/**
 * The face of the names beside a chosen title face: the drawing's small
 * text is set in a face that reads well at a few points, so a display
 * face stays where it is large; with "modern" both are Inter.
 */
export const nameFontOf = (font: PosterFont): string =>
  font === "modern" ? POSTER_FONTS.modern : TEXT_FONT;
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the keys of a const object are its key type
export const FONT_NAMES = Object.keys(POSTER_FONTS) as PosterFont[];

export interface PosterStyle {
  theme: PosterTheme;
  font: PosterFont;
  title: string;
  subtitle: string;
  /** The colour of each group. */
  hues: Hues;
  /** The palette's one colour, in shades (fields paler outwards); else null. */
  tone: string | null;
  /** Squares named like a map, for the name register. */
  grid: boolean;
  /** "urahn.app" small in the lower corner, so a reader sees what made it. */
  credit: boolean;
  /** Stems: lines from a parent to the fan of their children. */
  bridges: boolean;
  /** Stems: dotted lines for godparents, witnesses and ties between fans. */
  ties: boolean;
  /** Stems: the persons that stand out, all others pale; none marks no one. */
  marked: ReadonlySet<string> | null;
  /** How wide a text is in the names' face (`nameFontOf`), in font heights. */
  measure: Measure;
  /** How wide a text is in the title's face, `font`. */
  titleMeasure: Measure;
  /** A hairline around the sheet, a little inside its edge. */
  frame: boolean;
  /** Names in full, or the name a person went by with the surname. */
  nameStyle: NameStyle;
  /** Tree: how its boxes are drawn. */
  boxStyle: BoxStyle;
  /** Tree: every other generation on a faint band. */
  bands: boolean;
  /** The words the drawing looks up. */
  words: ArtWords;
}

type Colours = (typeof POSTER_THEMES)[PosterTheme] & {
  hues: Hues;
  tone: string | null;
};

/** The colours of a sheet: its background's, with the groups' hues. */
export const paperColours = (
  theme: PosterTheme,
  hues: Hues,
  tone: string | null
): Colours => ({
  ...POSTER_THEMES[theme],
  hues,
  tone,
});

/** How far the words ahead of a legend step back behind its entries. */
const LEAD_PALE = 0.35;

const Legend = ({
  items,
  colours,
  font = LEGEND_FONT,
}: {
  items: readonly LegendItem[];
  colours: Colours;
  /** Height of its letters, in the units it is drawn in. */
  font?: number;
}) => (
  <g>
    {items.map((item) =>
      item.lead ? (
        <text
          dominantBaseline="central"
          fill={mix(colours.ink, colours.background, LEAD_PALE)}
          fontSize={font}
          key={item.label}
          x={item.x + font * 0.9}
          y={item.y}
        >
          {item.label}
        </text>
      ) : (
        <g {...groupMark(item.group)} key={item.label}>
          <circle
            cx={item.x}
            cy={item.y}
            fill={mix(hueOf(item.group, colours.hues), colours.box, 0.3)}
            r={font * 0.42}
          />
          <text
            dominantBaseline="central"
            fill={colours.ink}
            fontSize={font}
            x={item.x + font * 0.9}
            y={item.y}
          >
            {item.label}
          </text>
        </g>
      )
    )}
  </g>
);

/**
 * The legend's entries in rows at the foot of a sheet, each row centred:
 * set in the sheet's own measure, so it reads as well under a drawing
 * shrunk far as under a small one.
 */
const footItems = (
  entries: readonly LegendEntry[],
  frame: SheetFrame,
  width: number,
  height: number
): LegendItem[] => {
  const room = width - 2 * frame.margin;
  const widthOf = (entry: LegendEntry) =>
    (entryWidth(entry) + FOOT_DOT) * frame.text;
  const gap = FOOT_GAP * frame.text;
  const rows: LegendEntry[][] = [[]];
  let used = 0;
  for (const entry of entries) {
    const need = widthOf(entry);
    const row = rows.at(-1);
    if (row && row.length > 0 && used + need > room) {
      rows.push([entry]);
      used = need + gap;
    } else {
      row?.push(entry);
      used += need + gap;
    }
  }
  const items: LegendItem[] = [];
  const first =
    height - frame.margin - (rows.length - 0.5) * FOOT_ROW * frame.text;
  for (const [index, row] of rows.entries()) {
    let total = gap * (row.length - 1);
    for (const entry of row) {
      total += widthOf(entry);
    }
    let x = (width - total) / 2 + frame.text * 0.42;
    for (const entry of row) {
      items.push({ ...entry, x, y: first + index * FOOT_ROW * frame.text });
      x += widthOf(entry) + gap;
    }
  }
  return items;
};

/** Size of the squares' names in the margin, in mm. */
const GRID_FONT = 4;

/**
 * The squares of the name register: faint lines over the sheet, their
 * names in the margin on every side, so a name is found from any edge.
 */
const GridArt = ({
  width,
  height,
  colours,
}: {
  width: number;
  height: number;
  colours: Colours;
}) => {
  const grid = posterGrid(width, height);
  const right = grid.left + grid.columns * grid.cellWidth;
  const bottom = grid.top + grid.rows * grid.cellHeight;
  const middle = POSTER_MARGIN / 2;
  const columns = Array.from({ length: grid.columns }, (_, column) => column);
  const rows = Array.from({ length: grid.rows }, (_, row) => row);
  return (
    <g
      fill={colours.muted}
      fontSize={GRID_FONT}
      pointerEvents="none"
      textAnchor="middle"
    >
      <g stroke={colours.stroke} strokeOpacity={0.7} strokeWidth={0.25}>
        {[...columns, grid.columns].map((column) => (
          <line
            key={`x${column}`}
            x1={grid.left + column * grid.cellWidth}
            x2={grid.left + column * grid.cellWidth}
            y1={grid.top}
            y2={bottom}
          />
        ))}
        {[...rows, grid.rows].map((row) => (
          <line
            key={`y${row}`}
            x1={grid.left}
            x2={right}
            y1={grid.top + row * grid.cellHeight}
            y2={grid.top + row * grid.cellHeight}
          />
        ))}
      </g>
      {columns.map((column) => {
        const x = grid.left + (column + 0.5) * grid.cellWidth;
        const name = columnName(column);
        return (
          <g dominantBaseline="central" key={`c${column}`}>
            <text x={x} y={middle}>
              {name}
            </text>
            <text x={x} y={height - middle}>
              {name}
            </text>
          </g>
        );
      })}
      {rows.map((row) => {
        const y = grid.top + (row + 0.5) * grid.cellHeight;
        return (
          <g dominantBaseline="central" key={`r${row}`}>
            <text x={middle} y={y}>
              {row + 1}
            </text>
            <text x={width - middle} y={y}>
              {row + 1}
            </text>
          </g>
        );
      })}
    </g>
  );
};

/** The white between round fields and the rounding of their corners, on the paper, in mm. */
const FIELD_GAP = 0.6;
const FIELD_CORNER = 0.7;
/** On a drawing shrunk far, the gap stops growing at this, in the drawing's mm, so narrow fields keep their colour. */
const MOST_GAP = 1;

/**
 * What the layout draws, without the title: a large family has thousands
 * of parts, so this is drawn again only when the layout or its colours
 * change, not when the title is typed.
 */
const DrawingParts = ({
  layout,
  theme,
  hues,
  tone,
  bridges,
  ties,
  marked,
  measure,
  nameStyle,
  boxStyle,
  bands,
  font,
  scale,
  marks,
  words,
  legend = true,
}: {
  /** The legend where the layout placed it; a poster sets one at the sheet's foot itself. */
  legend?: boolean;
  words: ArtWords;
  /** The names' face follows the title's (`nameFontOf`). */
  font: PosterFont;
  /** How far the drawing is shrunk on the paper: gaps and corners are measured there. */
  scale: number;
  /** Numbers of the generations beside a fan: on posters, not on cards. */
  marks: boolean;
  layout: PosterLayout;
  theme: PosterTheme;
  hues: Hues;
  tone: string | null;
  bridges: boolean;
  ties: boolean;
  marked: ReadonlySet<string> | null;
  measure: Measure;
  nameStyle: NameStyle;
  boxStyle: BoxStyle;
  bands: boolean;
}) => {
  const colours = {
    ...paperColours(theme, hues, tone),
    corner: FIELD_CORNER / scale,
    gap: Math.min(FIELD_GAP / scale, MOST_GAP),
    thin: LEAST_LINE / scale,
  };
  return (
    // Years in old-style figures, as in a printed book; a face without
    // them keeps its own.
    <g fontFamily={nameFontOf(font)} style={BOOK_FIGURES}>
      {layout.fan ? (
        <g
          transform={
            layout.umfeld
              ? `translate(${layout.umfeld.shift.x} ${layout.umfeld.shift.y})`
              : undefined
          }
        >
          <FanPosterArt
            accent={colours.line}
            colours={colours}
            fan={layout.fan}
            marks={marks}
            scale={scale}
          />
          {layout.umfeld ? (
            <UmfeldArt
              colours={colours}
              line={colours.line}
              middle={layout.fan.centre.personId}
              ring={layout.umfeld}
              words={words}
            />
          ) : null}
        </g>
      ) : null}
      {layout.sun ? (
        <SunArt
          bridges={bridges}
          colours={colours}
          marked={marked}
          sun={layout.sun}
          ties={ties}
          undated={words.undated}
        />
      ) : null}
      {layout.timeline ? (
        <TimelineArt
          colours={colours}
          eraName={words.era}
          measure={measure}
          timeline={layout.timeline}
        />
      ) : null}
      {layout.boxes.length > 0 ? (
        <TreeArt
          bands={bands}
          boxStyle={boxStyle}
          colours={colours}
          layout={layout}
          measure={measure}
          nameStyle={nameStyle}
          words={words}
        />
      ) : null}
      {legend ? <Legend colours={colours} items={layout.legend} /> : null}
    </g>
  );
};
export const Drawing = memo(DrawingParts);

/** The app's own letter alternates stay off a poster. */
const PLAIN_LETTERS = { fontFeatureSettings: "normal" } as const;

const TITLE_SIZE = 11;
/** Share of the width a title may take. */
const TITLE_ROOM = 0.8;
/** Share of the width a title set flush to one side may take. */
const FLUSH_ROOM = 0.62;
/** Below this a title breaks into two lines rather than shrink further. */
const TITLE_SMALLEST_LINE = 7;
export const TITLE_LINE_HEIGHT = 1.15;

/** Splits a title at the space nearest its middle. */
const halves = (title: string): string[] => {
  const middle = title.length / 2;
  let best = -1;
  for (
    let at = title.indexOf(" ");
    at !== -1;
    at = title.indexOf(" ", at + 1)
  ) {
    if (best === -1 || Math.abs(at - middle) < Math.abs(best - middle)) {
      best = at;
    }
  }
  return best === -1 ? [title] : [title.slice(0, best), title.slice(best + 1)];
};

/**
 * The title as large as it fits the drawing's width: smaller for a long
 * title on a narrow poster, in two lines before it gets too small.
 */
export const titleLines = (
  title: string,
  width: number,
  measure: Measure,
  largest = TITLE_SIZE,
  /** Set flush to one side: narrower, and in two lines where that makes it larger. */
  flush = false
): { lines: string[]; fontSize: number } => {
  // Room on both sides, so a long title does not run to the edge.
  const room = width * (flush ? FLUSH_ROOM : TITLE_ROOM);
  const sizeFor = (lines: string[]) =>
    Math.min(
      largest,
      room / Math.max(1, ...lines.map((line) => measure(line)))
    );
  const one = [title];
  if (flush) {
    const two = halves(title);
    return sizeFor(two) > sizeFor(one)
      ? { fontSize: sizeFor(two), lines: two }
      : { fontSize: sizeFor(one), lines: one };
  }
  if (sizeFor(one) >= TITLE_SMALLEST_LINE) {
    return { fontSize: sizeFor(one), lines: one };
  }
  const two = halves(title);
  return { fontSize: Math.max(sizeFor(two), sizeFor(one)), lines: two };
};

/** Where the title or greeting stands: flush on the free side of a turned fan, else centred. */
export const titleAlignOf = (layout: PosterLayout): TitleAlign =>
  layout.fan?.align ?? "middle";

/** Where text set by `align` starts, ends or centres between `left` and `right`. */
export const alignedX = (
  align: TitleAlign,
  left: number,
  right: number
): number => {
  if (align === "start") {
    return left;
  }
  return align === "end" ? right : (left + right) / 2;
};

/** A hairline this far inside the edge of the sheet, in mm. */
const FRAME_INSET = 5;
const FRAME_WIDTH = 0.2;

/** A hairline around the sheet, like a mount around a picture. */
export const FrameArt = ({
  width,
  height,
  colour,
}: {
  width: number;
  height: number;
  colour: string;
}) => (
  <rect
    fill="none"
    height={height - 2 * FRAME_INSET}
    pointerEvents="none"
    stroke={colour}
    strokeWidth={FRAME_WIDTH}
    width={width - 2 * FRAME_INSET}
    x={FRAME_INSET}
    y={FRAME_INSET}
  />
);

/** The subtitle's height beside the title's. */
const SUBTITLE_SHARE = 0.3;
/** Its small capitals stand a little apart, in letter heights. */
const SUBTITLE_SPACING = 0.12;
/** From the title's last line down to the subtitle's, in subtitle heights. */
const SUBTITLE_DROP = 2.1;
const SMALL_CAPS = { fontVariantCaps: "all-small-caps" } as const;

/**
 * Title and subtitle at the head of the sheet, sized by the sheet: centred,
 * or flush on the free side of a turned fan. The subtitle is set in small
 * capitals in the names' face, as a book sets the line under its title.
 */
const TitleArt = ({
  title,
  subtitle,
  left,
  right,
  frame,
  colours,
  measure,
  align,
  nameFont,
}: {
  title: string;
  subtitle: string;
  /** Between these the title stands, in mm on the sheet. */
  left: number;
  right: number;
  frame: SheetFrame;
  colours: Colours;
  measure: Measure;
  align: TitleAlign;
  nameFont: string;
}) => {
  const flush = align !== "middle";
  const fitted = titleLines(title, right - left, measure, frame.title, flush);
  const { lines } = fitted;
  const small = frame.title * SUBTITLE_SHARE;
  // Two lines and the subtitle under them still fit the head.
  const fontSize = Math.min(
    fitted.fontSize,
    (frame.head * 0.82 - (subtitle ? small * SUBTITLE_DROP : 0)) /
      (1 + (lines.length - 1) * TITLE_LINE_HEIGHT)
  );
  const step = fontSize * TITLE_LINE_HEIGHT;
  const top = frame.margin;
  const last = top + fontSize * 0.86 + (lines.length - 1) * step;
  const x = alignedX(align, left, right);
  return (
    <>
      <text
        fill={colours.ink}
        fontSize={fontSize}
        letterSpacing={fontSize * 0.012}
        textAnchor={align}
      >
        {lines.map((line, index) => (
          <tspan
            // A title may say the same twice; the place makes the key.
            // oxlint-disable-next-line react/no-array-index-key
            key={index}
            x={x}
            y={top + fontSize * 0.86 + index * step}
          >
            {line}
          </tspan>
        ))}
      </text>
      {subtitle ? (
        <text
          fill={colours.muted}
          fontFamily={nameFont}
          fontSize={small * 1.18}
          letterSpacing={small * SUBTITLE_SPACING}
          style={SMALL_CAPS}
          textAnchor={align}
          x={x}
          y={last + small * SUBTITLE_DROP}
        >
          {subtitle}
        </text>
      ) : null}
    </>
  );
};

export const CREDIT = "urahn.app";
export const CREDIT_FONT = 2.4;

/**
 * Where the poster was made: small in the lower end corner of the sheet,
 * in the margin, where the squares of the register leave room.
 */
const CreditArt = ({
  width,
  height,
  colours,
}: {
  width: number;
  height: number;
  colours: Colours;
}) => (
  <text
    dominantBaseline="central"
    fill={colours.muted}
    fontSize={CREDIT_FONT}
    pointerEvents="none"
    textAnchor="middle"
    x={width - POSTER_MARGIN / 2}
    y={height - POSTER_MARGIN / 2}
  >
    {CREDIT}
  </text>
);

/**
 * The whole poster on a sheet of `width` × `height` mm: background, title
 * band and the tree, scaled by `scale` and centred. Drawn in millimetres,
 * so the same drawing serves the preview, the single sheet and every tile.
 */
export const PosterArt = ({
  layout,
  style,
  width,
  height,
  scale,
  bleed = 0,
}: {
  layout: PosterLayout;
  style: PosterStyle;
  width: number;
  height: number;
  scale: number;
  /** How far the paper's colour runs on past the sheet, for a print shop. */
  bleed?: number;
}) => {
  const colours = paperColours(style.theme, style.hues, style.tone);
  const { left, top, frame } = drawingOrigin(layout, width, height, scale);
  const align = titleAlignOf(layout);
  const drawnWidth = layout.width * scale;
  // A title set flush follows the drawing's side; a centred one the sheet.
  const flush = align !== "middle";
  const atFoot = footLegend(layout);
  return (
    // The app sets alternates of its own face on the page; a poster's faces
    // keep their plain letters, as an exported file shows them.
    <g fontFamily={POSTER_FONTS[style.font]} style={PLAIN_LETTERS}>
      <rect
        fill={colours.background}
        height={height + 2 * bleed}
        width={width + 2 * bleed}
        x={-bleed}
        y={-bleed}
      />
      <rect
        {...TITLE_MARK}
        fill="none"
        height={frame.head}
        pointerEvents="all"
        width={width - 2 * frame.margin}
        x={frame.margin}
        y={frame.margin}
      />
      <TitleArt
        align={align}
        colours={colours}
        frame={frame}
        left={flush ? left : frame.margin}
        measure={style.titleMeasure}
        nameFont={nameFontOf(style.font)}
        right={flush ? left + drawnWidth : width - frame.margin}
        subtitle={style.subtitle}
        title={style.title}
      />
      <g transform={`translate(${left} ${top}) scale(${scale})`}>
        <Drawing
          font={style.font}
          legend={atFoot.length === 0}
          marks
          scale={scale}
          bridges={style.bridges}
          ties={style.ties}
          hues={style.hues}
          tone={style.tone}
          layout={layout}
          marked={style.marked}
          measure={style.measure}
          nameStyle={style.nameStyle}
          boxStyle={style.boxStyle}
          bands={style.bands}
          theme={style.theme}
          words={style.words}
        />
      </g>
      {atFoot.length > 0 ? (
        <g fontFamily={nameFontOf(style.font)}>
          <Legend
            colours={colours}
            font={frame.text}
            items={footItems(atFoot, frame, width, height)}
          />
        </g>
      ) : null}
      {style.grid ? (
        <GridArt colours={colours} height={height} width={width} />
      ) : null}
      {style.frame ? (
        <FrameArt colour={colours.muted} height={height} width={width} />
      ) : null}
      {style.credit ? (
        <CreditArt colours={colours} height={height} width={width} />
      ) : null}
    </g>
  );
};
