import { formatName, placeLabel } from "@urahn/core";
import type { LifeEvent, TargetKind, TreeSnapshot } from "@urahn/core";

import type { Route } from "../../state/router";

export interface RecordRef {
  kind: TargetKind;
  id: string;
}

/** The locale-bound pieces a record label is assembled from. */
export interface RecordWording {
  person: (personId: string) => string;
  eventTitle: (event: LifeEvent) => string;
  /** "Taufe von Johann Lindner". */
  eventOf: (title: string, who: string) => string;
  /** The parents of a child, as a statement: "Eltern von Anna". */
  parentsOf: (who: string) => string;
  kind: (kind: TargetKind) => string;
}

export interface RecordInfo {
  kind: TargetKind;
  id: string;
  /** `false` when the record no longer exists. */
  exists: boolean;
  label: string;
  route: Route | null;
}

const PAIR_SEPARATOR = " & ";

const partnerIdsOf = (snapshot: TreeSnapshot, familyId: string): string[] =>
  (snapshot.partnersByFamily.get(familyId) ?? []).map(
    (partner) => partner.personId
  );

const familyLabel = (
  snapshot: TreeSnapshot,
  familyId: string,
  wording: RecordWording
): string =>
  partnerIdsOf(snapshot, familyId)
    .map((id) => wording.person(id))
    .join(PAIR_SEPARATOR) || wording.kind("family");

/** The persons an event is about: principals, else the family's partners. */
export const eventPersonIds = (
  snapshot: TreeSnapshot,
  event: LifeEvent
): string[] => {
  const principals: string[] = [];
  for (const participant of snapshot.participantsByEvent.get(event.id) ?? []) {
    if (participant.role === "principal" && participant.personId) {
      principals.push(participant.personId);
    }
  }
  if (principals.length > 0 || !event.familyId) {
    return principals;
  }
  return partnerIdsOf(snapshot, event.familyId);
};

const findFamilyChild = (snapshot: TreeSnapshot, linkId: string) => {
  for (const children of snapshot.childrenByFamily.values()) {
    const match = children.find((child) => child.id === linkId);
    if (match) {
      return match;
    }
  }
  return null;
};

type Resolved = Pick<RecordInfo, "label" | "route"> | null;

const RESOLVERS: Record<
  TargetKind,
  (snapshot: TreeSnapshot, id: string, wording: RecordWording) => Resolved
> = {
  citation: (snapshot, id) => {
    const citation = snapshot.citations.get(id);
    const source = citation && snapshot.sources.get(citation.sourceId);
    if (!(citation && source)) {
      return null;
    }
    return {
      label: [source.abbreviation || source.title, citation.page]
        .filter(Boolean)
        .join(", "),
      route: { id: source.id, view: "sources" },
    };
  },
  event: (snapshot, id, wording) => {
    const event = snapshot.events.get(id);
    if (!event) {
      return null;
    }
    const personIds = eventPersonIds(snapshot, event);
    const who = personIds.map((personId) => wording.person(personId));
    const title = wording.eventTitle(event);
    const [first] = personIds;
    let route: Route | null = null;
    if (event.familyId) {
      route = { id: event.familyId, view: "families" };
    } else if (first) {
      route = { id: first, view: "person" };
    }
    return {
      label:
        who.length > 0
          ? wording.eventOf(title, who.join(PAIR_SEPARATOR))
          : title,
      route,
    };
  },
  family: (snapshot, id, wording) =>
    snapshot.families.has(id)
      ? {
          label: familyLabel(snapshot, id, wording),
          route: { id, view: "families" },
        }
      : null,
  family_child: (snapshot, id, wording) => {
    const link = findFamilyChild(snapshot, id);
    return link
      ? {
          label: wording.parentsOf(wording.person(link.childId)),
          route: { id: link.familyId, view: "families" },
        }
      : null;
  },
  media: (snapshot, id, wording) => {
    const item = snapshot.media.get(id);
    return item
      ? {
          label: item.title || item.originalName || wording.kind("media"),
          route: { id, view: "media" },
        }
      : null;
  },
  name: (snapshot, id, wording) => {
    const name = snapshot.names.get(id);
    return name
      ? {
          label: formatName(name) || wording.person(name.personId),
          route: { id: name.personId, view: "person" },
        }
      : null;
  },
  person: (snapshot, id, wording) =>
    snapshot.persons.has(id)
      ? { label: wording.person(id), route: { id, view: "person" } }
      : null,
  place: (snapshot, id) =>
    snapshot.places.has(id)
      ? { label: placeLabel(snapshot, id, 2), route: { id, view: "places" } }
      : null,
  repository: (snapshot, id) => {
    const repository = snapshot.repositories.get(id);
    return repository
      ? { label: repository.name, route: { view: "sources" } }
      : null;
  },
  source: (snapshot, id) => {
    const source = snapshot.sources.get(id);
    return source
      ? { label: source.title, route: { id, view: "sources" } }
      : null;
  },
};

/** Label and destination of any record a link or citation points at. */
export const describeRecord = (
  snapshot: TreeSnapshot,
  ref: RecordRef,
  wording: RecordWording
): RecordInfo => {
  const resolved = RESOLVERS[ref.kind](snapshot, ref.id, wording);
  return {
    exists: resolved !== null,
    id: ref.id,
    kind: ref.kind,
    label: resolved?.label ?? wording.kind(ref.kind),
    route: resolved?.route ?? null,
  };
};
