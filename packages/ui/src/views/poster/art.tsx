import type { NameStyle, Sex } from "@urahn/core";
import { memo } from "react";

import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { hueOf, mix } from "./colours";
import type { Hues } from "./colours";
import type { TitleAlign } from "./fan";
import { FanPosterArt } from "./fan-art";
import {
  BOX_PAD as PAD,
  BOX_WIDTH,
  boxName,
  LEGEND_FONT,
  NAME_INSET,
  NAME_ROOM,
} from "./layout";
import type { LegendItem, PosterBox, PosterLayout } from "./layout";
import type { Measure } from "./metrics";
import { columnName, NAME_SIZE, POSTER_MARGIN, TITLE_BAND } from "./paper";
import { groupMark, personMark, TITLE_MARK } from "./pick";
import { drawingOrigin, posterGrid } from "./register";
import { SunArt } from "./sun-art";
import { TimelineArt } from "./timeline-art";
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
    female: "#e59bb0",
    ink: "#f3ecda",
    line: "#c9a960",
    male: "#9bb8e5",
    muted: "#b8ae97",
    stroke: "#3b4670",
  },
  parchment: {
    background: "#f5eddc",
    box: "#fffaf0",
    female: "#b35d77",
    ink: "#3b2f22",
    line: "#a58e68",
    male: "#56779f",
    muted: "#7a6a55",
    stroke: "#cdb994",
  },
  sage: {
    background: "#edf1e8",
    box: "#fbfdf8",
    female: "#a95c72",
    ink: "#23322a",
    line: "#8aa190",
    male: "#4f7591",
    muted: "#5e6f63",
    stroke: "#c3d0c2",
  },
  white: {
    background: "#ffffff",
    box: "#ffffff",
    female: "#c0587a",
    ink: "#1d1d1f",
    line: "#b4b4ba",
    male: "#3f6fb0",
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
}

const NAME_LINE = 1.2;
const PARTNER_SIZE = 2.7;
const NOTE_SIZE = 2.5;

/** The size a line of `size` takes to fit `room`, in mm. */
const fitted = (
  text: string,
  size: number,
  room: number,
  measure: Measure
): number => Math.min(size, room / Math.max(measure(text), 1));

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

const sexColour = (sex: Sex | undefined, colours: Colours): string => {
  if (sex === "M") {
    return colours.male;
  }
  return sex === "F" ? colours.female : colours.muted;
};

const Box = ({
  box,
  colours,
  measure,
  nameStyle,
}: {
  box: PosterBox;
  colours: Colours;
  measure: Measure;
  nameStyle: NameStyle;
}) => {
  const labels = useLabels();
  const snapshot = useSnapshot();
  const { lines, fontSize } = boxName(
    labels.person(box.personId, nameStyle),
    measure
  );
  const sex = snapshot.persons.get(box.personId)?.sex;
  // Children with several partners: each partner gets a number, and each
  // child the number of the one it is from.
  const numbered = box.partners.length > 1;
  const nameTop = box.y + PAD + NAME_SIZE;
  const datesY = nameTop + (lines.length - 1) * (fontSize * NAME_LINE) + 4.6;
  return (
    <g {...personMark(box.personId)}>
      <rect
        fill={colours.box}
        height={box.height}
        rx={2.4}
        stroke={colours.stroke}
        strokeWidth={0.35}
        width={BOX_WIDTH}
        x={box.x}
        y={box.y}
      />
      <circle
        cx={box.x + PAD + 0.9}
        cy={nameTop - 1.2}
        fill={sexColour(sex, colours)}
        r={0.9}
      />
      <text
        fill={colours.ink}
        fontSize={fontSize}
        fontWeight={600}
        x={box.x + NAME_INSET}
        y={nameTop}
      >
        {lines.map((line, index) => (
          <tspan
            dy={index === 0 ? 0 : fontSize * NAME_LINE}
            key={line}
            x={box.x + NAME_INSET}
          >
            {line}
          </tspan>
        ))}
      </text>
      <text fill={colours.muted} fontSize={2.8} x={box.x + PAD + 3} y={datesY}>
        {box.years ?? labels.lifespan(box.personId)}
      </text>
      {box.from === null ? null : (
        <text
          fill={colours.line}
          fontSize={2.6}
          textAnchor="end"
          x={box.x + BOX_WIDTH - PAD}
          y={box.y + box.height - PAD}
        >
          {`∞${box.from}`}
        </text>
      )}
      {box.partners.map((partnerId, index) => (
        <text
          fill={colours.ink}
          fontSize={fitted(
            `∞ ${labels.person(partnerId, "short")}`,
            PARTNER_SIZE,
            NAME_ROOM,
            measure
          )}
          key={partnerId}
          x={box.x + NAME_INSET}
          y={datesY + 6.5 + index * 8}
        >
          <tspan fill={colours.line}>
            {numbered ? `∞${index + 1} ` : "∞ "}
          </tspan>
          {labels.person(partnerId, "short")}
          <tspan
            dy={3.3}
            fill={colours.muted}
            fontSize={2.4}
            x={box.x + PAD + 6}
          >
            {box.partnerYears?.[index] ?? labels.lifespan(partnerId)}
          </tspan>
        </text>
      ))}
      {box.note ? (
        <text
          fill={colours.muted}
          fontSize={fitted(box.note, NOTE_SIZE, NAME_ROOM, measure)}
          fontStyle="italic"
          x={box.x + NAME_INSET}
          y={box.y + box.height - 2.6}
        >
          {box.note}
        </text>
      ) : null}
    </g>
  );
};

