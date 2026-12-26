import type { CanvasRect } from "@ui-sdk/core";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";

import {
  createCanvasController,
  prefersReducedMotion,
} from "../../../components/canvas/canvas";
import type {
  CanvasView,
  ScreenPoint,
} from "../../../components/canvas/canvas";
import { Canvas } from "../../../components/canvas/canvas-parts";
import { previewHeld } from "../../../components/person-card";
import { Crowd, useCrowdPointer } from "../../everyone/crowd";
import { chosenZoom, seenIn } from "../../everyone/near";
import type { Seen } from "../../everyone/near";
import { OPENING } from "../../family/person-size";
import { useTints } from "../../family/tints";
import { BentDefs } from "../../fan/bent-card";
import { useCarried } from "../carry";
import { LEAVING, useStaged } from "../glide";
import { treeSurfaceActions, useTreeHref } from "../root";
import { detailOf, NOTHING_NEAR, nearIn } from "./detail";
import type { Detail, Near } from "./detail";
import { Lines } from "./lines";
import { goneFrom, isRebuilt } from "./motion";
import { PersonPartView } from "./person-part";
import { letGo, setPointed, usePointed } from "./pointed";
import { PartShell } from "./shell";
import { isPerson, personKey } from "./types";
import type { PersonPart, TreePicture } from "./types";
import { usePictureMotion } from "./use-motion";

const NONE: ReadonlySet<string> = new Set();
interface Guest {
  part: PersonPart;
  detail: Detail;
}

const NOBODY: readonly Guest[] = [];
/** So many persons are seen to change from a box to a dot or a bent card. */
const GUESTS = 150;

const hairStyle = (hair: number): CSSProperties =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- React's style type knows no custom properties
  ({ "--hair": `${hair}px` }) as CSSProperties;

/** What the pointed part says beyond its person: its number, what it is. */
const PointedNote = ({
  noteOf,
  shown,
}: {
  noteOf: (key: string) => string | null;
  shown: ReadonlySet<string>;
}) => {
  const pointed = usePointed(shown);
  const note = pointed === null ? null : noteOf(pointed);
  return note === null ? null : (
    <p className="border-border bg-elevated text-muted-foreground pointer-events-none absolute start-3 top-3 max-w-[calc(100%-1.5rem)] rounded-full border px-3 py-1 text-xs">
      {note}
    </p>
  );
};

/** What belongs to one arrangement alone goes with the first who leave. */
const Around = ({
  leaving,
  children,
}: {
  leaving: boolean;
  children: ReactNode;
}) =>
  children ? <div className={leaving ? LEAVING : ""}>{children}</div> : null;

/** What lies over a tree: the card, and the tools at its edge. */
const COVERS =
  "[data-slot='life-card'], [data-slot='life-card-pill'], [data-slot='toolbar']";

const coversOf = (world: Element | null): readonly Element[] => {
  const page = world?.closest("[data-slot='page-body']");
  return page ? [...page.querySelectorAll(COVERS)] : [];
};

const isWithin = ({ x, y }: ScreenPoint, view: CanvasView): boolean =>
  x >= view.left && x <= view.right && y >= view.top && y <= view.bottom;

/** A dot has no size of its own; a box and a bent card have theirs. */
interface Held extends ScreenPoint {
  personId: string;
  height?: number;
  scale?: number;
  width?: number;
}

const roomOf = ({
  height = 0,
  scale = 1,
  width = 0,
  x,
  y,
}: Held): CanvasRect => ({
  bottom: y + (height * scale) / 2,
  left: x - (width * scale) / 2,
  right: x + (width * scale) / 2,
  top: y - (height * scale) / 2,
});

/**
 * What stays in its place while the buttons zoom: the person the tree is
 * built around as long as they are in view, else whoever is nearest to the
 * middle.
 */
const heldIn = (
  { crowd, parts, rootId }: TreePicture,
  view: CanvasView
): CanvasRect | null => {
  const persons: readonly Held[] = crowd?.dots ?? parts.filter(isPerson);
  const root = persons.find(({ personId }) => personId === rootId);
  if (root && isWithin(root, view)) {
    return roomOf(root);
  }
  const x = (view.left + view.right) / 2;
  const y = (view.top + view.bottom) / 2;
  let nearest: Held | null = null;
  let least = Number.POSITIVE_INFINITY;
  for (const person of persons) {
    const away = Math.hypot(person.x - x, person.y - y);
    if (away < least) {
      nearest = person;
      least = away;
    }
  }
  return nearest && roomOf(nearest);
};

const isBent = ({ parts }: TreePicture): boolean =>
  parts.some((part) => isPerson(part) && part.bent !== undefined);

/**
 * Where a picture draws its persons another way than the one before, those it
 * takes over are seen once more as they were: their box goes along to the dot
 * or the bent card they become, and the other way round.
 */
const useGuests = (picture: TreePicture, near: Near) => {
  const [last, setLast] = useState(picture);
  const [guests, setGuests] = useState(NOBODY);
  if (last !== picture) {
    setLast(picture);
    const isSeen = !prefersReducedMotion() && isRebuilt(last, picture);
    const toDots = Boolean(picture.crowd) && !last.crowd;
    const isRebent = !picture.crowd && (isBent(last) || isBent(picture));
    const kept = new Set(picture.parts.map(({ key }) => key));
    setGuests(
      isSeen && (toDots || isRebent)
        ? last.parts
            .filter(isPerson)
            .filter(({ key }) => toDots || kept.has(key))
            .slice(0, GUESTS)
            .map((part) => ({ detail: detailOf(part, near), part }))
        : NOBODY
    );
  }
  const sendHome = useCallback(() => {
    setGuests(NOBODY);
  }, []);
  return { guests, sendHome };
};

