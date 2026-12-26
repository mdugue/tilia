import { memo, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, PointerEvent } from "react";

import { isIn } from "../../components/canvas/ahead";
import { createCanvasController } from "../../components/canvas/canvas";
import type { CanvasView, ScreenPoint } from "../../components/canvas/canvas";
import { Canvas, CanvasItem } from "../../components/canvas/canvas-parts";
import { Page } from "../../components/page";
import { PersonAvatar } from "../../components/person-avatar";
import { previewHeld } from "../../components/person-card";
import { usePersonLink } from "../../components/person-link";
import { useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import type { LensChrome } from "../family/chrome";
import { useHits, usePale } from "../family/lit";
import { PersonBox, tintStyle } from "../family/person-box";
import { byTint, useTints } from "../family/tints";
import type { Tint, TintOf } from "../family/tints";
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
import { CHOSEN, CLOSEST, FITTING, seenIn } from "./near";
import type { Nearness, Seen } from "./near";
import { useEveryone } from "./use-everyone";

/** Room around the picture, as a share of its height. */
const HEADROOM = 0.03;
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

/** The dots in the few strokes they are drawn with. */
const strokesOf = (
  { dots }: Everyone,
  hits: ReadonlySet<string> | null,
  tintOf: TintOf
) => {
  const isLit = ({ personId }: Dot): boolean => hits?.has(personId) ?? true;
  return {
    lit: byTint(dots.filter(isLit), ({ personId }) => tintOf(personId)).map(
      ({ items, tint }) => ({ d: dotPath(items), tint })
    ),
    pale: dotPath(dots.filter((dot) => !isLit(dot))),
  };
};

interface PersonDotProps {
  dot: Dot;
  href: string;
  isRoot: boolean;
}

/** One person who is near enough to be seen: a face, then a name under it. */
const PersonNearView = ({
  dot: { personId, x, y },
  href,
  isRoot,
  nearness,
  tint,
}: PersonDotProps & {
  nearness: Nearness;
  /** Their colour, around the face. */
  tint: Tint;
}) => {
  const pale = usePale(personId);
  const snapshot = useSnapshot();
  const { called, dates, link, name, trigger } = usePersonLink(
    personId,
    href,
    isRoot
  );
  return (
    <CanvasItem
      {...link}
      {...pale}
      className={nearness === "box" ? "urahn-near urahn-card" : "urahn-near"}
      lead={isRoot}
      render={trigger}
      // Moved there, not laid out there: a place is rounded to whole units of
      // the picture, which are many pixels close up.
      style={{
        ...tintStyle(tint),
        transform: `translate(${x}px, ${y}px) scale(calc(1 / var(--canvas-zoom)))`,
      }}
      value={personId}
    >
      {nearness === "box" ? (
        <PersonBox
          facts={dates}
          name={name}
          personId={personId}
          sex={snapshot.persons.get(personId)?.sex}
        />
      ) : (
        <PersonAvatar className="urahn-near-face" personId={personId} />
      )}
      {nearness === "first-name" || nearness === "name" ? (
        <span
          className="urahn-near-name"
          data-whole={nearness === "name" || undefined}
        >
          <span>{nearness === "name" ? name : called}</span>
          {nearness === "name" && dates ? <small>{dates}</small> : null}
        </span>
      ) : null}
    </CanvasItem>
  );
};
const PersonNear = memo(PersonNearView);

/** One person who can be pressed, focused and rested on. */
const DotLinkView = ({
  dot: { personId, x, y },
  href,
  isRoot,
  named,
}: PersonDotProps & {
  /** Under the pointer: the name stands there before the card comes. */
  named: boolean;
}) => {
  const { link, name, trigger } = usePersonLink(personId, href, isRoot);
  return (
    <CanvasItem
      {...link}
      className="urahn-dot"
      data-named={named ? "" : undefined}
      lead={isRoot}
      render={trigger}
      style={{ left: x, top: y }}
      value={personId}
    >
      {isRoot || named ? <span className="urahn-dot-name">{name}</span> : null}
    </CanvasItem>
  );
};
const DotLink = memo(DotLinkView);

/** How much room each person has, for the size of the faces and names. */
const roomStyle = ({
  person: { next, width },
  small,
}: Everyone): CSSProperties =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- React's style type knows no custom properties
  ({
    // Where the persons are dots, the lines are as fine.
    "--line": small ? "1.5px" : "0.5px",
    "--next": next,
    "--wide": width / next,
  }) as CSSProperties;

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
  const tintOf = useTints();
  const hrefOf = useTreeHref();
  const treeOf = useTreeAround();
  const { dots, height, person, small, width } = everyone;
  const drawing = useRef<SVGSVGElement>(null);
  const controller = useMemo(() => createCanvasController(), []);
  const [pointed, setPointed] = useState<string | null>(null);
  const [seen, setSeen] = useState<Seen | null>(null);
  const arriving = useArriving();
  useCarried(drawing, "[data-everyone]");
  const line = useMemo(
    () => (rootId ? straightLine(snapshot, rootId) : NOBODY),
    [snapshot, rootId]
  );
  const strokes = useMemo(
    () => strokesOf(everyone, hits, tintOf),
    [everyone, hits, tintOf]
  );
  // Apart from the dots, which change with every year that is played.
  const threads = useMemo(
    () => everyone.threads.map(({ d }) => d).join(""),
    [everyone]
  );
  const straight = useMemo(
    () => threadsOf(everyone.threads, line),
    [everyone, line]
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
      : small && first;
    return lead
      ? {
          bottom: lead.y + AROUND,
          left: lead.x - AROUND,
          right: lead.x + AROUND,
          top: lead.y - AROUND,
        }
      : undefined;
  }, [dots, rootId, small]);
  // Another person in the centre: the picture is the same, the view goes there.
  const centred = useRef(rootId);
  useEffect(() => {
    if (centred.current !== rootId) {
      centred.current = rootId;
      if (rootId && home) {
        controller.show(home, small ? 1 : CHOSEN / person.next);
      } else {
        controller.fit();
      }
    }
  }, [rootId, home, small, person, controller]);

  // Who has a face: as many as the window holds, however large the family.
  const near = useMemo(() => {
    const box = seen?.box;
    return box ? dots.filter((dot) => isIn(dot, box)) : [];
  }, [dots, seen]);
  const faces = useMemo(
    () => new Set(near.map(({ personId }) => personId)),
    [near]
  );
  const look = (view: CanvasView): void => {
    setSeen((before) => seenIn(view, person.next, before));
  };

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
      fitMaxZoom={FITTING / person.next}
      home={home}
      homeLabel={rootId ? t("canvas.home") : undefined}
      label={t("all.label", { count: dots.length })}
      maxZoom={CLOSEST / person.next}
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
      onView={look}
      // Among everybody they are seen from afar first: that is where the
      // way out of their own tree leads.
      startsWhole={!small || rootId !== null}
    >
      <div className="urahn-everyone" style={roomStyle(everyone)}>
        <svg
          aria-hidden="true"
          onPointerDown={point}
          onPointerLeave={(event) => {
            // Onto the link that stands over the dot: still the same person.
            const to = event.relatedTarget;
            if (!(to instanceof Element && to.closest("[data-person-id]"))) {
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
            <path d={threads} data-stroke="thread" />
            <path
              className="urahn-appear"
              d={straight}
              data-stroke="line"
              key={rootId}
            />
            {traced ? <path d={traced} data-stroke="traced" /> : null}
            <path d={strokes.pale} data-stroke="pale" />
            {strokes.lit.map(({ d, tint }) => (
              <path
                d={d}
                data-stroke="lit"
                key={tint}
                style={{ stroke: tint }}
              />
            ))}
          </g>
          {dots
            .filter(
              ({ personId }) => arriving.has(personId) && !faces.has(personId)
            )
            .map(({ personId, x, y }) => (
              <CarriedDot key={personId} personId={personId} x={x} y={y} />
            ))}
        </svg>
        {near.map((dot) => (
          <PersonNear
            dot={dot}
            href={treeOf(dot.personId)}
            isRoot={dot.personId === rootId}
            key={dot.personId}
            nearness={seen?.nearness ?? "face"}
            tint={tintOf(dot.personId)}
          />
        ))}
        {dots
          .filter(
            ({ personId }) =>
              !faces.has(personId) &&
              (linked.has(personId) || personId === pointed)
          )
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
      </div>
    </Canvas>
  );
};

/**
 * Everybody in the project at once, joined as in the tree: for seeing how
 * large the family is, how its parts hang together and where those who match
 * a search stand. From afar each is a dot, and a press marks them; closer
 * there are faces, then names, and a press opens their tree (`near.ts`).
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
