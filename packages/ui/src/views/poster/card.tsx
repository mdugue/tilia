import { useMemo } from "react";

import { useTranslation } from "../../i18n";
import {
  CREDIT,
  CREDIT_FONT,
  Drawing,
  paperColours,
  POSTER_FONTS,
  TITLE_LINE_HEIGHT,
  titleLines,
} from "./art";
import type { PosterStyle } from "./art";
import type { PosterLayout } from "./layout";
import type { Measure } from "./metrics";
import { readabilityOf, readableShare, smallestPoints } from "./paper";
import type { PaperFit } from "./paper";

/*
 * A card: an A4 sheet folded once, so its front is half the sheet (A5).
 * The front holds a greeting, a line under it and the drawing; the back
 * holds only the credit; the inside stays empty for what is written by hand.
 */

const DECEMBER = 11;
const thisMonth = (): number => new Date().getMonth();

/** A card's greeting when none is written: Christmas in December. */
export const useSeasonGreeting = (): string => {
  const { t } = useTranslation("poster");
  const month = useMemo(() => thisMonth(), []);
  return month === DECEMBER ? t("card.christmas") : t("card.greeting");
};

/** A card: its greeting, and how its sheet is printed. */
export interface CardSetup {
  greeting: string;
  folded: boolean;
  foldMarks: boolean;
}

/** The card being made, from its greeting and the look; a poster is none. */
export const useCardSetup = (
  greeting: string | null,
  { folded, foldMarks }: { folded: boolean; foldMarks: boolean }
): CardSetup | null =>
  useMemo(
    () => (greeting === null ? null : { foldMarks, folded, greeting }),
    [greeting, folded, foldMarks]
  );

/** Half an A4 sheet: short side, long side. */
const HALF_A4: readonly [number, number] = [148.5, 210];
const A4: readonly [number, number] = [210, 297];
const CARD_MARGIN = 11;
/** Room above the drawing for the greeting and the line under it. */
const GREETING_BAND = 34;
const GREETING_SIZE = 13;
const LINE_SIZE = 4.2;
/** A card is seen from close by: the drawing need not grow past this. */
const MOST_SCALE = 1;

const scaleOn = (layout: PosterLayout, width: number, height: number) =>
  Math.min(
    MOST_SCALE,
    (width - 2 * CARD_MARGIN) / layout.width,
    (height - 2 * CARD_MARGIN - GREETING_BAND) / layout.height
  );

/**
 * The front of the card, upright or across, whichever lets the drawing be
 * larger; the readability says how many names can still be read on it.
 */
export const cardFit = (layout: PosterLayout): PaperFit => {
  const [short, long] = HALF_A4;
  const upright = scaleOn(layout, short, long);
  const across = scaleOn(layout, long, short);
  // Where both reach full size, the shape of the drawing decides.
  const wide = layout.width > layout.height + GREETING_BAND;
  const landscape = across > upright || (across === upright && wide);
  const scale = Math.max(upright, across);
  const share = readableShare(layout.nameSizes, scale);
  return {
    height: landscape ? short : long,
    landscape,
    paper: { home: true, id: "card", size: HALF_A4 },
    readability: readabilityOf(share, false),
    scale,
    share,
    smallest: smallestPoints(layout.nameSizes, scale),
    width: landscape ? long : short,
  };
};

/**
 * The sheet a card is printed on: folded, an A4 sheet (upright for a card
 * that is across); otherwise the front alone, in A5.
 */
export const cardSheet = (
  fit: PaperFit,
  folded: boolean
): { width: number; height: number } => {
  if (!folded) {
    return { height: fit.height, width: fit.width };
  }
  return fit.landscape
    ? { height: A4[1], width: A4[0] }
    : { height: A4[0], width: A4[1] };
};

/** The greeting, as large as it fits, and the line under it. */
const Greeting = ({
  greeting,
  line,
  top,
  width,
  ink,
  muted,
  measure,
}: {
  greeting: string;
  line: string;
  /** Where the band of the greeting starts. */
  top: number;
  width: number;
  ink: string;
  muted: string;
  measure: Measure;
}) => {
  const room = width - 2 * CARD_MARGIN;
  const { lines, fontSize } = titleLines(
    greeting,
    room,
    measure,
    GREETING_SIZE
  );
  const step = fontSize * TITLE_LINE_HEIGHT;
  const last = top + fontSize + (lines.length - 1) * step;
  return (
    <>
      <text fill={ink} fontSize={fontSize} textAnchor="middle">
        {lines.map((text, index) => (
          <tspan
            // A greeting may say the same twice; the place makes the key.
            // oxlint-disable-next-line react/no-array-index-key
            key={index}
            x={width / 2}
            y={top + fontSize + index * step}
          >
            {text}
          </tspan>
        ))}
      </text>
      {line ? (
        <text
          fill={muted}
          fontSize={LINE_SIZE}
          textAnchor="middle"
          x={width / 2}
          y={last + LINE_SIZE * 2}
        >
          {line}
        </text>
      ) : null}
    </>
  );
};

/** The front of a card of `fit`: greeting, line and the drawing below. */
export const CardFront = ({
  fit,
  greeting,
  layout,
  style,
}: {
  fit: PaperFit;
  greeting: string;
  layout: PosterLayout;
  style: PosterStyle;
}) => {
  const colours = paperColours(style.theme, style.hues, style.tone);
  const { width, height, scale } = fit;
  // Greeting and drawing stay together, the pair centred on the card.
  const drawn = layout.height * scale;
  const room = height - 2 * CARD_MARGIN - GREETING_BAND - drawn;
  const top = CARD_MARGIN + Math.max(0, room / 2);
  const left = (width - layout.width * scale) / 2;
  const down = top + GREETING_BAND;
  return (
    <g fontFamily={POSTER_FONTS[style.font]}>
      <rect fill={colours.background} height={height} width={width} />
      <Greeting
        greeting={greeting}
        ink={colours.ink}
        line={style.title}
        measure={style.measure}
        muted={colours.muted}
        top={top}
        width={width}
      />
      <g transform={`translate(${left} ${down}) scale(${scale})`}>
        <Drawing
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
  );
};

