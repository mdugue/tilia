import { HoverCardTrigger } from "@ui-sdk/react/hover-card";
import { memo, useCallback, useMemo, useSyncExternalStore } from "react";
import type { MouseEvent } from "react";

import { toWorld, worldSize } from "../../components/map/camera";
import { MapItem } from "../../components/map/items";
import { eased, spotBetween } from "../../components/map/journey-play";
import { MapPin, usePlaced, useStage } from "../../components/map/map-stage";
import { PersonAvatar } from "../../components/person-avatar";
import { endPreview, personCard } from "../../components/person-card";
import { openPersonMenu } from "../../components/person-menu";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import type { Playhead } from "../../lib/playhead";
import { byStem, stemColour } from "../family/stems";
import { CarriedDot } from "../tree/carried-dot";
import { PLACED, useArriving } from "../tree/carry";
import { clustersOf, whereAt } from "./lives";
import type { Cluster, Gathering, Life } from "./lives";

/** Faces a place shows; the rest is in its number. */
const FACES = 4;
/** Closer than this places that touch are not pulled apart any more. */
const CLOSE_ZOOM = 12;

const Face = ({
  personId,
  href,
  isRoot,
}: {
  personId: string;
  href: string;
  isRoot: boolean;
}) => {
  const labels = useLabels();
  const dates = labels.lifespan(personId);
  return (
    <MapItem
      aria-current={isRoot ? "true" : undefined}
      aria-label={[labels.person(personId), dates].filter(Boolean).join(", ")}
      className="urahn-map-face"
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
      value={personId}
    >
      <PersonAvatar personId={personId} size="md" />
    </MapItem>
  );
};

/** More persons than this at a place are dots, not faces and a number. */
const CROWD = 12;
/** The largest crowd on the map is this far across, in pixels, half of it. */
const CROWD_REACH = 38;
/** Dots stand no further apart than this. */
const DOT_ROOM = 5;
/** How much of its room a dot fills. */
const DOT_SHARE = 1.15;
/** The angle at which seeds lie in a sunflower: no gaps, no rows. */
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/** The place of one dot, counted from the middle. */
const seedAt = (index: number, room: number): { x: number; y: number } => {
  const away = room * Math.sqrt(index);
  const angle = index * GOLDEN_ANGLE;
  return { x: Math.cos(angle) * away, y: Math.sin(angle) * away };
};

/** Persons as dots around a middle, each with the same room. */
const seeds = (from: number, count: number, room: number): string => {
  const path: string[] = [];
  for (let index = from; index < from + count; index += 1) {
    const { x, y } = seedAt(index, room);
    path.push(`M${x.toFixed(1)} ${y.toFixed(1)}h0`);
  }
  return path.join("");
};

/** The dots of each colour, one colour around the other. */
const ringsOf = (
  personIds: readonly string[],
  stemOf: (personId: string) => number,
  room: number
): { d: string; stem: number }[] => {
  const rings: { d: string; stem: number }[] = [];
  let from = 0;
  for (const { items, stem } of byStem(personIds, stemOf)) {
    rings.push({ d: seeds(from, items.length, room), stem });
    from += items.length;
  }
  return rings;
};

/**
 * A place with many persons: everyone a dot, as in the tree of everybody,
 * in the same colours; one name lies around the other like the rings of a
 * tree, the most frequent in the middle.
 */
