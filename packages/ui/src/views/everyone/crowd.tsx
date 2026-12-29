import { memo, useMemo, useState } from "react";
import type { PointerEvent, RefObject } from "react";

import { isIn } from "../../components/canvas/ahead";
import type { ScreenPoint } from "../../components/canvas/canvas";
import { CanvasItem } from "../../components/canvas/canvas-parts";
import { nearestTo } from "../../components/canvas/placement";
import { usePersonLink } from "../../components/person-link";
import { cssVars } from "../../lib/css-token";
import { useSnapshot } from "../../state/app";
import { useHits, usePale } from "../family/lit";
import { PersonBox, tintStyle } from "../family/person-box";
import type { BoxDetail } from "../family/person-size";
import { byTint, useTints } from "../family/tints";
import type { Tint, TintOf } from "../family/tints";
import { straightLine } from "../tree-map/lives";
import { OwnDots, dotPath, useOwnDots } from "../tree/carried-dot";
import { LEAVING } from "../tree/glide";
import { personKey } from "../tree/picture/types";
import { showInTree, useTreeHref } from "../tree/root";
import { CELL, dotKey, HEADROOM } from "./layout";
import type { Dot, Everyone } from "./layout";
import { BOX_SCALE } from "./near";
import type { Seen } from "./near";

/** A press or the pointer finds the dot this near, in pixels. */
const NEAR = 16;
/** Persons who can be reached with the arrow keys, beside the straight line. */
const LINKS = 150;
const NOBODY: ReadonlySet<string> = new Set();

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
  dots: readonly Dot[],
  hits: ReadonlySet<string> | null,
  tintOf: TintOf,
  leaving: ReadonlySet<string>
) => {
  const isLit = ({ personId }: Dot): boolean => hits?.has(personId) ?? true;
  const goes = ({ personId }: Dot): boolean => leaving.has(personKey(personId));
  const inTints = (some: readonly Dot[]) =>
    byTint(some, ({ personId }) => tintOf(personId)).map(({ items, tint }) => ({
      d: dotPath(items),
      tint,
    }));
  const lit = dots.filter(isLit);
  return {
    going: inTints(lit.filter(goes)),
    lit: inTints(lit.filter((dot) => !goes(dot))),
    pale: dotPath(dots.filter((dot) => !isLit(dot))),
  };
};

interface PersonDotProps {
  dot: Dot;
  href: string;
  isRoot: boolean;
}

/** Somebody near enough to be read: the box they have in every tree. */
const PersonNearView = ({
  dot,
  href,
  isRoot,
  leaving,
  detail,
  tint,
}: PersonDotProps & {
  /** The next picture does not have them. */
  leaving: boolean;
  detail: BoxDetail;
  tint: Tint;
}) => {
  const { personId, x, y } = dot;
  const pale = usePale(personId);
  const snapshot = useSnapshot();
  const { dates, link, name, trigger } = usePersonLink(personId, href, isRoot);
  return (
    <CanvasItem
      {...link}
      {...pale}
      className={`urahn-near urahn-card ${leaving ? LEAVING : ""}`}
      data-detail={detail}
      // Whoever flies here flies to their own place.
      data-near={dot.beside === undefined ? personKey(personId) : undefined}
      lead={isRoot}
      render={trigger}
      // Moved there, not laid out there: a place is rounded to whole units of
      // the picture, which are many pixels close up.
      style={{
        ...tintStyle(tint),
        transform: `translate(${x}px, ${y}px) scale(var(--box))`,
      }}
      value={dotKey(dot)}
    >
      <PersonBox
        detail={detail}
        facts={dates}
        name={name}
        personId={personId}
        sex={snapshot.persons.get(personId)?.sex}
      />
    </CanvasItem>
  );
};
const PersonNear = memo(PersonNearView);

/** One person who can be pressed, focused and rested on. */
const DotLinkView = ({
  dot,
  href,
  isRoot,
  named,
}: PersonDotProps & {
  /** Under the pointer: the name stands there before the card comes. */
  named: boolean;
}) => {
  const { personId, x, y } = dot;
  const { link, name, trigger } = usePersonLink(personId, href, isRoot);
  return (
    <CanvasItem
      {...link}
      className="urahn-dot"
      data-enter=""
      data-named={named ? "" : undefined}
      lead={isRoot}
      render={trigger}
      style={{ left: x, top: y }}
      value={dotKey(dot)}
    >
      {isRoot || named ? <span className="urahn-dot-name">{name}</span> : null}
    </CanvasItem>
  );
};
const DotLink = memo(DotLinkView);

/** How much room each person has, for the size of the dots and boxes. */
const ROOM = cssVars({ "--box": BOX_SCALE, "--next": CELL });

/** What the hand does over a crowd, whose persons are no elements each. */
export interface CrowdPointer {
  /** Who is under the pointer. */
  pointed: string | null;
  handlePoint: (event: PointerEvent) => void;
  handleLeave: (event: PointerEvent) => void;
  /** What a finger rests on: the person under it, else what it touched. */
  held: (target: Element) => Element;
  press: (at: ScreenPoint) => void;
}

