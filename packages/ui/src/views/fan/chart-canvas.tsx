import type { Sex } from "@tilia/core";
import { HoverCardTrigger } from "@ui-sdk/react/hover-card";
import { useMemo, useRef, useState } from "react";
import type { ComponentProps, KeyboardEvent } from "react";

import { Canvas } from "../../components/canvas/canvas-parts";
import { faceOf } from "../../components/person-avatar";
import { personCard } from "../../components/person-card";
import { openPersonMenu } from "../../components/person-menu";
import { SEX_TONE } from "../../components/person-text";
import { useSnapshot } from "../../state/app";
import { treeSurfaceActions } from "../tree/root";
import { moveSlot } from "./layout";
import type { SlotMove } from "./layout";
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
import { HATCH_VARIANTS } from "./scene/types";
import type {
  ChartScene,
  SceneAvatar,
  SceneNode,
  SceneText,
} from "./scene/types";

const ID_PREFIX = "tilia-chart-";
const MIN_ZOOM = 0.1;
const MAX_ZOOM = 8;
const DASH = "4 3";

const AVATAR_CLIP = `${ID_PREFIX}avatar`;
const INITIALS_SCALE = 0.4;
const INITIALS_SHIFT = 0.14;
const HALF = 2;
const ROOT_SOSA = 1;

type Emphasis = "selected" | "focused" | "related";

const EMPHASIS_CLASS: Record<Emphasis, string> = {
  focused: "fill-none stroke-ring stroke-[3]",
  related: "fill-accent/10 stroke-accent/60",
  selected: "fill-none stroke-accent stroke-2",
};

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

/** Slot an arrow key leads to; `null` when the key does not navigate. */
const targetSlot = (
  kind: ChartScene["kind"],
  key: string,
  sosa: number,
  exists: (sosa: number) => boolean
): number | null => {
  if (key === "Home") {
    return 1;
  }
  const move = KEY_MOVES[kind][key];
  return move ? moveSlot(sosa, move, exists) : null;
};

/** The dot of `SexDot`, drawn as a glyph in front of the dates. */
const SexGlyph = ({ sex }: { sex: Sex }) => (
  <tspan className={`fill-current ${SEX_TONE[sex]}`} fontSize="0.7em">
    {"● "}
  </tspan>
);

