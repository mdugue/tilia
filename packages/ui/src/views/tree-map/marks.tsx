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

interface MarkProps {
  rootId: string;
  hrefOf: (personId: string) => string;
  nameOf: (placeId: string) => string;
  /** With no place: the ones that were open are put away. */
  onOpen: (placeIds: readonly string[]) => void;
}

const PlaceMark = ({
  cluster,
  rootId,
  hrefOf,
  nameOf,
  onOpen,
}: MarkProps & { cluster: Cluster }) => {
  const { t } = useTranslation("graph");
  const locale = useLocale();
  const view = useStage();
  const { main, others, personIds } = cluster;
  const hasRoot = personIds.includes(rootId);
  // The tree's person is always among the faces, wherever they are merged.
  const faces = hasRoot
    ? [rootId, ...personIds.filter((id) => id !== rootId)].slice(0, FACES)
    : personIds.slice(0, FACES);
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
        <span className="urahn-map-faces">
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
          className="urahn-map-chip"
          onClick={open}
          value={`place:${main.placeId}`}
        >
          <span className="max-w-44 truncate">{name}</span>
          {personIds.length > 1 ? (
            <span className="urahn-map-count">
              {personIds.length.toLocaleString(locale)}
            </span>
          ) : null}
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
  return clusters.map((cluster) => (
    <SteadyMark {...mark} cluster={cluster} key={cluster.main.placeId} />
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
