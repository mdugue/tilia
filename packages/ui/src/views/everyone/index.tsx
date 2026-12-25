import { HoverCardTrigger } from "@ui-sdk/react/hover-card";
import { useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent, PointerEvent } from "react";

import { createCanvasController } from "../../components/canvas/canvas";
import type { ScreenPoint } from "../../components/canvas/canvas";
import { Canvas, CanvasItem } from "../../components/canvas/canvas-parts";
import { Page } from "../../components/page";
import { PersonAvatar } from "../../components/person-avatar";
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
import { useHits, usePale } from "../family/lit";
import { byStem, stemColour, stemsOf } from "../family/stems";
import { straightLine } from "../tree-map/lives";
import { CarriedDot } from "../tree/carried-dot";
import { useArriving, useCarried } from "../tree/carry";
import { LifeCard } from "../tree/life-card";
import {
  showInTree,
  treeSurfaceActions,
  useTreeAhead,
  useTreeAround,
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
const NOBODY: ReadonlySet<string> = new Set();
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

/** One person of a small family: their face, and the name under it. */
const FaceLink = ({
  dot: { personId, x, y },
  href,
  isRoot,
  stem,
}: {
  dot: Dot;
  href: string;
  isRoot: boolean;
  /** The colour of their surname, around the face. */
  stem: number;
}) => {
  const labels = useLabels();
  const pale = usePale(personId);
  const name = labels.person(personId);
  const dates = labels.lifespan(personId);
  return (
    <CanvasItem
      {...pale}
      aria-current={isRoot ? "true" : undefined}
      aria-label={[name, dates].filter(Boolean).join(", ")}
      className="urahn-face"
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
      <span
        className="urahn-face-ring"
        style={{ borderColor: stemColour(stem) }}
      >
        <PersonAvatar personId={personId} size="md" />
      </span>
      <span className="urahn-face-name">{name}</span>
    </CanvasItem>
  );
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
  rootId: string | null;
}) => {
  const { t } = useTranslation("graph");
  const snapshot = useSnapshot();
  const hits = useHits();
  const { rows } = useFamilyFilter();
  const stems = stemsOf(rows);
  const hrefOf = useTreeHref();
  const treeOf = useTreeAround();
  const { dots, height, named, width } = everyone;
  const drawing = useRef<SVGSVGElement>(null);
  const controller = useMemo(() => createCanvasController(), []);
  const [pointed, setPointed] = useState<string | null>(null);
  const arriving = useArriving();
  useCarried(drawing, "[data-everyone]");
  const line = useMemo(
    () => (rootId ? straightLine(snapshot, rootId) : NOBODY),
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
    // While nobody is chosen or found, the first ones: the keyboard needs a
    // way in.
    const first =
      rootId || hits
        ? []
        : dots.slice(0, LINKS).map(({ personId }) => personId);
    return new Set([
      ...(rootId ? [rootId] : first),
      ...[...line].slice(0, LINKS),
      ...found,
    ]);
  }, [dots, hits, line, rootId]);
  const home = useMemo(() => {
    // While nobody is chosen, a tree by face and name is read from its top.
    const [first] = dots;
    const lead = rootId
      ? dots.find(({ personId }) => personId === rootId)
      : named && first;
    return lead
      ? {
          bottom: lead.y + AROUND,
          left: lead.x - AROUND,
          right: lead.x + AROUND,
          top: lead.y - AROUND,
        }
      : undefined;
  }, [dots, named, rootId]);
  // Another person in the centre: the picture is the same, the view goes there.
  const centred = useRef(rootId);
  useEffect(() => {
    if (centred.current !== rootId) {
      centred.current = rootId;
      if (rootId && home) {
        controller.show(home, named ? 1 : READ_ZOOM);
      } else {
        controller.fit();
      }
    }
  }, [rootId, home, named, controller]);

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
      homeLabel={rootId ? t("canvas.home") : undefined}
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
        if (dot && !named) {
          showInTree(dot.personId);
        }
      }}
      startsWhole={!named}
    >
      <svg
        aria-hidden="true"
        className="urahn-everyone"
        data-faces={named ? "" : undefined}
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
          {named ? null : (
            <>
              <path d={strokes.pale} data-stroke="pale" />
              {strokes.lit.map(({ d, stem }) => (
                <path
                  d={d}
                  data-stroke="lit"
                  key={stem}
                  style={{ stroke: stemColour(stem) }}
                />
              ))}
            </>
          )}
        </g>
        {named
          ? null
          : dots
              .filter(({ personId }) => arriving.has(personId))
              .map(({ personId, x, y }) => (
                <CarriedDot key={personId} personId={personId} x={x} y={y} />
              ))}
      </svg>
      {named
        ? dots.map((dot) => (
            <FaceLink
              dot={dot}
              href={treeOf(dot.personId)}
              isRoot={dot.personId === rootId}
              key={dot.personId}
              stem={stems.of(dot.personId)}
            />
          ))
        : null}
      {(named ? [] : dots)
        .filter(({ personId }) => linked.has(personId) || personId === pointed)
        .map((dot) => (
          <DotLink
            dot={dot}
            // A dot first says who it is; pressed again, it opens their tree.
            href={
              dot.personId === rootId
                ? treeOf(dot.personId)
                : hrefOf(dot.personId)
            }
            isRoot={dot.personId === rootId}
            key={dot.personId}
            named={dot.personId === pointed}
          />
        ))}
    </Canvas>
  );
};

/**
 * Everybody in the project at once, joined as in the tree: for seeing how
 * large the family is, how its parts hang together and where those who match
 * a search stand. In a small family each has a face and a name, and a press
 * opens their tree; in a large one each is a dot, and a press marks them.
 */
export const EveryonePage = ({
  chrome,
  rootId,
}: {
  chrome: LensChrome;
  rootId: string | null;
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
