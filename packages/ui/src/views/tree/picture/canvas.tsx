import type { CanvasRect } from "@ui-sdk/core";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { isIn } from "../../../components/canvas/ahead";
import {
  createCanvasController,
  prefersReducedMotion,
} from "../../../components/canvas/canvas";
import type { CanvasView } from "../../../components/canvas/canvas";
import { Canvas } from "../../../components/canvas/canvas-parts";
import { nearestTo } from "../../../components/canvas/placement";
import { previewHeld } from "../../../components/person-card";
import { cssVars } from "../../../lib/css-token";
import { hasRootBox } from "../../../state/router";
import { Crowd, useCrowdPointer } from "../../everyone/crowd";
import type { Dot } from "../../everyone/layout";
import { CHOSEN_ZOOM, seenIn } from "../../everyone/near";
import type { Seen } from "../../everyone/near";
import { OPENING } from "../../family/person-size";
import { useTints } from "../../family/tints";
import { BentDefs } from "../../fan/bent-card";
import { useCarried } from "../carry";
import { coversIn, pageOf } from "../covers";
import { LEAVING, useStaged } from "../glide";
import { treeSurfaceActions, useTreeHref } from "../root";
import { detailOf, NOTHING_NEAR, nearIn } from "./detail";
import type { Detail, Near } from "./detail";
import { Lines } from "./lines";
import { goneFrom, isRebuilt } from "./motion";
import { PersonPartView } from "./person-part";
import { letGo, setPointed, usePointed } from "./pointed";
import { PartShell } from "./shell";
import { isPerson, personKey, rectOf } from "./types";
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

/**
 * What stays in its place while the buttons zoom: the person the tree is
 * built around as long as they are in view, else whoever is nearest to the
 * middle.
 */
const heldIn = (
  { crowd, parts, rootId }: TreePicture,
  view: CanvasView
): CanvasRect | null => {
  const persons: readonly (Dot | PersonPart)[] =
    crowd?.dots ?? parts.filter(isPerson);
  const root = persons.find(({ personId }) => personId === rootId);
  const held =
    root && isIn(root, view)
      ? root
      : nearestTo(persons, {
          x: (view.left + view.right) / 2,
          y: (view.top + view.bottom) / 2,
        });
  return held && rectOf(held);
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
      setSeen((before) => seenIn(now, before));
    } else {
      setNear((before) => nearIn(now, parts, before));
    }
  };
  usePictureMotion(picture, controller, worldRef, layerRef, look, sendHome);
  useCarried(layerRef);

  // Another person among everybody: the picture stays, the view goes there.
  const centred = useRef(picture);
  useEffect(() => {
    const before = centred.current;
    centred.current = picture;
    if (kind === "all" && before.kind === "all" && before.rootId !== rootId) {
      if (rootId && view.home) {
        controller.show(
          view.home,
          picture.crowd ? CHOSEN_ZOOM : OPENING.around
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
      covers={() => coversIn(pageOf(worldRef.current))}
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
        style={cssVars({ "--hair": `${near.hair}px` })}
      >
        <Lines leaving={leaving} picture={picture} shown={keys} />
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
          className="pointer-events-none absolute top-0 left-0 size-px overflow-visible"
          ref={layerRef}
        />
        {parts.map((part) =>
          isPerson(part) ? (
            <PersonPartView
              detail={detailOf(part, near)}
              href={hrefOf(part.personId)}
              isPlace={hasRootBox(kind)}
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
