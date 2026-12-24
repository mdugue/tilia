import { HoverCardTrigger } from "@ui-sdk/react/hover-card";
import { useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent, PointerEvent } from "react";

import { createCanvasController } from "../../components/canvas/canvas";
import type { ScreenPoint } from "../../components/canvas/canvas";
import { Canvas, CanvasItem } from "../../components/canvas/canvas-parts";
import { Page } from "../../components/page";
import {
  endPreview,
  personCard,
  previewHeld,
} from "../../components/person-card";
import { openPersonMenu } from "../../components/person-menu";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import type { LensChrome } from "../family/chrome";
import { useFamilyFilter } from "../family/filter";
import { useHits } from "../family/lit";
import { byStem, stemColour, stemsOf } from "../family/stems";
import { straightLine } from "../tree-map/lives";
import { useCarried } from "../tree/carry";
import { LifeCard } from "../tree/life-card";
import {
  showInTree,
  treeSurfaceActions,
  useTreeAhead,
  useTreeHref,
} from "../tree/root";
import { dotNear } from "./layout";
import type { Dot, Everyone } from "./layout";
import { useEveryone } from "./use-everyone";

/** Room around the picture, as a share of its height. */
const HEADROOM = 0.03;
/** From here the picture is close enough to tell one dot from the next. */
const READ_ZOOM = 1.6;
/** A small family is not blown up to fill the frame. */
const FIT_ZOOM = 1.2;
/** A press or the pointer finds the dot this near, in pixels. */
const NEAR = 16;
/** Persons who can be reached with the arrow keys, beside the straight line. */
const LINKS = 150;
/** Half the room around the person in the centre that a move shows. */
const AROUND = 60;

/** Dots as one path: a line of no length with round ends. */
const dotPath = (dots: readonly Dot[]): string =>
  dots.map(({ x, y }) => `M${x.toFixed(1)} ${y.toFixed(1)}h0`).join("");

/** The lines that join the persons of a straight line. */
const threadsOf = (
  threads: Everyone["threads"],
  line: ReadonlySet<string>
): string =>
  threads
    .filter(({ of, to }) => of !== null && line.has(of) && line.has(to))
    .map(({ d }) => d)
    .join("");

/** The dots and lines in the few strokes they are drawn with. */
const strokesOf = (
  { dots, threads }: Everyone,
  line: ReadonlySet<string>,
  hits: ReadonlySet<string> | null,
  stemOf: (personId: string) => number
) => {
  const isLit = ({ personId }: Dot): boolean => hits?.has(personId) ?? true;
  return {
    lit: byStem(dots.filter(isLit), ({ personId }) => stemOf(personId)).map(
      ({ items, stem }) => ({ d: dotPath(items), stem })
    ),
    pale: dotPath(dots.filter((dot) => !isLit(dot))),
    straight: threadsOf(threads, line),
    threads: threads.map(({ d }) => d).join(""),
  };
};

/** One person who can be pressed, focused and rested on. */
const DotLink = ({
  dot,
  href,
  isRoot,
  named,
}: {
  dot: Dot;
  href: string;
  isRoot: boolean;
  /** Under the pointer: the name stands there before the card comes. */
  named: boolean;
}) => {
  const labels = useLabels();
  const { personId, x, y } = dot;
  const name = labels.person(personId);
  const dates = labels.lifespan(personId);
  return (
    <CanvasItem
      aria-current={isRoot ? "true" : undefined}
      aria-label={[name, dates].filter(Boolean).join(", ")}
      className="urahn-dot"
      data-named={named ? "" : undefined}
      data-person-id={personId}
      draggable={false}
      lead={isRoot}
      onClick={endPreview}
      onContextMenu={(event: MouseEvent) => {
        openPersonMenu(personId, event);
      }}
      render={
        <HoverCardTrigger
          controller={personCard}
          href={href}
          payload={personId}
        />
      }
      style={{ left: x, top: y }}
      value={personId}
    >
      {isRoot || named ? <span className="urahn-dot-name">{name}</span> : null}
    </CanvasItem>
  );
};

