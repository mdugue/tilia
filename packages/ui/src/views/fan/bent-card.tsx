import type { Sex } from "@urahn/core";
import { memo, useId, useMemo } from "react";
import type { CSSProperties } from "react";

import { CanvasItem } from "../../components/canvas/canvas-parts";
import { missingParent } from "../../components/editors/family-plan";
import { FaceArt } from "../../components/face-art";
import { faceOf } from "../../components/person-avatar";
import { SEX_TONE } from "../../components/person-text";
import { useSnapshot } from "../../state/app";
import { openSlot } from "../tree/edit";
import type { Detail } from "../tree/picture/detail";
import type { Placed } from "../tree/picture/types";
import {
  BADGE_FONT,
  BADGE_RADIUS,
  BADGE_TEXT_SHIFT,
  HATCH_OPACITY,
  HATCH_SIZE,
  HATCH_WIDTH,
  hatchRotation,
} from "./paint";
import {
  CIRCLE_COUNT_GAP,
  CIRCLE_DOT_RADIUS,
  CIRCLE_FONT,
  CIRCLE_STEP,
  CIRCLE_TAB_HEIGHT,
} from "./scene/circle";
import { num } from "./scene/format";
import { HATCH_VARIANTS } from "./scene/types";
import type {
  BentSlot,
  SceneAvatar,
  SceneBadge,
  SceneCircle,
  SceneText,
} from "./scene/types";

/*
 * A person in the fan: the same card as everywhere, bent round the middle.
 * It is drawn in the units of the whole fan, in a window as large as the
 * card, so the names follow their ring.
 */

const ID_PREFIX = "urahn-chart-";
const AVATAR_CLIP = `${ID_PREFIX}avatar`;
const INITIALS_SCALE = 0.4;
const INITIALS_SHIFT = 0.14;
const HALF = 2;

/**
 * Chromium may lay a text out before the path that came with it, and then
 * leaves it undrawn for good. Told of its path again on the first frame,
 * the text follows it.
 */
const followPath = (text: SVGTextPathElement | null): (() => void) => {
  const frame = requestAnimationFrame(() => {
    const href = text?.getAttribute("href");
    if (text && href) {
      text.removeAttribute("href");
      text.setAttribute("href", href);
    }
  });
  return () => {
    cancelAnimationFrame(frame);
  };
};

const ChartText = ({ text, sex }: { text: SceneText; sex: Sex | null }) => {
  // The dot of `SexDot`, drawn as a glyph in front of the dates.
  const dot =
    text.dot && sex !== null ? (
      <tspan className={`fill-current ${SEX_TONE[sex]}`} fontSize="0.7em">
        {"● "}
      </tspan>
    ) : null;
  const className = [
    text.muted ? "fill-muted-foreground" : "fill-foreground",
    text.bold ? "font-semibold" : "",
  ].join(" ");
  // Not the slot's own: on the way between two pictures it is there twice,
  // and a text whose path leaves with the other one is not drawn any more.
  const path = useId();
  if (text.kind === "path") {
    return (
      <>
        <path d={text.path} fill="none" id={path} />
        <text
          className={className}
          fontSize={text.fontSize}
          textAnchor="middle"
        >
          <textPath href={`#${path}`} ref={followPath} startOffset="50%">
            {dot}
            {text.text}
          </textPath>
        </text>
      </>
    );
  }
  return (
    <text
      className={className}
      fontSize={text.fontSize}
      textAnchor={text.anchor}
      transform={
        text.rotate === 0
          ? undefined
          : `rotate(${text.rotate} ${text.x} ${text.y})`
      }
      x={text.x}
      y={text.y}
    >
      {dot}
      {text.text}
    </text>
  );
};

/** What all bent cards share: the round of a face and the hatchings. */
export const BentDefs = ({
  hair,
}: {
  /** The hatching is equally fine at every zoom. */
  hair: number;
}) => (
  <svg aria-hidden="true" className="absolute size-0">
    <defs>
      <clipPath clipPathUnits="objectBoundingBox" id={AVATAR_CLIP}>
        <circle cx={0.5} cy={0.5} r={0.5} />
      </clipPath>
      {Array.from({ length: HATCH_VARIANTS }, (_unused, variant) => (
        <pattern
          height={HATCH_SIZE}
          id={`${ID_PREFIX}hatch-${variant}`}
          key={variant}
          patternTransform={`rotate(${hatchRotation(variant)}) scale(${hair})`}
          patternUnits="userSpaceOnUse"
          width={HATCH_SIZE}
        >
          <line
            className="stroke-warning"
            strokeOpacity={HATCH_OPACITY}
            strokeWidth={HATCH_WIDTH}
            x1={0}
            x2={0}
            y1={0}
            y2={HATCH_SIZE}
          />
        </pattern>
      ))}
    </defs>
  </svg>
);

/** The portrait of `PersonAvatar`, drawn into the chart. */
const NodeAvatar = ({
  personId,
  avatar,
}: {
  personId: string;
  avatar: SceneAvatar;
}) => {
  const snapshot = useSnapshot();
  const { portrait, frame, initials } = faceOf(snapshot, personId);
  const clip = useId();
  const { x, y, size } = avatar;
  if (portrait) {
    // A picture laid by a frame is larger than the circle, and the shared
    // clip goes by the picture's own box: such a one gets its own.
    return (
      <>
        {frame ? (
          <clipPath id={clip}>
            <circle cx={x + size / HALF} cy={y + size / HALF} r={size / HALF} />
          </clipPath>
        ) : null}
        <FaceArt
          clipPath={`url(#${frame ? clip : AVATAR_CLIP})`}
          frame={frame}
          href={portrait}
          size={size}
          x={x}
          y={y}
        />
      </>
    );
  }
  return (
    <>
      <circle
        className="fill-muted"
        cx={x + size / HALF}
        cy={y + size / HALF}
        r={size / HALF}
      />
      <text
        className="fill-muted-foreground font-semibold"
        fontSize={size * INITIALS_SCALE}
        textAnchor="middle"
        x={x + size / HALF}
        y={y + size / HALF + size * INITIALS_SHIFT}
      >
        {initials}
      </text>
    </>
  );
};

