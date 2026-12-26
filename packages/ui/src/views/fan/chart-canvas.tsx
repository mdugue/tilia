import type { CanvasRect } from "@ui-sdk/core";
import { HoverCardTrigger } from "@ui-sdk/react/hover-card";
import type { Sex } from "@urahn/core";
import {
  memo,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import type { CSSProperties, MouseEvent } from "react";

import { boxAhead, isIn } from "../../components/canvas/ahead";
import { createCanvasController } from "../../components/canvas/canvas";
import type { CanvasView } from "../../components/canvas/canvas";
import { Canvas, CanvasItem } from "../../components/canvas/canvas-parts";
import { sameRect } from "../../components/canvas/placement";
import { missingParent } from "../../components/editors/family-plan";
import { FaceArt } from "../../components/face-art";
import { TREE_PANEL_SLOT } from "../../components/morph";
import { faceOf } from "../../components/person-avatar";
import {
  endPreview,
  notePreview,
  personCard,
  previewHeld,
} from "../../components/person-card";
import { openPersonMenu } from "../../components/person-menu";
import { SEX_TONE } from "../../components/person-text";
import { useSnapshot } from "../../state/app";
import { usePale } from "../family/lit";
import { CALLED_FROM, PERSON_BOX, WHOLE_FROM } from "../family/person-size";
import { NO_TINT, useTints } from "../family/tints";
import type { Tint } from "../family/tints";
import { useCarried } from "../tree/carry";
import { openSlot } from "../tree/edit";
import { LEAVING } from "../tree/glide";
import {
  showAmongAll,
  treeSurfaceActions,
  useTreeEditing,
  useTreeHref,
} from "../tree/root";
import { LETTERS } from "./layout/fan";
import { polar } from "./layout/geometry";
import { moveSlot, ROOT_SOSA } from "./layout/nav";
import type { SlotMove } from "./layout/nav";
import {
  BADGE_FONT,
  BADGE_RADIUS,
  BADGE_TEXT_SHIFT,
  GUIDE_OPACITY,
  HATCH_OPACITY,
  HATCH_SIZE,
  HATCH_WIDTH,
  hatchRotation,
  paintOrder,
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
  ChartScene,
  SceneAvatar,
  SceneCircle,
  SceneNode,
  SceneText,
  SceneVariant,
} from "./scene/types";
import { useChartMotion, useStagedScene } from "./use-chart-motion";

const ID_PREFIX = "urahn-chart-";
/** The root and the parents' slots: where a chart too large to read starts. */
const HOME_SLOTS = 3;
/** A small chart is not blown up to fill the frame. */
const FIT_ZOOM = 2;
/** Every chart can be looked at this closely, and one far out more so. */
const CLOSE_ZOOM = 5;
/** Letters this high, in pixels, can be made out; smaller ones are left out. */
const LEGIBLE = 5;
/** Letters this high are larger than needed: smaller ones say more. */
const LARGE = 19;
/** The smallest slots grow until their letters are this high. */
const COMFORTABLE = 10;

const AVATAR_CLIP = `${ID_PREFIX}avatar`;
const INITIALS_SCALE = 0.4;
const INITIALS_SHIFT = 0.14;
const HALF = 2;

/** Another slot of the person pointed at. */
const RELATED_CLASS = "fill-accent/10 stroke-accent/60";
/**
 * The focus ring of a slot, drawn along its shape: an outline would go
 * round the box of a fan's arc. Same tokens as the ring everywhere else.
 */
const RING_CLASS =
  "pointer-events-none fill-none stroke-(--urahn-ring-color) [stroke-width:calc(var(--urahn-ring-width)*var(--scale,1))] opacity-0 group-focus-visible:opacity-100";

const KEY_MOVES: Record<ChartScene["kind"], Record<string, SlotMove>> = {
  fan: {
    ArrowDown: "child",
    ArrowLeft: "previous",
    ArrowRight: "next",
    ArrowUp: "parent",
  },
  pedigree: {
    ArrowDown: "next",
    ArrowLeft: "child",
    ArrowRight: "parent",
    ArrowUp: "previous",
  },
};

/**
 * The slot an arrow key leads to, by generation: up to the parents, down
 * to the child, sideways within one generation; `null` when the key does
 * not navigate. Home is the canvas's own: it leads to the root.
 */
const targetSlot = (
  kind: ChartScene["kind"],
  key: string,
  sosa: number,
  exists: (sosa: number) => boolean
): number | null => {
  const move = KEY_MOVES[kind][key];
  return move ? moveSlot(sosa, move, exists) : null;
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
    text.medium ? "font-medium" : "",
  ].join(" ");
  if (text.kind === "path") {
    return (
      <text className={className} fontSize={text.fontSize} textAnchor="middle">
        <path d={text.path} fill="none" id={`${ID_PREFIX}${text.id}`} />
        <textPath href={`#${ID_PREFIX}${text.id}`} startOffset="50%">
          {dot}
          {text.text}
        </textPath>
      </text>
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

const ChartDefs = ({
  hair,
}: {
  /** The hatching is equally fine at every zoom. */
  hair: number;
}) => (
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
);

/** A slot is a card like a tree node; the root carries the accent. */
const NodeShape = ({
  node,
  isField = false,
}: {
  node: SceneNode;
  /** Too small to be read: only a field in a colour. */
  isField?: boolean;
}) => {
  if (node.sex === null) {
    return (
      <path
        className="stroke-input fill-transparent"
        d={node.d}
        data-outline=""
        strokeDasharray="4 3"
        strokeWidth={node.scale}
      />
    );
  }
  return (
    <>
      <path
        className={
          node.sosa === ROOT_SOSA
            ? "fill-accent-soft stroke-accent"
            : "urahn-slot"
        }
        d={node.d}
        data-outline=""
      />
      {node.implexGroup === null || isField ? null : (
        <path
          className="urahn-slot-repeated"
          d={node.d}
          data-outline=""
          fill={`url(#${ID_PREFIX}hatch-${node.implexGroup % HATCH_VARIANTS})`}
        />
      )}
    </>
  );
};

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
 * `CircleDots` under a card of the tree: filled dots for who is known,
 * hollow ones for names, the number of all when there are more.
 */
const NodeCircle = ({
  circle,
  scale,
}: {
  circle: SceneCircle;
  scale: number;
}) => {
  const left = -circle.width / HALF;
  const first = -circle.content / HALF + CIRCLE_DOT_RADIUS;
  const last = first + (circle.dots.length - 1) * CIRCLE_STEP;
  return (
    <g
      aria-hidden="true"
      transform={`translate(${num(circle.x)} ${num(circle.y)}) rotate(${num(circle.rotate)}) scale(${scale})`}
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

const NodeBadge = ({
  badge,
  scale,
}: {
  badge: NonNullable<SceneNode["badge"]>;
  scale: number;
}) => (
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

/**
 * An empty slot stands for a parent nobody has entered yet. While the
 * tree is edited a press offers to add them, new or from the project.
 */
const addParent = (node: SceneNode): void => {
  const { childId } = node;
  if (childId !== null) {
    openSlot(missingParent(childId));
  }
};

/** Whether a finger made this event, where the browser says so. */
const byTouch = (event: Event): boolean =>
  "pointerType" in event && event.pointerType === "touch";

/**
 * How much of a person a slot shows: only their colour, in a box the name
 * they are called by, their name, or, large on screen, the whole of it in
 * smaller letters and a face.
 */
type Detail = "field" | "called" | "name" | "close";

/** What is near enough to be read, and what is nearer than that. */
interface Near {
  /** Slots of at least this scale have letters that can be made out. */
  legible: number;
  /** Slots of at least this scale have all of their lines. */
  whole: number;
  /** Slots of at least this scale have more of them than needed. */
  large: number;
  box: CanvasRect | null;
  /** About one pixel in canvas units, for lines no heavier close up. */
  hair: number;
}

const NOTHING_NEAR: Near = {
  box: null,
  hair: 1,
  large: Infinity,
  legible: Infinity,
  whole: Infinity,
};

/** The same object as before while nothing would be drawn otherwise. */
const nearIn = (
  view: CanvasView,
  /** The scales there are in the chart, the smallest first. */
  scales: readonly number[],
  kind: ChartScene["kind"],
  before: Near
): Near => {
  const least = (size: number, wanted: number): number =>
    scales.find((scale) => scale * size * view.zoom >= wanted) ?? Infinity;
  // A box goes by its width, as in every tree; a bent card by its letters.
  const isBox = kind === "pedigree";
  const near = {
    box: boxAhead(view, before.box),
    hair: 2 ** -Math.floor(Math.log2(Math.max(1, view.zoom))),
    large: least(LETTERS, LARGE),
    legible: isBox
      ? least(PERSON_BOX.width, CALLED_FROM)
      : least(LETTERS, LEGIBLE),
    whole: isBox ? least(PERSON_BOX.width, WHOLE_FROM) : 0,
  };
  return near.box === before.box &&
    near.hair === before.hair &&
    near.large === before.large &&
    near.legible === before.legible &&
    near.whole === before.whole
    ? before
    : near;
};

/** Whether a slot is in the part that is drawn; those near the root always. */
const isSlotIn = ({ scale, shape }: SceneNode, box: CanvasRect): boolean => {
  if (shape.kind === "box") {
    return (
      shape.x <= box.right &&
      shape.x + shape.width >= box.left &&
      shape.y <= box.bottom &&
      shape.y + shape.height >= box.top
    );
  }
  const middle = (shape.innerRadius + shape.outerRadius) / HALF;
  const angle = (shape.startAngle + shape.endAngle) / HALF;
  return scale === 1 || isIn(polar(middle, angle), box);
};

const detailOf = (node: SceneNode, near: Near): Detail => {
  if (node.scale < near.legible || !near.box || !isSlotIn(node, near.box)) {
    return "field";
  }
  if (node.scale < near.whole) {
    return "called";
  }
  return node.scale >= near.large ? "close" : "name";
};

const variantOf = (node: SceneNode, detail: Detail): SceneVariant => {
  if (detail === "called") {
    return node.fromAfar?.() ?? node;
  }
  return detail === "close" ? (node.closeUp?.() ?? node) : node;
};

const scaleStyle = (scale: number): CSSProperties =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- React's style type knows no custom properties
  ({ "--scale": scale }) as CSSProperties;

const hairStyle = (hair: number): CSSProperties =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- React's style type knows no custom properties
  ({ "--hair": `${hair}px` }) as CSSProperties;

const slotStyle = (tint: Tint, scale: number): CSSProperties =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- React's style type knows no custom properties
  ({ ...scaleStyle(scale), "--tint": tint }) as CSSProperties;

interface NodeHandlers {
  /** The slot of this person was pressed: their chart is next. */
  onFollow: (personId: string) => void;
  onFocusChange: (sosa: number | null) => void;
  onHoverChange: (node: SceneNode | null) => void;
  /** A finger rested on this slot. */
  onRest: (sosa: number) => void;
}

interface ChartNodeProps {
  node: SceneNode;
  /** The chart of the slot's person; none for an empty slot. */
  href: string | undefined;
  /** Another slot shows the person pointed at. */
  related: boolean;
  /** The tree is being edited: an empty slot can be filled. */
  editing: boolean;
  /** The next chart no longer shows this slot's person. */
  leaving: boolean;
  /** How much of the person there is to see at this zoom. */
  detail: Detail;
  /** Their colour. */
  tint: Tint;
  handlers: NodeHandlers;
}

const ChartNodeView = ({
  node,
  href,
  related,
  editing,
  leaving,
  detail,
  tint,
  handlers,
}: ChartNodeProps) => {
  const { personId } = node;
  const pale = usePale(personId);
  const shown = useMemo(() => variantOf(node, detail), [detail, node]);
  if (personId === null && !editing) {
    // Outside the edit mode a chart has no empty slots; one is still
    // seen here while it fades after the mode was left.
    return (
      <g
        aria-hidden="true"
        className={leaving ? LEAVING : undefined}
        data-sosa={node.sosa}
      >
        <NodeShape node={node} />
      </g>
    );
  }
  // The chart's own person: their profile opens out of the panel's head.
  const notePlace = () => {
    if (personId !== null && node.sosa === ROOT_SOSA) {
      notePreview(personId, TREE_PANEL_SLOT);
    }
  };
  const slot = {
    "aria-label": node.label,
    className: `group outline-none ${leaving ? LEAVING : ""}`,
    "data-field": detail === "field" ? "" : undefined,
    "data-sosa": node.sosa,
    lead: node.sosa === ROOT_SOSA,
    onBlur: () => {
      handlers.onFocusChange(null);
    },
    onFocus: () => {
      handlers.onFocusChange(node.sosa);
      notePlace();
    },
    onPointerEnter: () => {
      handlers.onHoverChange(node);
      notePlace();
    },
    onPointerLeave: () => {
      handlers.onHoverChange(null);
    },
    style: slotStyle(tint, node.scale),
    value: String(node.sosa),
  };
  const content = (
    <>
      <NodeShape isField={detail === "field"} node={node} />
      {related ? (
        <path className={RELATED_CLASS} d={node.d} data-outline="" />
      ) : null}
      <path className={RING_CLASS} d={node.d} data-outline="" />
      <g className="pointer-events-none" data-content="">
        {detail === "field" ? null : (
          <g className="urahn-appear" key={detail}>
            {shown.avatar && node.personId !== null ? (
              <NodeAvatar avatar={shown.avatar} personId={node.personId} />
            ) : null}
            {shown.texts.map((text) => (
              <ChartText key={text.id} sex={node.sex} text={text} />
            ))}
            {node.circle && detail !== "called" ? (
              <NodeCircle
                circle={node.circle}
                // A slot of the fan shows it only where it has the room.
                scale={node.shape.kind === "box" ? node.scale : 1}
              />
            ) : null}
            {node.badge ? (
              <NodeBadge badge={node.badge} scale={node.scale} />
            ) : null}
          </g>
        )}
      </g>
    </>
  );
  if (personId === null) {
    // SVG has no button element: the role makes the group one, and the
    // canvas presses it with Enter and Space.
    const button = { ...slot, role: "button" };
    return (
      <CanvasItem
        {...button}
        aria-haspopup="dialog"
        onClick={() => {
          addParent(node);
        }}
        render={<g />}
      >
        {content}
      </CanvasItem>
    );
  }
  // A link to this person's chart, like a person in the tree: a press
  // makes them the root, resting on it shows the preview.
  return (
    <CanvasItem
      {...slot}
      {...pale}
      aria-current={node.sosa === ROOT_SOSA ? "true" : undefined}
      data-person-id={personId}
      draggable={false}
      onClick={(event: MouseEvent) => {
        endPreview(event);
        const here = !(
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        );
        if (here) {
          handlers.onFollow(personId);
        }
      }}
      onContextMenu={(event: MouseEvent) => {
        if (byTouch(event.nativeEvent)) {
          // Where a long press brings up the menu, it is the hold.
          handlers.onRest(node.sosa);
        }
        openPersonMenu(personId, event);
      }}
      render={
        <HoverCardTrigger
          controller={personCard}
          href={href}
          payload={personId}
        />
      }
    >
      {content}
    </CanvasItem>
  );
};

/** Memoised: the chart renders anew whenever another slot is pointed at. */
const ChartNode = memo(ChartNodeView);

/** The number of the slot `target` belongs to. */
const slotOf = (target: Element): number | null => {
  const sosa = Number(target.closest<SVGElement>("[data-sosa]")?.dataset.sosa);
  return sosa > 0 ? sosa : null;
};

/** The focused slot wears the ring; the person's other slots are marked. */
const isRelated = (
  node: SceneNode,
  focusedSosa: number | null,
  relatedPersonId: string | null
): boolean =>
  node.sosa !== focusedSosa &&
  node.personId !== null &&
  node.personId === relatedPersonId;

interface ChartCanvasProps {
  scene: ChartScene;
  /** What the slot with this number says beyond its person. */
  noteOf: (sosa: number) => string | null;
}

/**
 * The root person and their parents, in canvas units: a chart too large to
 * be read whole (a phone, many generations) starts there.
 */
const homeOf = (scene: ChartScene): CanvasRect | undefined => {
  const home = {
    bottom: -Infinity,
    left: Infinity,
    right: -Infinity,
    top: Infinity,
  };
  for (const node of scene.nodes) {
    if (node.sosa > HOME_SLOTS) {
      continue;
    }
    const { shape } = node;
    const box =
      shape.kind === "box"
        ? shape
        : {
            height: shape.outerRadius * 2,
            width: shape.outerRadius * 2,
            x: -shape.outerRadius,
            y: -shape.outerRadius,
          };
    home.left = Math.min(home.left, box.x);
    home.top = Math.min(home.top, box.y);
    home.right = Math.max(home.right, box.x + box.width);
    home.bottom = Math.max(home.bottom, box.y + box.height);
  }
  // A scene without its root has no home; the chart then stays fitted.
  return Number.isFinite(home.left) ? home : undefined;
};

/**
 * Interactive rendering of a chart scene. Its slots are the canvas's
 * items, so Tab enters the chart once; the arrow keys go by generation,
 * between child, parent and neighbour slots (`itemMove`). A person slot is a link to that person's chart. Hovering or
 * focusing a person marks all of its occurrences and says which slot it
 * is. The chart sits on the shared canvas: it starts fitted and pans and
 * zooms. The chart of another person is not swapped in: who both charts
 * show moves from the old slot to the new one (`useChartMotion`).
 */
export const ChartCanvas = ({ scene: latest, noteOf }: ChartCanvasProps) => {
  const svgRef = useRef<SVGSVGElement>(null);
  // While the tree is edited an empty slot takes a new parent.
  const editing = useTreeEditing();
  const { shown: scene, leaving } = useStagedScene(latest);
  const [focusedSosa, setFocusedSosa] = useState<number | null>(null);
  const [hovered, setHovered] = useState<SceneNode | null>(null);
  // Touch has no hover: the slot a finger rested on stays the pointed one
  // until the next touch.
  const [heldSosa, setHeldSosa] = useState<number | null>(null);
  const nodes = useMemo(() => paintOrder(scene.nodes), [scene]);
  const bySosa = useMemo(
    () => new Map(scene.nodes.map((node) => [node.sosa, node])),
    [scene]
  );
  const rootId = bySosa.get(ROOT_SOSA)?.personId ?? null;
  const [shownRootId, setShownRootId] = useState(rootId);
  if (shownRootId !== rootId) {
    // Another person's chart: the keyboard and the pointer start over.
    setShownRootId(rootId);
    setHovered(null);
    setHeldSosa(null);
  }
  useChartMotion(scene, svgRef);
  useCarried(svgRef, "[data-sosa], [data-link]");
  // The arrow keys stop at persons, and at empty slots only to fill them:
  // leaving the edit mode on one hands the keyboard back to the root.
  const stops = useCallback(
    (sosa: number): boolean => {
      const node = bySosa.get(sosa);
      return node !== undefined && (node.personId !== null || editing);
    },
    [bySosa, editing]
  );
  const focused =
    focusedSosa !== null && stops(focusedSosa) ? focusedSosa : null;
  // What the pointer is on comes before where the keyboard stands.
  const pointedSosa = hovered?.sosa ?? heldSosa ?? focused;
  const pointed = pointedSosa === null ? undefined : bySosa.get(pointedSosa);
  const relatedPersonId = pointed?.personId ?? null;
  const note = pointed ? noteOf(pointed.sosa) : null;

  const { kind } = scene;
  const hrefOf = useTreeHref();
  const { minX, minY, width, height } = scene.bounds;
  const tintOf = useTints();
  const [near, setNear] = useState<Near>(NOTHING_NEAR);
  const scales = useMemo(
    () =>
      [...new Set(scene.nodes.map((node) => node.scale))].toSorted(
        (a, b) => a - b
      ),
    [scene]
  );
  const look = (view: CanvasView): void => {
    setNear((before) => nearIn(view, scales, kind, before));
  };
  const controller = useMemo(() => createCanvasController(), []);
  /** Whose chart the view was last fitted to. */
  const fittedRootId = useRef(rootId);
  /**
   * Whose slot was pressed last. Their chart is built next, and the
   * keyboard should stay where it was: on that person, now the root.
   */
  const followedId = useRef<string | null>(null);
  useEffect(() => {
    const followed = followedId.current === rootId;
    followedId.current = null;
    if (followed) {
      svgRef.current
        ?.querySelector<SVGElement>(`[data-sosa="${ROOT_SOSA}"]`)
        ?.focus({ preventScroll: true });
    }
    if (fittedRootId.current !== rootId) {
      // Wherever the view was: the new chart starts afresh.
      fittedRootId.current = rootId;
      controller.start();
    }
  }, [rootId, controller]);

  const home = useMemo(() => homeOf(scene), [scene]);
  /**
   * The same person's chart can change its shape: the edit mode gives
   * every known leaf a place for parents, which moves the root. The view
   * then glides along to keep the root and parents in sight.
   */
  const shownHome = useRef({ home, rootId });
  useEffect(() => {
    const before = shownHome.current;
    shownHome.current = { home, rootId };
    if (
      home &&
      before.home &&
      before.rootId === rootId &&
      !sameRect(before.home, home)
    ) {
      controller.reveal(home);
    }
  }, [home, rootId, controller]);

  // One identity as long as the chart is the same, so pointing at a slot
  // renders only the slots whose emphasis changes.
  const handlers = useMemo<NodeHandlers>(
    () => ({
      onFocusChange: setFocusedSosa,
      onFollow: (personId) => {
        followedId.current = personId;
      },
      onHoverChange: (node) => {
        setHovered(node);
        if (node) {
          // The mouse on another slot: the held one is let go.
          setHeldSosa(null);
        }
      },
      onRest: setHeldSosa,
    }),
    []
  );
  // The arrow keys go by generation, not to the nearest slot on screen.
  const itemMove = useCallback(
    (event: KeyboardEvent, from: string): string | undefined => {
      if (event.ctrlKey || event.metaKey) {
        return undefined;
      }
      const target = targetSlot(kind, event.key, Number(from), stops);
      return target === null ? undefined : String(target);
    },
    [kind, stops]
  );

  const bounds = useMemo(
    () => ({
      bottom: minY + height,
      left: minX,
      right: minX + width,
      top: minY,
    }),
    [minX, minY, width, height]
  );

  return (
    <Canvas
      menuActions={treeSurfaceActions}
      bounds={bounds}
      controller={controller}
      fitMaxZoom={FIT_ZOOM}
      home={home}
      itemMove={itemMove}
      // A chart of another kind starts afresh; another person's chart glides
      // within the same canvas, where every chart has its root at one place.
      key={kind}
      keyStrip
      label={scene.title}
      maxZoom={Math.max(CLOSE_ZOOM, COMFORTABLE / (LETTERS * (scales[0] ?? 1)))}
      onBackgroundPress={() => {
        setHeldSosa(null);
      }}
      onHold={(target) => {
        setHeldSosa(slotOf(target));
        return previewHeld(target);
      }}
      onView={look}
      onZoomedOut={editing ? undefined : showAmongAll}
      overlay={
        note === null ? null : (
          <p className="border-border bg-elevated text-muted-foreground pointer-events-none absolute start-3 top-3 max-w-[calc(100%-1.5rem)] rounded-full border px-3 py-1 text-xs">
            {note}
          </p>
        )
      }
    >
      <svg
        aria-label={scene.title}
        className="absolute block max-w-none"
        onPointerDown={() => {
          // The next press, wherever: the held slot is let go.
          setHeldSosa(null);
        }}
        ref={svgRef}
        style={{
          ...hairStyle(near.hair),
          height,
          left: minX,
          top: minY,
          width,
        }}
        viewBox={`${minX} ${minY} ${width} ${height}`}
      >
        <title>{scene.title}</title>
        <desc>{scene.description}</desc>
        <ChartDefs hair={near.hair} />
        <g
          className="urahn-chart-lines"
          strokeOpacity={kind === "fan" ? GUIDE_OPACITY : undefined}
        >
          {scene.links.map((link) => (
            <path
              className={leaving.links.has(link.id) ? LEAVING : undefined}
              d={link.d}
              data-link={link.id}
              key={link.id}
              style={
                link.scale === undefined ? undefined : scaleStyle(link.scale)
              }
            />
          ))}
        </g>
        {nodes.map((node) => (
          <ChartNode
            detail={detailOf(node, near)}
            editing={editing}
            handlers={handlers}
            href={node.personId === null ? undefined : hrefOf(node.personId)}
            leaving={leaving.nodes.has(node.sosa)}
            key={node.sosa}
            node={node}
            related={isRelated(node, focused, relatedPersonId)}
            tint={node.personId === null ? NO_TINT : tintOf(node.personId)}
          />
        ))}
      </svg>
    </Canvas>
  );
};