/**
 * The one drawing of every tree (ADR 021): relatives, ancestors, fan, Umfeld
 * and everybody are pictures of the same persons and lines, laid out in
 * another way. The canvas stays while they change, so whoever two of them
 * show goes from one place to the other.
 */
export const TreeCanvas = ({ picture: latest }: { picture: TreePicture }) => {
  const { shown: picture, leaving } = useStaged<
    TreePicture,
    ReadonlySet<string>
  >(latest, NONE, goneFrom);
  const { crowd, kind, parts, rootId, view } = picture;
  const controller = useMemo(() => createCanvasController(), []);
  const worldRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<SVGSVGElement>(null);
  const [near, setNear] = useState(NOTHING_NEAR);
  const [seen, setSeen] = useState<Seen | null>(null);
  const { guests, sendHome } = useGuests(picture, near);
  const hrefOf = useTreeHref();
  const tintOf = useTints();
  const look = (now: CanvasView): void => {
    if (crowd) {
      setSeen((before) => seenIn(now, crowd, before));
    } else {
      setNear((before) => nearIn(now, parts, before));
    }
  };
  usePictureMotion(picture, controller, worldRef, layerRef, look, sendHome);
  useCarried(
    layerRef,
    "[data-part], [data-line], [data-enter], [data-near]",
    "[data-later]"
  );

  // Another person among everybody: the picture stays, the view goes there.
  const centred = useRef(picture);
  useEffect(() => {
    const before = centred.current;
    centred.current = picture;
    if (kind === "all" && before.kind === "all" && before.rootId !== rootId) {
      if (rootId && view.home) {
        controller.show(
          view.home,
          picture.crowd ? chosenZoom(picture.crowd) : OPENING.around
        );
      } else {
        controller.fit();
      }
    }
  }, [picture, kind, rootId, view, controller]);

  /** Whose box was pressed last: the keyboard stays with them. */
  const followed = useRef<string | null>(null);
  const onFollow = useCallback((personId: string) => {
    followed.current = personId;
  }, []);
  useEffect(() => {
    if (rootId !== null && followed.current === rootId) {
      followed.current = null;
      const root = CSS.escape(personKey(rootId));
      worldRef.current
        ?.querySelector<HTMLElement>(`[data-part="${root}"] [data-person-id]`)
        ?.focus({ preventScroll: true });
    }
  }, [rootId]);

  const keys = useMemo(() => new Set(parts.map(({ key }) => key)), [parts]);
  const pointer = useCrowdPointer(crowd, worldRef);
  return (
    <Canvas
      bounds={view.bounds}
      controller={controller}
      covers={() => coversOf(worldRef.current)}
      description={view.description}
      fitMaxZoom={view.fitMaxZoom}
      home={view.home}
      homeLabel={view.homeLabel}
      itemMove={view.itemMove}
      keyStrip={!crowd}
      label={view.label}
      maxZoom={view.maxZoom}
      menuActions={treeSurfaceActions}
      minZoom={view.minZoom}
      near={view.near}
      opening={view.opening}
      zoomAround={(shown) => heldIn(picture, shown)}
      onBackgroundPress={letGo}
      onHold={(target) => {
        const held = pointer.held(target);
        const key = held.closest<HTMLElement>("[data-part]")?.dataset.part;
        if (key) {
          setPointed("held", key, true);
        }
        return previewHeld(held);
      }}
      onView={look}
      onWorldPress={(_target, at) => {
        pointer.press(at);
      }}
      overlay={
        <>
          {picture.chrome}
          {picture.noteOf ? (
            <PointedNote noteOf={picture.noteOf} shown={keys} />
          ) : null}
        </>
      }
      startsWhole={view.startsWhole}
    >
      <div
        className="urahn-picture"
        data-kind={kind}
        onPointerDown={letGo}
        ref={worldRef}
        style={hairStyle(near.hair)}
      >
        <Lines leaving={leaving} picture={picture} />
        {kind === "fan" || guests.some(({ part }) => part.bent) ? (
          <BentDefs hair={near.hair} />
        ) : null}
        <Around leaving={leaving.size > 0}>{picture.under}</Around>
        {crowd ? (
          <Crowd
            crowd={crowd}
            leaving={leaving}
            pointer={pointer}
            rootId={rootId}
            seen={seen}
          />
        ) : null}
        <svg
          aria-hidden="true"
          className="urahn-outlines pointer-events-none absolute top-0 left-0 size-px overflow-visible"
          ref={layerRef}
        />
        {parts.map((part) =>
          isPerson(part) ? (
            <PersonPartView
              detail={detailOf(part, near)}
              href={hrefOf(part.personId)}
              isPlace={kind === "graph" || kind === "pedigree"}
              key={part.key}
              leaving={leaving.has(part.key)}
              onFollow={onFollow}
              part={part}
              tint={tintOf(part.personId)}
            />
          ) : (
            <PartShell
              detail={near.levels.get(part.scale)}
              isBent={part.isBent}
              key={part.key}
              leaving={leaving.has(part.key)}
              part={part}
            >
              {part.view}
            </PartShell>
          )
        )}
        {guests.map(({ detail, part }) => (
          <PersonPartView
            detail={detail}
            href={hrefOf(part.personId)}
            isGuest
            isPlace={false}
            key={`guest:${part.key}`}
            leaving={false}
            onFollow={onFollow}
            part={part}
            tint={tintOf(part.personId)}
          />
        ))}
        <Around leaving={leaving.size > 0}>{picture.over}</Around>
      </div>
    </Canvas>
  );
};