/**
 * The person's circle on a small tab at the edge of their card, as
 * `CircleDots` under a box: filled dots for who is known, hollow ones for
 * names, the number of all when there are more.
 */
const NodeCircle = ({ circle }: { circle: SceneCircle }) => {
  const left = -circle.width / HALF;
  const first = -circle.content / HALF + CIRCLE_DOT_RADIUS;
  const last = first + (circle.dots.length - 1) * CIRCLE_STEP;
  return (
    <g
      aria-hidden="true"
      transform={`translate(${num(circle.x)} ${num(circle.y)}) rotate(${num(circle.rotate)})`}
    >
      <rect
        className="fill-elevated stroke-border"
        height={CIRCLE_TAB_HEIGHT}
        rx={CIRCLE_TAB_HEIGHT / HALF}
        width={circle.width}
        x={left}
        y={-CIRCLE_TAB_HEIGHT / HALF}
      />
      {circle.dots.map((dot, index) => (
        <circle
          className={
            dot === "known" ? "fill-accent" : "fill-elevated stroke-accent"
          }
          cx={first + index * CIRCLE_STEP}
          cy={0}
          // oxlint-disable-next-line no-array-index-key -- the dots are alike
          key={index}
          r={CIRCLE_DOT_RADIUS}
        />
      ))}
      {circle.count ? (
        <text
          className="fill-muted-foreground font-medium"
          dominantBaseline="central"
          fontSize={CIRCLE_FONT}
          x={last + CIRCLE_DOT_RADIUS + CIRCLE_COUNT_GAP}
        >
          {circle.count}
        </text>
      ) : null}
    </g>
  );
};

const NodeBadge = ({ badge, scale }: { badge: SceneBadge; scale: number }) => (
  <>
    <circle
      className="fill-warning"
      cx={badge.x}
      cy={badge.y}
      r={BADGE_RADIUS * scale}
    />
    <text
      className="fill-background font-semibold"
      fontSize={BADGE_FONT * scale}
      textAnchor="middle"
      x={badge.x}
      y={badge.y + BADGE_TEXT_SHIFT * scale}
    >
      {badge.text}
    </text>
  </>
);

/** The window on the fan that is just as large as the card. */
const windowOn = ({ height, scale, width, x, y }: Placed): string => {
  const wide = width * scale;
  const high = height * scale;
  return [x - wide / HALF, y - high / HALF, wide, high].map(num).join(" ");
};

const scaleStyle = (scale: number): CSSProperties =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- React's style type knows no custom properties
  ({ "--scale": scale }) as CSSProperties;

/** What stands in the link around a person of the fan. */
const BentCardView = ({
  at,
  slot,
  personId,
  detail,
}: {
  at: Placed;
  slot: BentSlot;
  personId: string;
  detail: Detail;
}) => {
  const { badge, circle, closeUp, d, fromAfar, implexGroup, sex, shape } = slot;
  const shown = useMemo(() => {
    const other = {
      called: fromAfar,
      close: closeUp,
      field: null,
      whole: null,
    };
    return other[detail]?.() ?? slot;
  }, [closeUp, detail, fromAfar, slot]);
  return (
    <svg
      aria-hidden="true"
      className="block size-full overflow-visible"
      style={scaleStyle(shape.scale)}
      viewBox={windowOn(at)}
    >
      <path className="urahn-slot" d={d} />
      {implexGroup === null || detail === "field" ? null : (
        <path
          className="urahn-slot-repeated"
          d={d}
          fill={`url(#${ID_PREFIX}hatch-${implexGroup % HATCH_VARIANTS})`}
        />
      )}
      <path className="urahn-slot-ring" d={d} />
      <g className="pointer-events-none" data-content="">
        {detail === "field" ? null : (
          <g className="urahn-appear" key={detail}>
            {shown.avatar ? (
              <NodeAvatar avatar={shown.avatar} personId={personId} />
            ) : null}
            {shown.texts.map((text) => (
              <ChartText key={text.id} sex={sex} text={text} />
            ))}
            {circle && detail !== "called" ? (
              <NodeCircle circle={circle} />
            ) : null}
            {badge ? <NodeBadge badge={badge} scale={shape.scale} /> : null}
          </g>
        )}
      </g>
    </svg>
  );
};

export const BentCard = memo(BentCardView);

/**
 * An empty slot stands for a parent nobody has entered yet. While the
 * tree is edited a press offers to add them, new or from the project.
 */
export const BentPlace = ({
  at,
  childId,
  label,
  slot,
}: {
  at: Placed;
  childId: string;
  label: string;
  slot: BentSlot;
}) => (
  <CanvasItem
    aria-haspopup="dialog"
    aria-label={label}
    className="urahn-bent"
    onClick={() => {
      openSlot(missingParent(childId));
    }}
    type="button"
    value={at.key}
  >
    <svg
      aria-hidden="true"
      className="block size-full overflow-visible"
      style={scaleStyle(slot.shape.scale)}
      viewBox={windowOn(at)}
    >
      <path className="urahn-slot-empty" d={slot.d} />
      <path className="urahn-slot-ring" d={slot.d} />
      <g className="pointer-events-none">
        {slot.texts.map((text) => (
          <ChartText key={text.id} sex={null} text={text} />
        ))}
      </g>
    </svg>
  </CanvasItem>
);
