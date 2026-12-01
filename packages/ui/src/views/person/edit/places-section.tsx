import { sortRange, yearOf } from "@tilia/core";
import type { HistoricalDate } from "@tilia/core";
import { useMemo } from "react";

import { FormSection } from "../../../components/form-section";
import type { PlaceVisit } from "../../../components/map/geo";
import { JourneyMap } from "../../../components/map/journey-map";
import { useTranslation } from "../../../i18n";
import { useSnapshot } from "../../../state/app";
import { eventFieldsOf, otherEventsOf, VITAL_TYPES } from "./draft";
import type { EventFields } from "./draft";
import type { SectionProps } from "./identity-section";

const visitOf = (
  title: string,
  date: HistoricalDate | null,
  placeId: string | null
): PlaceVisit => {
  const year = yearOf(date);
  return {
    placeId,
    sort: date ? (sortRange(date)?.min ?? null) : null,
    title,
    when: year === null ? "" : String(year),
  };
};

/**
 * The places of the draft on a map, so a wrong place shows at once while
 * editing. Reflects unsaved changes; absent while no row has a place.
 */
export const PlacesSection = ({
  draft,
  personId,
}: Pick<SectionProps, "draft"> & { personId: string | null }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const visits = useMemo(() => {
    const titleOf = (fields: EventFields): string =>
      fields.type === "custom" && fields.customLabel
        ? fields.customLabel
        : t(`domain:eventType.${fields.type}`);
    const stored = personId ? otherEventsOf(snapshot, personId) : [];
    const others = [
      ...stored
        .filter((event) => !draft.removedEvents.includes(event.id))
        .map((event) => draft.eventEdits[event.id] ?? eventFieldsOf(event)),
      ...draft.addedEvents,
    ];
    return [
      ...VITAL_TYPES.map((type) =>
        visitOf(
          t(`domain:eventType.${type}`),
          draft.vitals[type].date,
          draft.vitals[type].placeId
        )
      ),
      ...others.map((fields) =>
        visitOf(titleOf(fields), fields.date, fields.placeId)
      ),
    ].filter((visit) => visit.placeId !== null);
  }, [snapshot, personId, draft, t]);
  if (visits.length === 0) {
    return null;
  }
  return (
    <FormSection hint={t("edit.places.hint")} title={t("places.title")}>
      <JourneyMap
        className="h-64"
        empty={t("places.noCoordinates")}
        label={t("places.title")}
        visits={visits}
      />
    </FormSection>
  );
};
