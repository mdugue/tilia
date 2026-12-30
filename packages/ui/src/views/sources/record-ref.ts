import { fileNameOfPath, formatName, placeLabel } from "@urahn/core";
import type {
  FamilyChild,
  LifeEvent,
  TargetKind,
  TreeSnapshot,
} from "@urahn/core";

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

const childLinks = new WeakMap<TreeSnapshot, Map<string, FamilyChild>>();

/** A child's place in a family by its id, looked up in an index per tree. */
const findFamilyChild = (
  snapshot: TreeSnapshot,
  linkId: string
): FamilyChild | null => {
  let index = childLinks.get(snapshot);
  if (!index) {
    index = new Map(
      [...snapshot.childrenByFamily.values()].flatMap((children) =>
        children.map((child) => [child.id, child] as const)
      )
    );
    childLinks.set(snapshot, index);
  }
  return index.get(linkId) ?? null;
};

/** The persons a record speaks of: nobody for a place or a file. */
export const personIdsOf = (
  snapshot: TreeSnapshot,
  ref: RecordRef
): string[] => {
  if (ref.kind === "person") {
    return [ref.id];
  }
  if (ref.kind === "name") {
    const name = snapshot.names.get(ref.id);
    return name ? [name.personId] : [];
  }
  if (ref.kind === "event") {
    const event = snapshot.events.get(ref.id);
    return event ? eventPersonIds(snapshot, event) : [];
  }
  if (ref.kind === "family") {
    return partnerIdsOf(snapshot, ref.id);
  }
  const link =
    ref.kind === "family_child" ? findFamilyChild(snapshot, ref.id) : null;
  return link ? [link.childId] : [];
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
          label:
            item.title ||
            fileNameOfPath(item.originalName ?? "") ||
            wording.kind("media"),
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

/** What one link says about the record it is grouped under. */
export type ProvedClaim =
  | { kind: "self" }
  | { kind: "name"; primary: boolean; label: string }
  | { kind: "parents" }
  | { kind: "event"; event: LifeEvent };

/** The links of a citation that concern one record, a person mostly. */
export interface ProvedGroup<Link> {
  head: RecordRef;
  items: { link: Link; claim: ProvedClaim }[];
}

const headOf = (
  snapshot: TreeSnapshot,
  ref: RecordRef
): { head: RecordRef; claim: ProvedClaim } => {
  if (ref.kind === "name") {
    const name = snapshot.names.get(ref.id);
    if (name) {
      const primary =
        snapshot.namesByPerson.get(name.personId)?.[0]?.id === name.id;
      return {
        claim: { kind: "name", label: formatName(name), primary },
        head: { id: name.personId, kind: "person" },
      };
    }
  }
  if (ref.kind === "family_child") {
    const link = findFamilyChild(snapshot, ref.id);
    if (link) {
      return {
        claim: { kind: "parents" },
        head: { id: link.childId, kind: "person" },
      };
    }
  }
  if (ref.kind === "event") {
    const event = snapshot.events.get(ref.id);
    if (event) {
      const [first] = eventPersonIds(snapshot, event);
      if (event.familyId) {
        return {
          claim: { event, kind: "event" },
          head: { id: event.familyId, kind: "family" },
        };
      }
      if (first) {
        return {
          claim: { event, kind: "event" },
          head: { id: first, kind: "person" },
        };
      }
    }
  }
  return { claim: { kind: "self" }, head: ref };
};

/**
 * The links of a citation by the record they speak of: a person with their
 * name, parents and events, a union with its events. A chart proves
 * hundreds of statements, and a list of them one by one would repeat each
 * name as often as its person has statements.
 */
export const groupProved = <
  Link extends { targetKind: TargetKind; targetId: string },
>(
  snapshot: TreeSnapshot,
  links: readonly Link[]
): ProvedGroup<Link>[] => {
  const groups = new Map<string, ProvedGroup<Link>>();
  for (const link of links) {
    const { head, claim } = headOf(snapshot, {
      id: link.targetId,
      kind: link.targetKind,
    });
    const key = `${head.kind}:${head.id}`;
    const group = groups.get(key) ?? { head, items: [] };
    group.items.push({ claim, link });
    groups.set(key, group);
  }
  return [...groups.values()];
};