const Crowd = ({
  personIds,
  stemOf,
  room,
}: {
  personIds: readonly string[];
  stemOf: (personId: string) => number;
  room: number;
}) => {
  const size = Math.ceil(room * Math.sqrt(personIds.length) + room) * 2;
  const rings = useMemo(
    () => ringsOf(personIds, stemOf, room),
    [personIds, stemOf, room]
  );
  const arriving = useArriving();
  const placed = useMemo(
    () =>
      byStem(personIds, stemOf)
        .flatMap(({ items }) => items)
        .map((personId, index) => ({ ...seedAt(index, room), personId }))
        .filter(
          ({ personId }) => personIds.length <= PLACED || arriving.has(personId)
        ),
    [arriving, personIds, stemOf, room]
  );
  return (
    <svg
      aria-hidden="true"
      className="urahn-map-crowd"
      strokeWidth={room * DOT_SHARE}
      style={{ height: size, width: size }}
      viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`}
    >
      {rings.map(({ d, stem }) => (
        <path d={d} key={stem} style={{ stroke: stemColour(stem) }} />
      ))}
      {placed.map(({ personId, x, y }) => (
        <CarriedDot key={personId} personId={personId} x={x} y={y} />
      ))}
    </svg>
  );
};

interface MarkProps {
  /** The colour of a person's surname. */
  stemOf: (personId: string) => number;
  rootId: string | null;
  hrefOf: (personId: string) => string;
  nameOf: (placeId: string) => string;
  /** With no place: the ones that were open are put away. */
  onOpen: (placeIds: readonly string[]) => void;
}

const PlaceMark = ({
  cluster,
  rootId,
  hrefOf,
  stemOf,
  nameOf,
  onOpen,
  room,
}: MarkProps & {
  cluster: Cluster;
  /** How far apart the dots of a crowd stand, the same all over the map. */
  room: number;
}) => {
  const { t } = useTranslation("graph");
  const locale = useLocale();
  const view = useStage();
  const { main, others, personIds } = cluster;
  const hasRoot = rootId !== null && personIds.includes(rootId);
  // The tree's person is always among the faces, wherever they are merged.
  const crowded = personIds.length > CROWD;
  const around = crowded ? [] : personIds.filter((id) => id !== rootId);
  const faces = [...(hasRoot ? [rootId] : []), ...around].slice(0, FACES);
  const place = nameOf(main.placeId);
  const name = others.length > 0 ? t("map.around", { place }) : place;
  const open = () => {
    if (others.length > 0 && view.camera().zoom < CLOSE_ZOOM) {
      onOpen([]);
      view.show([main, ...others], { maxZoom: CLOSE_ZOOM });
      return;
    }
    onOpen(placesIn(cluster));
  };
  return (
    <MapPin at={main} className={hasRoot ? "z-2" : "z-1"}>
      <div className="urahn-map-place">
        <span className="urahn-map-faces" data-crowded={crowded || undefined}>
          {faces.map((personId) => (
            <Face
              href={hrefOf(personId)}
              isRoot={personId === rootId}
              key={personId}
              personId={personId}
            />
          ))}
        </span>
        <MapItem
          aria-label={t("map.placeLabel", {
            count: personIds.length,
            place: name,
          })}
          className="urahn-map-press"
          onClick={open}
          value={`place:${main.placeId}`}
        >
          {crowded ? (
            <Crowd stemOf={stemOf} personIds={personIds} room={room} />
          ) : null}
          <span className="urahn-map-chip">
            <span className="max-w-44 truncate">{name}</span>
            {personIds.length > 1 ? (
              <span className="urahn-map-count">
                {personIds.length.toLocaleString(locale)}
              </span>
            ) : null}
          </span>
        </MapItem>
      </div>
    </MapPin>
  );
};

const isSameList = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((id, index) => id === b[index]);

const placesIn = ({ main, others }: Cluster): string[] =>
  [main, ...others].map(({ placeId }) => placeId);

/** Drawn anew only when somebody came or went, not twice every year. */
const SteadyMark = memo(
  PlaceMark,
  ({ cluster: before, ...a }, { cluster: after, ...b }) =>
    a.rootId === b.rootId &&
    a.room === b.room &&
    a.stemOf === b.stemOf &&
    a.hrefOf === b.hrefOf &&
    a.nameOf === b.nameOf &&
    a.onOpen === b.onOpen &&
    isSameList(before.personIds, after.personIds) &&
    isSameList(placesIn(before), placesIn(after))
);

/** The zoom in steps of a half: often enough to put places together anew. */
const useZoomStep = (): number => {
  const view = useStage();
  return useSyncExternalStore(
    view.subscribe,
    () => Math.round(view.camera().zoom * 2) / 2
  );
};

interface PlaceMarksProps extends MarkProps {
  gatherings: readonly Gathering[];
  weight: (placeId: string) => number;
}

export const PlaceMarks = ({
  gatherings,
  weight,
  ...mark
}: PlaceMarksProps) => {
  const zoom = useZoomStep();
  const clusters = useMemo(() => {
    const scale = worldSize(zoom);
    return clustersOf(gatherings, weight, (spot) => {
      const { x, y } = toWorld(spot);
      return { x: x * scale, y: y * scale };
    });
  }, [gatherings, weight, zoom]);
  const most = Math.max(
    1,
    ...clusters.map(({ personIds }) => personIds.length)
  );
  const room = Math.min(DOT_ROOM, CROWD_REACH / Math.sqrt(most));
  return clusters.map((cluster) => (
    <SteadyMark
      {...mark}
      cluster={cluster}
      key={cluster.main.placeId}
      room={room}
    />
  ));
};

/** Somebody on their way from one place to the next. */
export const WayPin = ({
  life,
  playhead,
  wayYears,
  href,
  isRoot,
}: {
  life: Life;
  playhead: Playhead;
  wayYears: number;
  href: string;
  isRoot: boolean;
}) => {
  const ref = usePlaced(
    useCallback(() => {
      const where = whereAt(life, playhead.now(), wayYears);
      if (!where) {
        return life.origin;
      }
      return "at" in where
        ? where.at
        : spotBetween(where.from, where.to, eased(where.along));
    }, [life, playhead, wayYears]),
    true
  );
  return (
    <div className="urahn-map-way absolute top-0 left-0 z-3" ref={ref}>
      <Face href={href} isRoot={isRoot} personId={life.personId} />
    </div>
  );
};