/** `worldRef` is one unit of the picture large, and stands at its origin. */
export const useCrowdPointer = (
  crowd: Everyone | undefined,
  worldRef: RefObject<HTMLElement | null>
): CrowdPointer => {
  const [pointed, setPointed] = useState<string | null>(null);
  const dotAt = (at: ScreenPoint): Dot | null => {
    const unit = worldRef.current?.getBoundingClientRect();
    if (!(crowd && unit) || unit.width === 0) {
      return null;
    }
    const scale = unit.width;
    return nearestTo(
      [...crowd.dots, ...crowd.beside],
      { x: (at.x - unit.left) / scale, y: (at.y - unit.top) / scale },
      NEAR / scale
    );
  };
  return {
    held: (target) =>
      (crowd &&
        pointed &&
        worldRef.current?.querySelector(`[data-person-id="${pointed}"]`)) ||
      target,
    handleLeave: (event) => {
      // Onto the link that stands over the dot: still the same person.
      const to = event.relatedTarget;
      if (!(to instanceof Element && to.closest("[data-person-id]"))) {
        setPointed(null);
      }
    },
    handlePoint: (event) => {
      if (event.buttons === 0 || event.type === "pointerdown") {
        const dot = dotAt({ x: event.clientX, y: event.clientY });
        setPointed(dot?.personId ?? null);
      }
    },
    pointed,
    press: (at) => {
      const dot = dotAt(at);
      if (dot) {
        showInTree(dot.personId);
      }
    },
  };
};

/**
 * Everybody at once: from afar each is a dot of a few strokes, and only who
 * is near enough for a box, or has to be reached, is an element.
 */
export const Crowd = ({
  crowd,
  leaving,
  pointer,
  rootId,
  seen,
}: {
  crowd: Everyone;
  /** The keys of those the next picture does not have. */
  leaving: ReadonlySet<string>;
  pointer: CrowdPointer;
  rootId: string | null;
  seen: Seen | null;
}) => {
  const snapshot = useSnapshot();
  const hits = useHits();
  const tintOf = useTints();
  const hrefOf = useTreeHref();
  const { beside, dots, height, width } = crowd;
  const { pointed } = pointer;
  const goes = leaving.size > 0;
  const line = useMemo(
    () => (rootId ? straightLine(snapshot, rootId) : NOBODY),
    [snapshot, rootId]
  );
  const isOwn = useOwnDots(dots);
  // Their own place first: that is where somebody is looked for.
  const places = useMemo(() => [...dots, ...beside], [dots, beside]);
  const strokes = useMemo(
    () =>
      strokesOf(
        [...dots.filter((dot) => !isOwn(dot)), ...beside],
        hits,
        tintOf,
        leaving
      ),
    [beside, dots, hits, isOwn, tintOf, leaving]
  );
  // Apart from the dots, which change with every year that is played.
  const threads = useMemo(
    () => crowd.threads.map(({ d }) => d).join(""),
    [crowd]
  );
  const straight = useMemo(() => threadsOf(crowd.threads, line), [crowd, line]);
  // The ancestors and descendants of the person under the pointer.
  const traced = useMemo(
    () =>
      pointed && pointed !== rootId
        ? threadsOf(crowd.threads, straightLine(snapshot, pointed))
        : "",
    [crowd, pointed, rootId, snapshot]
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
  // Who has a box: as many as the window holds, however large the family.
  const near = useMemo(() => {
    const box = seen?.box;
    return box ? places.filter((dot) => isIn(dot, box)) : [];
  }, [places, seen]);
  const boxes = useMemo(
    () => new Set(near.map(({ personId }) => personId)),
    [near]
  );
  const links = goes
    ? []
    : places.filter(
        ({ personId }) =>
          !boxes.has(personId) && (linked.has(personId) || personId === pointed)
      );
  return (
    <div className="urahn-everyone" style={ROOM}>
      <svg
        aria-hidden="true"
        onPointerDown={pointer.handlePoint}
        onPointerLeave={pointer.handleLeave}
        onPointerMove={pointer.handlePoint}
        style={{ height, width }}
        viewBox={`0 0 ${width} ${height}`}
      >
        <rect
          data-ground=""
          height={height * (1 + HEADROOM)}
          width={width}
          y={-height * HEADROOM}
        />
        <g className={goes ? LEAVING : undefined} data-enter="">
          <path d={threads} data-scene="lines" data-stroke="thread" />
          <path
            className="urahn-appear"
            d={straight}
            data-stroke="line"
            key={rootId}
          />
          {traced ? <path d={traced} data-stroke="traced" /> : null}
          <path d={strokes.pale} data-stroke="pale" />
          {strokes.going.map(({ d, tint }) => (
            <path d={d} data-stroke="lit" key={tint} style={{ stroke: tint }} />
          ))}
        </g>
        <g data-enter="">
          {strokes.lit.map(({ d, tint }) => (
            <path d={d} data-stroke="lit" key={tint} style={{ stroke: tint }} />
          ))}
          <OwnDots
            dots={dots.filter((dot) => isOwn(dot) && !boxes.has(dot.personId))}
            isPale={({ personId }) => hits !== null && !hits.has(personId)}
            leaving={({ personId }) => leaving.has(personKey(personId))}
            tintOf={tintOf}
          />
        </g>
      </svg>
      {near.map((dot) => (
        <PersonNear
          dot={dot}
          href={hrefOf(dot.personId)}
          isRoot={dot.personId === rootId}
          key={dotKey(dot)}
          leaving={leaving.has(personKey(dot.personId))}
          detail={seen?.detail ?? "called"}
          tint={tintOf(dot.personId)}
        />
      ))}
      {links.map((dot) => (
        <DotLink
          dot={dot}
          href={hrefOf(dot.personId)}
          isRoot={dot.personId === rootId}
          key={dotKey(dot)}
          named={dot.personId === pointed}
        />
      ))}
    </div>
  );
};
