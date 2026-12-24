import { useMemo } from "react";

import { buildJourney } from "../../../components/map/geo";
import type { Journey, MapStop } from "../../../components/map/geo";
import { JourneyStage } from "../../../components/map/journey-stage";
import type { JourneyVisit } from "../../../components/map/journey-stage";
import { useTranslation } from "../../../i18n";
import { yearOfEvent } from "../../../lib/event-year";
import { useLabels } from "../../../lib/labels";
import { useSnapshot } from "../../../state/app";
import { buildTimeline, chronoKey } from "../timeline";
import type { EventRow, TimelineRow } from "../timeline";
import { useAgeLabel } from "./age-label";

/** Where the person was: their own events and those of their unions. */
const isOwnPlace = (row: TimelineRow): row is EventRow =>
  row.kind === "event" &&
  row.role === "principal" &&
  row.event.placeId !== null &&
  !row.event.isNegated;

/** The person's own events that have a place, in the timeline's order. */
export const usePlaceVisits = (personId: string): JourneyVisit[] => {
  const snapshot = useSnapshot();
  const labels = useLabels();
  const ageLabel = useAgeLabel();
  return useMemo(() => {
    const { dated, undated } = buildTimeline(snapshot, personId);
    const visitOf =
      (isDated: boolean) =>
      ({ age, event }: EventRow): JourneyVisit => {
        const year = yearOfEvent(event);
        return {
          age: age ? ageLabel(age) : undefined,
          key: event.id,
          placeId: event.placeId,
          sort: isDated ? chronoKey(event) : null,
          title: labels.event(event),
          when: year === null ? "" : String(year),
        };
      };
    return [
      ...dated.filter(isOwnPlace).map(visitOf(true)),
      ...undated.filter(isOwnPlace).map(visitOf(false)),
    ];
    // `ageLabel` is made anew at every drawing; the language comes with `labels`.
    // oxlint-disable-next-line react/exhaustive-deps, react/memo-dependencies
  }, [snapshot, personId, labels]);
};

/** The person's places as the map numbers them. */
export const useJourney = (visits: readonly JourneyVisit[]): Journey => {
  const snapshot = useSnapshot();
  return useMemo(() => buildJourney(snapshot, visits), [snapshot, visits]);
};

/** Which stop of the map each event of the timeline is at. */
export const stopsByEvent = ({ stops }: Journey): Map<string, MapStop> =>
  new Map(
    stops.flatMap((stop) =>
      stop.visits.map((visit) => [visit.key, stop] as const)
    )
  );

interface LifePathProps {
  personId: string;
  visits: readonly JourneyVisit[];
  journey: Journey;
  className?: string;
  marked?: string | null;
  onMark?: (placeId: string | null) => void;
  onVisit?: (key: string | null) => void;
}

/**
 * Where a life took place, and in which order: the same events as the
 * timeline, on a map that can be played.
 */
export const LifePath = ({
  personId,
  visits,
  journey,
  ...stage
}: LifePathProps) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const travellers = useMemo(() => [{ personId }], [personId]);
  if (visits.length === 0) {
    return null;
  }
  const none = journey.stops.length === 0;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      {none ? null : (
        <JourneyStage
          {...stage}
          label={t("places.mapLabel", { name: labels.person(personId) })}
          playLabel={t("places.play")}
          travellers={travellers}
          visits={visits}
        />
      )}
      {none || journey.unplaced > 0 ? (
        <p className="text-muted-foreground m-0 text-xs text-pretty">
          {none
            ? t("places.noCoordinates")
            : t("common:map.unplaced", { count: journey.unplaced })}
        </p>
      ) : null}
    </div>
  );
};