const Legend = ({
  items,
  colours,
}: {
  items: readonly LegendItem[];
  colours: Colours;
}) => (
  <g>
    {items.map((item) => (
      <g {...groupMark(item.group)} key={item.label}>
        <circle
          cx={item.x}
          cy={item.y}
          fill={mix(hueOf(item.group, colours.hues), colours.box, 0.3)}
          r={LEGEND_FONT * 0.42}
        />
        <text
          dominantBaseline="central"
          fill={colours.ink}
          fontSize={LEGEND_FONT}
          x={item.x + LEGEND_FONT * 0.9}
          y={item.y}
        >
          {item.label}
        </text>
      </g>
    ))}
  </g>
);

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
  font,
  scale,
  marks,
}: {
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
}) => {
  const colours = {
    ...paperColours(theme, hues, tone),
    corner: FIELD_CORNER / scale,
    gap: Math.min(FIELD_GAP / scale, MOST_GAP),
  };
  return (
    <g fontFamily={nameFontOf(font)}>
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
        />
      ) : null}
      {layout.timeline ? (
        <TimelineArt
          colours={colours}
          measure={measure}
          timeline={layout.timeline}
        />
      ) : null}
      {layout.lines
        .map((points) => points.map((point) => point.join(",")).join(" "))
        .map((points) => (
          <polyline
            fill="none"
            key={points}
            points={points}
            stroke={colours.line}
            strokeLinecap="round"
            strokeWidth={0.45}
          />
        ))}
      {layout.boxes.map((box) => (
        <Box
          box={box}
          colours={colours}
          key={box.key}
          measure={measure}
          nameStyle={nameStyle}
        />
      ))}
      <Legend colours={colours} items={layout.legend} />
    </g>
  );
};
export const Drawing = memo(DrawingParts);

const TITLE_SIZE = 11;
/** Share of the width a title may take. */
const TITLE_ROOM = 0.8;
/** Share of the width a title set flush to one side may take. */
const FLUSH_ROOM = 0.62;
/** Below this a title breaks into two lines rather than shrink further. */
const TITLE_SMALLEST_LINE = 7;
export const TITLE_LINE_HEIGHT = 1.15;
const SUBTITLE_SIZE = 3.6;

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

/** Title and subtitle in the band above the drawing: centred, or flush on the free side of a turned fan. */
const TitleArt = ({
  title,
  subtitle,
  width,
  colours,
  measure,
  align,
}: {
  title: string;
  subtitle: string;
  width: number;
  colours: Colours;
  measure: Measure;
  align: TitleAlign;
}) => {
  const flush = align !== "middle";
  const { lines, fontSize } = titleLines(
    title,
    width,
    measure,
    TITLE_SIZE,
    flush
  );
  const step = fontSize * TITLE_LINE_HEIGHT;
  const last = fontSize + (lines.length - 1) * step;
  const x = alignedX(align, 0, width);
  return (
    <>
      <text
        fill={colours.ink}
        fontSize={fontSize}
        letterSpacing={0.2}
        textAnchor={align}
      >
        {lines.map((line, index) => (
          <tspan
            // A title may say the same twice; the place makes the key.
            // oxlint-disable-next-line react/no-array-index-key
            key={index}
            x={x}
            y={fontSize + index * step}
          >
            {line}
          </tspan>
        ))}
      </text>
      {subtitle ? (
        <text
          fill={colours.muted}
          fontSize={SUBTITLE_SIZE}
          textAnchor={align}
          x={x}
          y={Math.min(last + SUBTITLE_SIZE * 2.2, TITLE_BAND - 2)}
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
}: {
  layout: PosterLayout;
  style: PosterStyle;
  width: number;
  height: number;
  scale: number;
}) => {
  const colours = paperColours(style.theme, style.hues, style.tone);
  const { left, top } = drawingOrigin(layout, width, height, scale);
  return (
    <g fontFamily={POSTER_FONTS[style.font]}>
      <rect
        fill={colours.background}
        height={height}
        width={width}
        x={0}
        y={0}
      />
      <g transform={`translate(${left} ${top}) scale(${scale})`}>
        <rect
          {...TITLE_MARK}
          fill="none"
          height={TITLE_BAND}
          pointerEvents="all"
          width={layout.width}
          x={0}
          y={0}
        />
        <TitleArt
          align={titleAlignOf(layout)}
          colours={colours}
          subtitle={style.subtitle}
          measure={style.titleMeasure}
          title={style.title}
          width={layout.width}
        />
        <g transform={`translate(0 ${TITLE_BAND})`}>
          <Drawing
            font={style.font}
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
            theme={style.theme}
          />
        </g>
      </g>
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
