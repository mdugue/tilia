import { Button } from "@ui-sdk/react/button";
import type { Place } from "@urahn/core";
import { useMemo, useState } from "react";

import { traceArc, widthFor } from "../../components/map/arcs";
import { arcBetween } from "../../components/map/camera";
import type { GeoPoint } from "../../components/map/camera";
import { settlementOf, spotOf } from "../../components/map/geo";
import { MapInk, MapStage, useMapView } from "../../components/map/map-stage";
import { NamedPins } from "../../components/map/named-pins";
import type { NamedPin } from "../../components/map/named-pins";
import type { DrawMap } from "../../components/map/view";
import { PersonChip } from "../../components/person-chip";
import { PlaceLink } from "../../components/place-link";
import { RecordSection } from "../../components/record-page";
import { useLocale, useTranslation } from "../../i18n";
import { yearsText } from "../../lib/event-year";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { navigate } from "../../state/router";
import { movesOf } from "./moves";
import type { PlaceMove, PlaceMoves } from "./moves";

/** Places a side shows at first, and named persons of each. */
const SHOWN = 6;
const NAMED = 2;
/** Lines on the map; a town of a large family has hundreds. */
const DRAWN = 60;

const MoveRow = ({ move, side }: { move: PlaceMove; side: string }) => {
  const { t } = useTranslation("graph");
  const locale = useLocale();
  const { personIds, placeId } = move;
  const more = personIds.length - NAMED;
  return (
    <li className="flex min-w-0 flex-col gap-0.5 py-1.5">
      <span className="flex min-w-0 items-baseline gap-2 text-sm">
        <span className="min-w-0 truncate font-medium">
          <PlaceLink levels={1} placeId={placeId} slot={`${side}:${placeId}`} />
        </span>
        <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
          {yearsText(move, locale)}
        </span>
      </span>
      <span className="text-muted-foreground flex min-w-0 flex-wrap items-center gap-x-2 text-xs">
        {personIds.slice(0, NAMED).map((personId) => (
          <PersonChip
            inline
            key={personId}
            morphSlot={`${side}:${placeId}`}
            personId={personId}
          />
        ))}
        {more > 0 ? <span>{t("map.more", { count: more })}</span> : null}
      </span>
    </li>
  );
};

const MoveList = ({
  title,
  moves,
  side,
}: {
  title: string;
  moves: readonly PlaceMove[];
  side: "came" | "went";
}) => {
  const { t } = useTranslation("places");
  const [all, setAll] = useState(false);
  const rest = moves.length - SHOWN;
  if (moves.length === 0) {
    return null;
  }
  return (
    <div className="flex min-w-0 flex-col">
      <h3 className="record-label text-muted-foreground m-0 flex items-center gap-2 font-normal">
        <span aria-hidden="true" className="urahn-map-key" data-side={side} />
        {title}
      </h3>
      <ul className="m-0 flex list-none flex-col p-0">
        {(all ? moves : moves.slice(0, SHOWN)).map((move) => (
          <MoveRow key={move.placeId} move={move} side={side} />
        ))}
      </ul>
      {rest > 0 && !all ? (
        <div>
          <Button
            className="-ms-2"
            data-variant="ghost"
            onClick={() => {
              setAll(true);
            }}
          >
            {t("events.more", { count: rest })}
          </Button>
        </div>
      ) : null}
    </div>
  );
};

interface Line {
  spot: GeoPoint;
  count: number;
  came: boolean;
}

const linesPaint =
  (here: GeoPoint, lines: readonly Line[]): DrawMap =>
  (context, at, inks) => {
    context.lineCap = "round";
    context.globalAlpha = 0.85;
    for (const { came, count, spot } of lines) {
      const arc = came
        ? arcBetween(at(spot), at(here))
        : arcBetween(at(here), at(spot));
      context.setLineDash(came ? [] : [1, 6]);
      context.strokeStyle = came ? inks.line : inks.second;
      context.lineWidth = widthFor(count) + 0.75;
      traceArc(context, arc);
    }
  };

const MovesMap = ({ place, moves }: { place: Place; moves: PlaceMoves }) => {
  const { t } = useTranslation("places");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const view = useMapView();
  const shown = useMemo(() => {
    const here = spotOf(snapshot, place.id);
    const lines = [
      ...moves.came.map((move) => ({ ...move, came: true })),
      ...moves.went.map((move) => ({ ...move, came: false })),
    ].flatMap(({ came, personIds, placeId }) => {
      const spot = spotOf(snapshot, placeId);
      return spot ? [{ came, count: personIds.length, spot }] : [];
    });
    const most = lines.toSorted((a, b) => b.count - a.count);
    return here ? { here, lines: most.slice(0, DRAWN) } : null;
  }, [snapshot, place.id, moves]);
  const paint = useMemo(
    () => (shown ? linesPaint(shown.here, shown.lines) : null),
    [shown]
  );
  const pins = useMemo(() => {
    const all = new Map<string, NamedPin>();
    for (const spot of shown
      ? [shown.here, ...shown.lines.map((line) => line.spot)]
      : []) {
      all.set(spot.placeId, {
        at: spot,
        key: spot.placeId,
        name: labels.place(spot.placeId, 1),
        title: labels.place(spot.placeId, 2),
      });
    }
    return [...all.values()];
  }, [shown, labels]);
  const points = useMemo(() => pins.map(({ at }) => at), [pins]);
  const names = useMemo(() => pins.map(({ name }) => name), [pins]);
  if (!(shown && paint) || pins.length < 2) {
    return null;
  }
  return (
    <div className="border-border bg-muted overflow-hidden rounded-2xl border">
      <MapStage
        className="h-72"
        label={t("moves.label", { place: place.name })}
        names={names}
        points={points}
        view={view}
      >
        <MapInk paint={paint} />
        <NamedPins
          marked={shown.here.placeId}
          onPress={(id) => {
            if (id !== place.id) {
              navigate({ id, view: "places" });
            }
          }}
          pins={pins}
        />
      </MapStage>
    </div>
  );
};

/**
 * Where the people of a place came from and where they went: read from the
 * order of their events, never entered. A church has no such section, its
 * village has it.
 */
export const PlaceMovesSection = ({ place }: { place: Place }) => {
  const { t } = useTranslation("places");
  const snapshot = useSnapshot();
  const moves = useMemo(
    () =>
      settlementOf(snapshot, place.id) === place.id
        ? movesOf(snapshot, place)
        : { came: [], went: [] },
    [snapshot, place]
  );
  if (moves.came.length + moves.went.length === 0) {
    return null;
  }
  return (
    <RecordSection foreign note={t("events.note")} title={t("moves.title")}>
      <MovesMap moves={moves} place={place} />
      <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
        <MoveList moves={moves.came} side="came" title={t("moves.from")} />
        <MoveList moves={moves.went} side="went" title={t("moves.to")} />
      </div>
    </RecordSection>
  );
};
