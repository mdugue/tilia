import { eventsOfPerson, fromCanonical, yearOf } from "@urahn/core";
import { useMemo } from "react";

import type { PlaceVisit } from "../../../components/map/geo";
import { JourneyMap } from "../../../components/map/journey-map";
import { RecordSection } from "../../../components/record-page";
import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { useSnapshot } from "../../../state/app";

/** The person's own events that have a place, as stops of a journey. */
export const usePlaceVisits = (personId: string): PlaceVisit[] => {
  const snapshot = useSnapshot();
  const labels = useLabels();
  return useMemo(
    () =>
      eventsOfPerson(snapshot, personId)
        .filter(({ role, event }) => role === "principal" && event.placeId)
        .map(({ event }): PlaceVisit => {
          const year = event.dateValue
            ? yearOf(fromCanonical(event.dateValue))
            : null;
          return {
            placeId: event.placeId,
            sort: event.dateSortMin,
            title: labels.event(event),
            when: year === null ? "" : String(year),
          };
        }),
    [snapshot, personId, labels]
  );
};

/**
 * Where a life took place: the person's own events and those of their
 * unions as numbered stops on a map. Absent while no event has a place.
 */
export const PlacesSection = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const visits = usePlaceVisits(personId);
  if (visits.length === 0) {
    return null;
  }
  return (
    <RecordSection title={t("places.title")}>
      <JourneyMap
        className="h-72"
        empty={t("places.noCoordinates")}
        label={t("places.mapLabel", { name: labels.person(personId) })}
        visits={visits}
      />
    </RecordSection>
  );
};