const EveryoneCanvas = ({
  everyone,
  rootId,
}: {
  everyone: Everyone;
  rootId: string;
}) => {
  const { t } = useTranslation("graph");
  const snapshot = useSnapshot();
  const hits = useHits();
  const { rows } = useFamilyFilter();
  const stems = stemsOf(rows);
  const hrefOf = useTreeHref();
  const { dots, height, width } = everyone;
  const drawing = useRef<SVGSVGElement>(null);
  const controller = useMemo(() => createCanvasController(), []);
  const [pointed, setPointed] = useState<string | null>(null);
  useCarried(drawing, "[data-everyone]");
  const line = useMemo(
    () => straightLine(snapshot, rootId),
    [snapshot, rootId]
  );
  const strokes = useMemo(
    () => strokesOf(everyone, line, hits, stems.of),
    [everyone, line, hits, stems]
  );
  // The ancestors and descendants of the person under the pointer.
  const traced = useMemo(
    () =>
      pointed && pointed !== rootId
        ? threadsOf(everyone.threads, straightLine(snapshot, pointed))
        : "",
    [everyone, pointed, rootId, snapshot]
  );
  const linked = useMemo(() => {
    const found = hits ? [...hits].slice(0, LINKS) : [];
    return new Set([rootId, ...[...line].slice(0, LINKS), ...found]);
  }, [hits, line, rootId]);
  const home = useMemo(() => {
    const root = dots.find(({ personId }) => personId === rootId);
    return root
      ? {
          bottom: root.y + AROUND,
          left: root.x - AROUND,
          right: root.x + AROUND,
          top: root.y - AROUND,
        }
      : undefined;
  }, [dots, rootId]);
  // Another person in the centre: the picture is the same, the view goes there.
  const centred = useRef(rootId);
  useEffect(() => {
    if (centred.current !== rootId && home) {
      centred.current = rootId;
      controller.show(home, READ_ZOOM);
    }
  }, [rootId, home, controller]);

  const nearestTo = (at: ScreenPoint): Dot | null => {
    const box = drawing.current?.getBoundingClientRect();
    if (!box || box.width === 0) {
      return null;
    }
    const scale = box.width / width;
    return dotNear(
      dots,
      { x: (at.x - box.left) / scale, y: (at.y - box.top) / scale },
      NEAR / scale
    );
  };
  const point = (event: PointerEvent): void => {
    if (event.buttons === 0 || event.type === "pointerdown") {
      const dot = nearestTo({ x: event.clientX, y: event.clientY });
      setPointed(dot?.personId ?? null);
    }
  };
  return (
    <Canvas
      bounds={{
        bottom: height,
        left: 0,
        right: width,
        top: -height * HEADROOM,
      }}
      controller={controller}
      description={t("canvas.keyboardHint")}
      fitMaxZoom={FIT_ZOOM}
      home={home}
      homeLabel={t("canvas.home")}
      label={t("all.label", { count: dots.length })}
      maxZoom={4}
      menuActions={treeSurfaceActions}
      minZoom={0.05}
      onHold={(target) => {
        const held =
          pointed &&
          drawing.current?.parentElement?.querySelector(
            `[data-person-id="${pointed}"]`
          );
        return previewHeld(held || target);
      }}
      onWorldPress={(_target, at) => {
        const dot = nearestTo(at);
        if (dot) {
          showInTree(dot.personId);
        }
      }}
      startsWhole
    >
      <svg
        aria-hidden="true"
        className="urahn-everyone"
        onPointerDown={point}
        onPointerLeave={(event) => {
          // Onto the link that stands over the dot: still the same person.
          const to = event.relatedTarget;
          if (!(to instanceof Element && to.closest(".urahn-dot"))) {
            setPointed(null);
          }
        }}
        onPointerMove={point}
        ref={drawing}
        style={{ height, width }}
        viewBox={`0 0 ${width} ${height}`}
      >
        <rect data-ground="" height={height} width={width} />
        <g data-everyone="">
          <path d={strokes.threads} data-stroke="thread" />
          <path
            className="urahn-appear"
            d={strokes.straight}
            data-stroke="line"
            key={rootId}
          />
          {traced ? <path d={traced} data-stroke="traced" /> : null}
          <path d={strokes.pale} data-stroke="pale" />
          {strokes.lit.map(({ d, stem }) => (
            <path
              d={d}
              data-stroke="lit"
              key={stem}
              style={{ stroke: stemColour(stem) }}
            />
          ))}
        </g>
      </svg>
      {dots
        .filter(({ personId }) => linked.has(personId) || personId === pointed)
        .map((dot) => (
          <DotLink
            dot={dot}
            href={hrefOf(dot.personId)}
            isRoot={dot.personId === rootId}
            key={dot.personId}
            named={dot.personId === pointed}
          />
        ))}
    </Canvas>
  );
};

/**
 * Everybody in the project at once, each a dot, joined as in the tree: for
 * seeing how large the family is, how its parts hang together and where
 * those who match a search stand. A press puts a person in the centre.
 */
export const EveryonePage = ({
  chrome,
  rootId,
}: {
  chrome: LensChrome;
  rootId: string;
}) => {
  const { t } = useTranslation("graph");
  const everyone = useEveryone();
  useTreeAhead(rootId);
  return (
    <Page {...chrome} variant="flush">
      <div className="absolute inset-0">
        {everyone ? (
          <EveryoneCanvas everyone={everyone} rootId={rootId} />
        ) : (
          <output className="urahn-late border-border bg-elevated text-muted-foreground absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-full border px-3 py-1 text-xs shadow-sm">
            {t("status.computing")}
          </output>
        )}
        <LifeCard personId={rootId} />
      </div>
    </Page>
  );
};
