import { birthOf } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { useMemo } from "react";

import { JourneyStage } from "../../components/map/journey-stage";
import type { JourneyVisit } from "../../components/map/journey-stage";
import { RecordSection } from "../../components/record-page";
import { useTranslation } from "../../i18n";
import { yearOfEvent } from "../../lib/event-year";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { useJourney, usePlaceVisits } from "../person/detail/life-path";
import { chronoKey } from "../person/timeline";

const FIRST = [0];
const SECOND = [1];
const BOTH = [0, 1];

/**
 * The visits of two lives as one story: each alone until they meet, then
 * together. What only one of them did after that belongs to their own page.
 */
export const visitsOfTwo = (
  one: readonly JourneyVisit[],
  other: readonly JourneyVisit[],
  shared: readonly JourneyVisit[]
): JourneyVisit[] => {
  const together = new Set(shared.map(({ key }) => key));
  const met = Math.min(
    ...shared.flatMap(({ sort }) => (sort === null ? [] : [sort]))
  );
  const before = (visits: readonly JourneyVisit[], who: readonly number[]) =>
    visits
      .filter(
        ({ key, sort }) => sort !== null && sort <= met && !together.has(key)
      )
      .map((visit) => ({ ...visit, who }));
  return [
    ...before(one, FIRST),
    ...before(other, SECOND),
    ...shared.map((visit) => ({ ...visit, who: BOTH })),
  ].toSorted((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
};

/** The events the couple shares, and the births of their children. */
const sharedKeys = (
  snapshot: TreeSnapshot,
  familyId: string
): { events: Set<string>; children: string[] } => ({
  // A stepchild or an adopted child was born elsewhere, without the two.
  children: (snapshot.childrenByFamily.get(familyId) ?? [])
    .filter((link) =>
      [link.relationToPartner1, link.relationToPartner2].every(
        (relation) => relation === "biological" || relation === "unknown"
      )
    )
    .map(({ childId }) => childId),
  events: new Set(
    (snapshot.eventsByFamily.get(familyId) ?? []).map(({ id }) => id)
  ),
});

const useVisits = (
  familyId: string,
  partnerIds: readonly [string, string]
): JourneyVisit[] => {
  const { t } = useTranslation("families");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const one = usePlaceVisits(partnerIds[0]);
  const other = usePlaceVisits(partnerIds[1]);
  return useMemo(() => {
    const { children, events } = sharedKeys(snapshot, familyId);
    const plain = (visit: JourneyVisit): JourneyVisit => ({
      ...visit,
      age: undefined,
    });
    const named = (visits: readonly JourneyVisit[], personId: string) =>
      visits.map((visit) => ({
        ...plain(visit),
        title: `${visit.title}, ${labels.person(personId, "short")}`,
      }));
    const births = children.flatMap((childId): JourneyVisit[] => {
      const event = birthOf(snapshot, childId);
      const sort = event ? chronoKey(event) : null;
      if (!event?.placeId || event.isNegated || sort === null) {
        return [];
      }
      return [
        {
          key: event.id,
          placeId: event.placeId,
          sort,
          title: t("page.ways.birth", {
            name: labels.person(childId, "short"),
          }),
          when: String(yearOfEvent(event) ?? ""),
        },
      ];
    });
    return visitsOfTwo(named(one, partnerIds[0]), named(other, partnerIds[1]), [
      ...one.filter(({ key }) => events.has(key)).map(plain),
      ...births,
    ]);
  }, [snapshot, familyId, partnerIds, one, other, labels, t]);
};

const Ways = ({
  familyId,
  partnerIds,
}: {
  familyId: string;
  partnerIds: readonly [string, string];
}) => {
  const { t } = useTranslation("families");
  const labels = useLabels();
  const visits = useVisits(familyId, partnerIds);
  const journey = useJourney(visits);
  const { steps } = journey;
  const meet = steps.some(({ visit }) => visit.who === BOTH);
  const bothTravel = [0, 1].every((who) =>
    steps.some(({ visit }) => visit.who?.includes(who))
  );
  const places = new Set(steps.map(({ stop }) => stop.placeId));
  if (!(meet && bothTravel) || places.size < 2) {
    return null;
  }
  return (
    <RecordSection title={t("page.ways.title")}>
      <JourneyStage
        journey={journey}
        label={t("page.ways.label", {
          names: partnerIds.map((id) => labels.person(id, "short")).join(", "),
        })}
        playLabel={t("page.ways.play")}
        personIds={partnerIds}
      />
    </RecordSection>
  );
};

/**
 * Where two people came from, where they met and where they went on to
 * together: both lives on one map, for reading only.
 */
export const FamilyWays = ({
  familyId,
  partnerIds: [one, other],
}: {
  familyId: string;
  partnerIds: readonly [string | null, string | null];
}) => {
  const both = useMemo(
    () => (one && other ? ([one, other] as const) : null),
    [one, other]
  );
  return both ? <Ways familyId={familyId} partnerIds={both} /> : null;
};