const ChartText = ({ text, sex }: { text: SceneText; sex: Sex | null }) => {
  const dot = text.dot && sex !== null ? <SexGlyph sex={sex} /> : null;
  const className = [
    text.muted ? "fill-muted-foreground" : "fill-foreground",
    text.bold ? "font-semibold" : "",
  ].join(" ");
  if (text.kind === "path") {
    return (
      <text className={className} fontSize={text.fontSize} textAnchor="middle">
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

const ChartDefs = ({ nodes }: { nodes: SceneNode[] }) => (
  <defs>
    <clipPath clipPathUnits="objectBoundingBox" id={AVATAR_CLIP}>
      <circle cx={0.5} cy={0.5} r={0.5} />
    </clipPath>
    {Array.from({ length: HATCH_VARIANTS }, (_unused, variant) => (
      <pattern
        height={HATCH_SIZE}
        id={`${ID_PREFIX}hatch-${variant}`}
        key={variant}
        patternTransform={`rotate(${hatchRotation(variant)})`}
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
    {nodes.flatMap((node) =>
      node.texts.map((text) =>
        text.kind === "path" ? (
          <path d={text.path} id={`${ID_PREFIX}${text.id}`} key={text.id} />
        ) : null
      )
    )}
  </defs>
);

/** A slot is a card like a tree node; the root carries the accent. */
const NodeShape = ({ node }: { node: SceneNode }) => {
  if (node.sex === null) {
    return (
      <path
        className="stroke-input fill-transparent"
        d={node.d}
        strokeDasharray={DASH}
      />
    );
  }
  return (
    <>
      <path
        className={
          node.sosa === ROOT_SOSA
            ? "fill-accent-soft stroke-accent"
            : "fill-elevated stroke-border"
        }
        d={node.d}
      />
      {node.implexGroup === null ? null : (
        <path
          className="stroke-warning stroke-[1.5]"
          d={node.d}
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
  const { portrait, initials } = faceOf(snapshot, personId);
  const { x, y, size } = avatar;
  if (portrait) {
    return (
      <image
        clipPath={`url(#${AVATAR_CLIP})`}
        height={size}
        href={portrait}
        preserveAspectRatio="xMidYMid slice"
        width={size}
        x={x}
        y={y}
      />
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

const NodeBadge = ({ badge }: { badge: NonNullable<SceneNode["badge"]> }) => (
  <>
    <circle
      className="fill-warning"
      cx={badge.x}
      cy={badge.y}
      r={BADGE_RADIUS}
    />
    <text
      className="fill-background font-semibold"
      fontSize={BADGE_FONT}
      textAnchor="middle"
      x={badge.x}
      y={badge.y + BADGE_TEXT_SHIFT}
    >
      {badge.text}
    </text>
  </>
);

interface NodeHandlers {
  onActivate: (node: SceneNode) => void;
  onKeyDown: (event: KeyboardEvent<SVGGElement>, node: SceneNode) => void;
  onFocusChange: (sosa: number | null) => void;
  onHoverChange: (personId: string | null) => void;
}

interface ChartNodeProps {
  node: SceneNode;
  tabbable: boolean;
  selected: boolean;
  emphasis: Emphasis | null;
  handlers: NodeHandlers;
}

const ChartNode = ({
  node,
  tabbable,
  selected,
  emphasis,
  handlers,
}: ChartNodeProps) => {
  const slot: ComponentProps<"g"> = {
    "aria-label": node.label,
    "aria-pressed": node.personId === null ? undefined : selected,
    className: "cursor-pointer outline-none",
    onBlur: () => {
      handlers.onFocusChange(null);
    },
    onClick: () => {
      handlers.onActivate(node);
    },
    onContextMenu: (event) => {
      if (node.personId !== null) {
        openPersonMenu(node.personId, event);
      }
    },
    onFocus: () => {
      handlers.onFocusChange(node.sosa);
    },
    onKeyDown: (event) => {
      handlers.onKeyDown(event, node);
    },
    onPointerEnter: () => {
      handlers.onHoverChange(node.personId);
    },
    onPointerLeave: () => {
      handlers.onHoverChange(null);
    },
    role: "button",
    tabIndex: tabbable ? 0 : -1,
  };
  const content = (
    <>
      <NodeShape node={node} />
      {emphasis ? (
        <path className={EMPHASIS_CLASS[emphasis]} d={node.d} />
      ) : null}
      <g className="pointer-events-none">
        {node.avatar && node.personId !== null ? (
          <NodeAvatar avatar={node.avatar} personId={node.personId} />
        ) : null}
        {node.texts.map((text) => (
          <ChartText key={text.id} sex={node.sex} text={text} />
        ))}
        {node.badge ? <NodeBadge badge={node.badge} /> : null}
      </g>
    </>
  );
  if (node.personId === null) {
    return (
      <g data-sosa={node.sosa} {...slot}>
        {content}
      </g>
    );
  }
  // Resting on a person shows the preview every person link has.
  return (
    <HoverCardTrigger
      controller={personCard}
      payload={node.personId}
      render={<g data-sosa={node.sosa} {...slot} />}
    >
      {content}
    </HoverCardTrigger>
  );
};

interface EmphasisState {
  selectedSosa: number | null;
  focusedSosa: number | null;
  relatedPersonId: string | null;
}

const emphasisOf = (node: SceneNode, state: EmphasisState): Emphasis | null => {
  if (node.sosa === state.focusedSosa) {
    return "focused";
  }
  if (node.sosa === state.selectedSosa) {
    return "selected";
  }
  const related =
    node.personId !== null && node.personId === state.relatedPersonId;
  return related ? "related" : null;
};

interface ChartCanvasProps {
  scene: ChartScene;
  selectedSosa: number | null;
  /** Click, Enter or Space on a slot (a person or an empty "add" slot). */
  onActivate: (node: SceneNode) => void;
}

/**
 * Interactive rendering of a chart scene. One slot is in the tab order
 * (roving tabindex); arrow keys move between child, parent and neighbour
 * slots. Hovering or focusing a person marks all of its occurrences. The
 * chart sits on the shared canvas: it starts fitted and pans and zooms.
 */
export const ChartCanvas = ({
  scene,
  selectedSosa,
  onActivate,
}: ChartCanvasProps) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [activeSosa, setActiveSosa] = useState(1);
  const [focusedSosa, setFocusedSosa] = useState<number | null>(null);
  const [hoverPersonId, setHoverPersonId] = useState<string | null>(null);
  const nodes = useMemo(() => paintOrder(scene.nodes), [scene]);
  const bySosa = useMemo(
    () => new Map(scene.nodes.map((node) => [node.sosa, node])),
    [scene]
  );
  const tabbableSosa = bySosa.has(activeSosa) ? activeSosa : 1;
  const focusedPersonId =
    focusedSosa === null ? null : (bySosa.get(focusedSosa)?.personId ?? null);
  const emphasisState: EmphasisState = {
    focusedSosa,
    relatedPersonId: hoverPersonId ?? focusedPersonId,
    selectedSosa,
  };

  const handlers: NodeHandlers = {
    onActivate: (node) => {
      setActiveSosa(node.sosa);
      onActivate(node);
    },
    onFocusChange: setFocusedSosa,
    onHoverChange: setHoverPersonId,
    onKeyDown: (event, node) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onActivate(node);
        return;
      }
      const target = targetSlot(scene.kind, event.key, node.sosa, (sosa) =>
        bySosa.has(sosa)
      );
      if (target === null) {
        return;
      }
      event.preventDefault();
      setActiveSosa(target);
      svgRef.current
        ?.querySelector<SVGGElement>(`[data-sosa="${target}"]`)
        ?.focus();
    },
  };

  const { minX, minY, width, height } = scene.bounds;
  const bounds = useMemo(
    () => ({ bottom: height, left: 0, right: width, top: 0 }),
    [width, height]
  );

  return (
    <Canvas
      menuActions={treeSurfaceActions}
      bounds={bounds}
      fitMaxZoom={MAX_ZOOM}
      // A chart of another size (more generations) starts fitted.
      key={`${width}x${height}`}
      label={scene.title}
      maxZoom={MAX_ZOOM}
      minZoom={MIN_ZOOM}
    >
      <svg
        aria-label={scene.title}
        className="block max-w-none"
        ref={svgRef}
        style={{ height, width }}
        viewBox={`${minX} ${minY} ${width} ${height}`}
      >
        <title>{scene.title}</title>
        <desc>{scene.description}</desc>
        <ChartDefs nodes={scene.nodes} />
        <g
          className="stroke-input fill-none"
          strokeOpacity={scene.kind === "fan" ? GUIDE_OPACITY : undefined}
        >
          {scene.links.map((link) => (
            <path d={link.d} key={link.id} />
          ))}
        </g>
        {nodes.map((node) => (
          <ChartNode
            emphasis={emphasisOf(node, emphasisState)}
            handlers={handlers}
            key={node.sosa}
            node={node}
            selected={node.sosa === selectedSosa}
            tabbable={node.sosa === tabbableSosa}
          />
        ))}
      </svg>
    </Canvas>
  );
};
