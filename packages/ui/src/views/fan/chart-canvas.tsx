import type { Sex } from "@tilia/core";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

import { createCanvasController } from "../../components/canvas/canvas";
import { Canvas } from "../../components/canvas/canvas-parts";
import { moveSlot } from "./layout";
import type { SlotMove } from "./layout";
import { HATCH_VARIANTS } from "./scene/types";
import type { ChartScene, SceneNode, SceneText } from "./scene/types";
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
} from "./svg/render";

const ID_PREFIX = "tilia-chart-";
const MIN_ZOOM = 0.1;
const MAX_ZOOM = 8;
const FIT_PADDING = 12;
const DASH = "4 3";

const SEX_CLASS: Record<Sex, string> = {
  F: "fill-sex-f/15 stroke-sex-f",
  M: "fill-sex-m/15 stroke-sex-m",
  U: "fill-sex-u/15 stroke-sex-u",
  X: "fill-sex-x/15 stroke-sex-x",
};

type Emphasis = "selected" | "focused" | "related";

const EMPHASIS_CLASS: Record<Emphasis, string> = {
  focused: "fill-none stroke-ring stroke-[3]",
  related: "fill-primary/15 stroke-primary stroke-2",
  selected: "fill-primary/10 stroke-primary stroke-[3]",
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

const ChartText = ({ text }: { text: SceneText }) => {
  const className = [
    text.muted ? "fill-muted-foreground" : "fill-foreground",
    text.bold ? "font-semibold" : "",
  ].join(" ");
  if (text.kind === "path") {
    return (
      <text className={className} fontSize={text.fontSize} textAnchor="middle">
        <textPath href={`#${ID_PREFIX}${text.id}`} startOffset="50%">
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
      {text.text}
    </text>
  );
};

const ChartDefs = ({ nodes }: { nodes: SceneNode[] }) => (
  <defs>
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
      <path className={SEX_CLASS[node.sex]} d={node.d} />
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
}: ChartNodeProps) => (
  <g
    aria-label={node.label}
    aria-pressed={node.personId === null ? undefined : selected}
    className="cursor-pointer outline-none"
    data-sosa={node.sosa}
    onBlur={() => {
      handlers.onFocusChange(null);
    }}
    onClick={() => {
      handlers.onActivate(node);
    }}
    onFocus={() => {
      handlers.onFocusChange(node.sosa);
    }}
    onKeyDown={(event) => {
      handlers.onKeyDown(event, node);
    }}
    onPointerEnter={() => {
      handlers.onHoverChange(node.personId);
    }}
    onPointerLeave={() => {
      handlers.onHoverChange(null);
    }}
    // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- SVG has no button element
    role="button"
    tabIndex={tabbable ? 0 : -1}
  >
    <NodeShape node={node} />
    {emphasis ? <path className={EMPHASIS_CLASS[emphasis]} d={node.d} /> : null}
    <g className="pointer-events-none">
      {node.texts.map((text) => (
        <ChartText key={text.id} text={text} />
      ))}
      {node.badge ? <NodeBadge badge={node.badge} /> : null}
    </g>
  </g>
);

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
  const controller = useMemo(() => createCanvasController(), []);
  const bounds = useMemo(
    () => ({ bottom: height, left: 0, right: width, top: 0 }),
    [width, height]
  );
  // A chart of another size (more generations, another angle) starts fitted.
  useLayoutEffect(() => {
    if (width > 0 && height > 0) {
      controller.fit();
    }
  }, [controller, width, height]);

  return (
    <Canvas
      bounds={bounds}
      controller={controller}
      fitMaxZoom={MAX_ZOOM}
      fitPadding={FIT_PADDING}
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