/** The back of the card: the credit at its foot, or nothing. */
const CardBack = ({ fit, style }: { fit: PaperFit; style: PosterStyle }) => {
  const colours = paperColours(style.theme, style.hues, style.tone);
  return (
    <g fontFamily={POSTER_FONTS[style.font]}>
      <rect fill={colours.background} height={fit.height} width={fit.width} />
      {style.credit ? (
        <text
          fill={colours.muted}
          fontSize={CREDIT_FONT * 1.2}
          textAnchor="middle"
          x={fit.width / 2}
          y={fit.height - CARD_MARGIN}
        >
          {CREDIT}
        </text>
      ) : null}
    </g>
  );
};

/** Where the front lies on the printed sheet. */
const cardFrontAt = (fit: PaperFit): readonly [number, number] =>
  fit.landscape ? [0, fit.height] : [fit.width, 0];

/**
 * Where a fold mark starts and ends, from the edge of the sheet: a home
 * printer leaves the outer few millimetres blank, so the mark reaches in.
 */
const FOLD_MARK: readonly [number, number] = [2, 9];
const FOLD_MARK_WIDTH = 0.25;

/** Short lines at both ends of the fold, so it is folded straight. */
const FoldMarks = ({ fit, colour }: { fit: PaperFit; colour: string }) => {
  const [from, to] = FOLD_MARK;
  const sheet = cardSheet(fit, true);
  // A card that is across folds along the middle of an upright sheet.
  const marks = fit.landscape
    ? [
        [from, fit.height, to, fit.height],
        [sheet.width - from, fit.height, sheet.width - to, fit.height],
      ]
    : [
        [fit.width, from, fit.width, to],
        [fit.width, sheet.height - from, fit.width, sheet.height - to],
      ];
  return (
    <g stroke={colour} strokeWidth={FOLD_MARK_WIDTH}>
      {marks.map(([x1, y1, x2, y2]) => (
        <line key={`${x1}:${y1}`} x1={x1} x2={x2} y1={y1} y2={y2} />
      ))}
    </g>
  );
};

/**
 * The sheet as it is printed. Folded, an A4 sheet: front and back side by
 * side, so that folded once the front is outside; a card that is across
 * folds at the top, so its back stands upside down above the front.
 * Otherwise the front alone.
 */
export const CardSheetArt = (props: {
  fit: PaperFit;
  greeting: string;
  layout: PosterLayout;
  style: PosterStyle;
  folded: boolean;
  foldMarks: boolean;
}) => {
  const { fit, style, folded, foldMarks, ...front } = props;
  if (!folded) {
    return <CardFront {...front} fit={fit} style={style} />;
  }
  const back = fit.landscape
    ? `rotate(180 ${fit.width / 2} ${fit.height / 2})`
    : undefined;
  const [x, y] = cardFrontAt(fit);
  const colours = paperColours(style.theme, style.hues, style.tone);
  return (
    <>
      <g transform={back}>
        <CardBack fit={fit} style={style} />
      </g>
      <g transform={`translate(${x} ${y})`}>
        <CardFront {...front} fit={fit} style={style} />
      </g>
      {foldMarks ? <FoldMarks colour={colours.muted} fit={fit} /> : null}
    </>
  );
};

const SketchLabel = ({
  at: [x, y],
  text,
  turned,
}: {
  at: readonly [number, number];
  text: string;
  turned: boolean;
}) => (
  <text
    dominantBaseline="central"
    fontSize={22}
    textAnchor="middle"
    transform={turned ? `rotate(180 ${x} ${y})` : undefined}
    x={x}
    y={y}
  >
    {text}
  </text>
);

/** The sheet in small: which half is the front, and where it is folded. */
export const SheetSketch = ({
  fit,
  front,
  back,
}: {
  fit: PaperFit;
  front: string;
  back: string;
}) => {
  const sheet = cardSheet(fit, true);
  const [x, y] = cardFrontAt(fit);
  const across = fit.landscape;
  const middleOf = (left: number, top: number) =>
    [left + fit.width / 2, top + fit.height / 2] as const;
  return (
    <svg
      aria-hidden="true"
      className="text-muted-foreground block h-auto w-28 max-w-full"
      viewBox={`-2 -2 ${sheet.width + 4} ${sheet.height + 4}`}
    >
      <rect
        fill="none"
        height={sheet.height}
        stroke="currentColor"
        strokeWidth={1.5}
        width={sheet.width}
      />
      <rect
        fill="currentColor"
        height={fit.height}
        opacity={0.15}
        width={fit.width}
        x={x}
        y={y}
      />
      <line
        stroke="currentColor"
        strokeDasharray="6 4"
        strokeWidth={1.5}
        x1={across ? 0 : fit.width}
        x2={across ? sheet.width : fit.width}
        y1={across ? fit.height : 0}
        y2={across ? fit.height : sheet.height}
      />
      <g fill="currentColor">
        <SketchLabel at={middleOf(x, y)} text={front} turned={false} />
        <SketchLabel at={middleOf(0, 0)} text={back} turned={across} />
      </g>
    </svg>
  );
};
