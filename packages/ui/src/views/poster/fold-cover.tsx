/** @jsxImportSource ./draw */
import { CREDIT, POSTER_FONTS, paperColours, TITLE_LINE_HEIGHT } from "./art";
import type { PosterStyle } from "./art";
import { PAD } from "./back-parts";
import type { CoverGround, FoldBack } from "./back-parts";
import { hueOf, inkOn, mix } from "./colours";
import { contoursOf } from "./contours";
import type { CoverPicture } from "./cover-picture";
import { fittedSize, wrappedTo } from "./metrics";
import type { Measure } from "./metrics";
import { panelSize } from "./paper";
import type { Panels, SheetBox } from "./paper";

/*
 * The cover of a folded plan: its title, who it is for, and a quiet motif
 * in the lower half. With an even number of columns the other outside
 * panel is part of it.
 */

const MOST_TITLE_LINES = 4;
const TITLE_SHRINK = 0.92;
const TITLE_TRIES = 24;

/** The cover's title as large as it fits the panel in a few lines. */
const coverTitle = (
  title: string,
  width: number,
  high: number,
  measure: Measure
): { lines: string[]; size: number } => {
  let size = width * 0.15;
  let lines = wrappedTo(title, width / size, measure);
  for (
    let index = 0;
    index < TITLE_TRIES &&
    (lines.length > MOST_TITLE_LINES ||
      lines.length * size * TITLE_LINE_HEIGHT > high ||
      lines.some((line) => measure(line) * size > width));
    index += 1
  ) {
    size *= TITLE_SHRINK;
    lines = wrappedTo(title, width / size, measure);
  }
  return { lines, size };
};

/** A dedication's height as a share of the panel's width, and the room it takes. */
const DEDICATION_SHARE = 0.062;
const DEDICATION_DROP = 2;

const DARK = "#101820";

/** The cover's paper: the family's first colour darkened, as it is, or the sheet's own. */
const groundOf = (
  ground: CoverGround,
  hue: string,
  colours: ReturnType<typeof paperColours>
): string => {
  if (ground === "paper") {
    return colours.background;
  }
  return mix(hue, DARK, ground === "deep" ? 0.55 : 0.12);
};

/** Lines around a middle low on the right, running off the cover's edges. */
const LINES = 13;
const LINES_ACROSS = 0.78;
const LINES_DOWN = 0.82;
const LINE_WIDTH = 0.22;
/** The plan itself, small: as wide as the title at most, and this much of the panel high. */
const PICTURE_SHARE = 0.42;
/** Boxes of a small family stay small on the cover too. */
const MOST_PICTURE_SCALE = 0.4;
/** Lines between the boxes, on the paper, in mm. */
const PICTURE_LINE = 0.15;
/** The ground showing between two fields or lives that touch, in mm. */
const PICTURE_GAP = 0.2;
/** The kind of plan over the title: its letters' distance, and the room it takes, in heights. */
const KIND_SPACING = 0.14;
const KIND_ROOM = 3;
/** A capital's height as a share of its size. */
const CAPITAL = 0.7;

/** The letter's height as a share of the panel's shorter side. */
const LETTER_SHARE = 0.42;

/** The panel the cover is on, at the sheet's upper right, with the bleed around it. */
export const coverBox = (
  panels: Panels,
  sheet: { width: number; height: number },
  bleed: number
): SheetBox => {
  const panel = panelSize(panels, sheet);
  return {
    height: panel.height + bleed + (panels.rows === 1 ? bleed : 0),
    left: sheet.width - panel.width,
    top: -bleed,
    width: panel.width + bleed,
  };
};

/** The word over the title; empty where the title names the kind itself. */
const kindOver = (title: string, kind: string): string =>
  title.toLocaleLowerCase().includes(kind.toLocaleLowerCase())
    ? ""
    : kind.toLocaleUpperCase();

/** As large as the lower part of the cover lets it be. */
const pictureScale = (
  { height, width }: CoverPicture,
  wide: number,
  panelHeight: number
): number =>
  Math.min(
    wide / width,
    (panelHeight * PICTURE_SHARE) / height,
    MOST_PICTURE_SCALE
  );

/** The plan inside, small, standing on `foot` with its middle at `middle`. */
const Picture = ({
  picture: { height, lines, shapes, width },
  scale,
  middle,
  foot,
  fill,
  ground,
  line,
}: {
  picture: CoverPicture;
  scale: number;
  middle: number;
  foot: number;
  fill: string;
  ground: string;
  line: string;
}) => (
  <g
    transform={`translate(${middle - (width * scale) / 2} ${foot - height * scale}) scale(${scale})`}
  >
    {lines ? (
      <path
        d={lines}
        fill="none"
        stroke={line}
        strokeWidth={PICTURE_LINE / scale}
      />
    ) : null}
    <path
      d={shapes}
      fill={fill}
      stroke={ground}
      strokeWidth={PICTURE_GAP / scale}
    />
  </g>
);

/** The whole cover: its panel, and the outside of the other end. */
export const FoldCover = ({
  back: { coverLook, dedication },
  panels,
  width,
  height,
  bleed,
  style,
}: {
  back: FoldBack;
  panels: Panels;
  width: number;
  height: number;
  bleed: number;
  style: PosterStyle;
}) => {
  const colours = paperColours(style.theme, style.hues, style.tone);
  const hue = style.tone ?? hueOf(0, style.hues);
  const ground = groundOf(coverLook.ground, hue, colours);
  const onGround =
    coverLook.ground === "paper" ? colours.ink : inkOn(ground, "#ffffff", DARK);
  // On paper the motif takes the family's colour; on colour it is a paler shade of it.
  const quiet =
    coverLook.ground === "paper"
      ? mix(hue, ground, 0.45)
      : mix(onGround, ground, 0.72);
  const { height: panelHeight, width: panelWidth } = panelSize(panels, {
    height,
    width,
  });
  const box = coverBox(panels, { height, width }, bleed);
  const wide = panelWidth - 2 * PAD;
  const { left } = box;
  const end = panels.columns % 2 === 0;
  const small = Math.max(2.4, panelWidth * 0.034);
  const kind = kindOver(style.title, coverLook.kind);
  const head = PAD + (kind ? small * KIND_ROOM : 0);
  const { picture } = coverLook;
  const pictured = picture ? pictureScale(picture, wide, panelHeight) : 0;
  const letter = Math.min(panelWidth, panelHeight) * LETTER_SHARE;
  const kept = {
    letter: letter * CAPITAL,
    lines: panelHeight * 0.3,
    none: 0,
    plan: (picture?.height ?? 0) * pictured + small,
  };
  const dedicated = fittedSize(
    dedication,
    panelWidth * DEDICATION_SHARE,
    wide,
    style.titleMeasure
  );
  const title = coverTitle(
    style.title,
    wide,
    // The lines under the title and some air stay clear of the motif.
    panelHeight -
      head -
      PAD -
      kept[coverLook.motif] -
      small * 4 -
      (dedication ? dedicated * DEDICATION_DROP : 0),
    style.titleMeasure
  );
  const underTitle =
    head +
    title.size * (0.8 + (title.lines.length - 1) * TITLE_LINE_HEIGHT) +
    small * 2;
  const panel = { height: box.height, width: box.width, y: box.top };
  /** Each line ends at the cover's edge. */
  const edge = <rect {...panel} x={left} />;
  return (
    <g>
      <rect {...panel} fill={ground} x={left} />
      {coverLook.motif === "lines" ? (
        <g>
          {contoursOf(coverLook.seed, {
            count: LINES,
            radius: Math.min(panelHeight * 0.42, panelWidth * 0.72),
            x: left + panelWidth * LINES_ACROSS,
            y: panelHeight * LINES_DOWN + (panels.rows === 1 ? bleed : 0),
          }).map((path, index) => (
            <path
              clip={edge}
              d={path}
              fill="none"
              // Further out the lines fade, so the title stands on calm ground.
              stroke={mix(quiet, ground, (index / LINES) * 0.75)}
              strokeWidth={LINE_WIDTH}
            />
          ))}
        </g>
      ) : null}
      {picture ? (
        <Picture
          fill={quiet}
          foot={panelHeight - PAD}
          ground={ground}
          line={mix(quiet, ground, 0.15)}
          middle={left + PAD + wide / 2}
          picture={picture}
          scale={pictured}
        />
      ) : null}
      {coverLook.motif === "letter" && coverLook.letter ? (
        <text
          fill={quiet}
          fontFamily={POSTER_FONTS[style.font]}
          fontSize={letter}
          textAnchor="end"
          x={left + panelWidth - PAD}
          y={panelHeight - PAD}
        >
          {coverLook.letter}
        </text>
      ) : null}
      {kind ? (
        <text
          fill={mix(onGround, ground, 0.25)}
          fontSize={small}
          fontWeight={600}
          letterSpacing={small * KIND_SPACING}
          x={left + PAD}
          y={PAD + small}
        >
          {kind}
        </text>
      ) : null}
      <text
        fill={onGround}
        fontFamily={POSTER_FONTS[style.font]}
        fontSize={title.size}
      >
        {title.lines.map((line, index) => (
          <tspan
            x={left + PAD}
            y={head + title.size * 0.8 + index * title.size * TITLE_LINE_HEIGHT}
          >
            {line}
          </tspan>
        ))}
      </text>
      <text
        fill={mix(onGround, ground, 0.25)}
        fontSize={fittedSize(style.subtitle, small, wide, style.measure)}
        x={left + PAD}
        y={underTitle}
      >
        {style.subtitle}
      </text>
      {dedication ? (
        <text
          fill={onGround}
          fontFamily={POSTER_FONTS[style.font]}
          fontSize={dedicated}
          fontStyle="italic"
          x={left + PAD}
          y={underTitle + dedicated * DEDICATION_DROP * 0.85}
        >
          {dedication}
        </text>
      ) : null}
      {end ? <rect {...panel} fill={ground} x={-bleed} /> : null}
      {end && style.credit ? (
        <text
          fill={mix(onGround, ground, 0.35)}
          fontSize={small}
          x={PAD}
          y={panelHeight - PAD}
        >
          {CREDIT}
        </text>
      ) : null}
    </g>
  );
};
