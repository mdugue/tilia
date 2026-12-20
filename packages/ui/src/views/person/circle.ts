import type {
  EventParticipant,
  LifeEvent,
  ParticipantRole,
  PersonAssociation,
  TreeSnapshot,
} from "@urahn/core";
import { childrenOf, parentsOf, partnersOf, siblingsOf } from "@urahn/core";

import { isWedding } from "../../lib/roles";

/**
 * One entry that puts someone next to the person: a godparent at their
 * baptism, or the person as a witness at someone else's wedding.
 */
export interface CircleOccasion {
  event: LifeEvent;
  participantId: string;
  role: ParticipantRole;
  roleDetail: string | null;
  /**
   * `"theirs"`: the other one attended an event of this person.
   * `"ours"`: this person attended an event of the other one.
   */
  side: "theirs" | "ours";
}

/** Someone from the person's circle who is in the tree. */
export interface CirclePerson {
  personId: string;
  /** The earliest entry, which names the tie. */
  first: CircleOccasion;
  occasions: CircleOccasion[];
}

/** A name from an entry that no person stands for yet. */
export interface CircleName {
  /** The name as written; entries that spell it alike are one name. */
  phrase: string;
  /** The earliest entry, which names the tie. */
  first: CircleOccasion;
  occasions: CircleOccasion[];
}

export interface PersonCircle {
  persons: CirclePerson[];
  names: CircleName[];
}

/** How someone of the close family stands to the person. */
export type Kin = "parent" | "partner" | "sibling" | "child";

/**
 * Parents, partners, siblings and children, each once, with their kin:
 * who the family section shows, and the circle's innermost orbit.
 */
export const familyOf = (
  snapshot: TreeSnapshot,
  personId: string
): { id: string; kin: Kin }[] => {
  const family = new Map<string, Kin>();
  const add = (id: string | null, kin: Kin) => {
    if (id && id !== personId && !family.has(id)) {
      family.set(id, kin);
    }
  };
  for (const link of parentsOf(snapshot, personId)) {
    add(link.parentId, "parent");
  }
  for (const link of partnersOf(snapshot, personId)) {
    add(link.partnerId, "partner");
  }
  for (const id of siblingsOf(snapshot, personId)) {
    add(id, "sibling");
  }
  for (const link of childrenOf(snapshot, personId)) {
    add(link.childId, "child");
  }
  return [...family].map(([id, kin]) => ({ id, kin }));
};

/** Whose event it is: its principals, or the partners of its family. */
export const principalsOf = (
  snapshot: TreeSnapshot,
  event: LifeEvent
): string[] => {
  if (event.familyId) {
    return (snapshot.partnersByFamily.get(event.familyId) ?? []).flatMap(
      (partner) => (partner.personId ? [partner.personId] : [])
    );
  }
  return (snapshot.participantsByEvent.get(event.id) ?? []).flatMap(
    (participant) =>
      participant.role === "principal" && participant.personId
        ? [participant.personId]
        : []
  );
};

/** The person's own events: those they lead and those of their unions. */
const ownEventsOf = (snapshot: TreeSnapshot, personId: string): LifeEvent[] => {
  const own = new Map<string, LifeEvent>();
  for (const participation of snapshot.participationsByPerson.get(personId) ??
    []) {
    const event = snapshot.events.get(participation.eventId);
    if (event && participation.role === "principal" && !event.familyId) {
      own.set(event.id, event);
    }
  }
  for (const familyId of snapshot.familiesByPartner.get(personId) ?? []) {
    for (const event of snapshot.eventsByFamily.get(familyId) ?? []) {
      own.set(event.id, event);
    }
  }
  return [...own.values()];
};

const occasionOf = (
  event: LifeEvent,
  participant: EventParticipant,
  side: CircleOccasion["side"]
): CircleOccasion => ({
  event,
  participantId: participant.id,
  role: participant.role,
  roleDetail: participant.roleDetail,
  side,
});

const byDate = (left: CircleOccasion, right: CircleOccasion): number =>
  (left.event.dateSortMin ?? Number.POSITIVE_INFINITY) -
  (right.event.dateSortMin ?? Number.POSITIVE_INFINITY);

/** Names written differently only in case and spacing are the same name. */
export const foldPhrase = (phrase: string): string =>
  phrase.trim().replaceAll(/\s+/gu, " ").toLocaleLowerCase();

/** Adds everyone tied to the person by hand, in either direction. */
const addTiedIds = (
  snapshot: TreeSnapshot,
  personId: string,
  into: Set<string>
): Set<string> => {
  for (const tie of snapshot.associationsByPerson.get(personId) ?? []) {
    into.add(tie.associateId);
  }
  for (const tie of snapshot.associationsByAssociate.get(personId) ?? []) {
    into.add(tie.personId);
  }
  return into;
};

/**
 * Everyone the entries name next to the person, outside the close family:
 * who attended the person's baptism, wedding or burial, and whose events
 * the person attended. Ties entered by hand are not repeated here; the
 * page shows them right above. Most frequent first.
 */
export const personCircle = (
  snapshot: TreeSnapshot,
  personId: string
): PersonCircle => {
  const close = addTiedIds(
    snapshot,
    personId,
    new Set([
      personId,
      ...familyOf(snapshot, personId).map((entry) => entry.id),
    ])
  );
  const persons = new Map<string, CircleOccasion[]>();
  const names = new Map<
    string,
    { phrase: string; occasions: CircleOccasion[] }
  >();
  const addPerson = (id: string, occasion: CircleOccasion) => {
    if (close.has(id)) {
      return;
    }
    const list = persons.get(id);
    if (list) {
      list.push(occasion);
    } else {
      persons.set(id, [occasion]);
    }
  };

  for (const event of ownEventsOf(snapshot, personId)) {
    for (const participant of snapshot.participantsByEvent.get(event.id) ??
      []) {
      if (participant.role === "principal") {
        continue;
      }
      const occasion = occasionOf(event, participant, "theirs");
      if (participant.personId) {
        addPerson(participant.personId, occasion);
        continue;
      }
      const phrase = participant.personPhrase?.trim();
      if (!phrase) {
        continue;
      }
      const key = foldPhrase(phrase);
      const name = names.get(key);
      if (name) {
        name.occasions.push(occasion);
      } else {
        names.set(key, { occasions: [occasion], phrase });
      }
    }
  }

  for (const participation of snapshot.participationsByPerson.get(personId) ??
    []) {
    const event = snapshot.events.get(participation.eventId);
    if (!event || participation.role === "principal") {
      continue;
    }
    const occasion = occasionOf(event, participation, "ours");
    for (const principalId of principalsOf(snapshot, event)) {
      addPerson(principalId, occasion);
    }
  }

  return {
    names: [...names.values()]
      .flatMap(({ phrase, occasions }) => {
        const [first, ...rest] = occasions.toSorted(byDate);
        return first ? [{ first, occasions: [first, ...rest], phrase }] : [];
      })
      .toSorted(
        (left, right) => right.occasions.length - left.occasions.length
      ),
    persons: [...persons.entries()]
      .flatMap(([id, occasions]) => {
        const [first, ...rest] = occasions.toSorted(byDate);
        return first
          ? [{ first, occasions: [first, ...rest], personId: id }]
          : [];
      })
      .toSorted(
        (left, right) =>
          right.occasions.length - left.occasions.length ||
          byDate(left.first, right.first)
      ),
  };
};

/** Church first, then the ties of everyday life, the rest last. */
export const ROLE_ORDER: readonly ParticipantRole[] = [
  "godparent",
  "witness",
  "officiant",
  "midwife",
  "informant",
  "friend",
  "neighbor",
  "other",
  "principal",
];

/** One entry of the circle, whatever put it there. */
export type CircleMember =
  /** A tie the person holds, edited on this page. */
  | { kind: "held"; key: string; tie: PersonAssociation }
  /** A tie another person holds to this one. */
  | { kind: "named"; key: string; tie: PersonAssociation }
  | { kind: "person"; key: string; entry: CirclePerson }
  | { kind: "name"; key: string; name: CircleName };

/**
 * The members of one kind: "Paten", "Trauzeugen", "Patenkinder". A tie
 * of the role "other" goes by its own words ("Vormund"), which then name
 * the group.
 */
export interface CircleGroup {
  key: string;
  role: ParticipantRole;
  /** `ours`: the person had this role for the members. */
  side: "theirs" | "ours";
  /** The witnesses of a wedding. */
  wedding: boolean;
  /** The words that name a group of the role "other". */
  words: string | null;
  members: CircleMember[];
}

interface GroupKey {
  role: ParticipantRole;
  side: "theirs" | "ours";
  wedding: boolean;
  words: string | null;
}

const groupKeyOf = (
  role: ParticipantRole,
  side: "theirs" | "ours",
  wedding: boolean,
  roleDetail: string | null
): GroupKey => {
  const words = role === "other" ? roleDetail?.trim() || null : null;
  return { role, side, wedding: role === "witness" && wedding, words };
};

const keyText = ({ role, side, wedding, words }: GroupKey): string =>
  `${side}:${role}:${wedding ? "wedding" : ""}:${words ? foldPhrase(words) : ""}`;

/**
 * The circle in groups by what the members were to the person, in the
 * order of `ROLE_ORDER`, theirs before ours: ties entered by hand and
 * what the entries say stand together. A member stands in the group of
 * their first entry; the line under them names the others.
 */
export const circleGroups = (
  snapshot: TreeSnapshot,
  personId: string
): CircleGroup[] => {
  const circle = personCircle(snapshot, personId);
  const groups = new Map<string, CircleGroup>();
  const place = (key: GroupKey, member: CircleMember) => {
    const text = keyText(key);
    const group = groups.get(text);
    if (group) {
      group.members.push(member);
      return;
    }
    groups.set(text, { ...key, key: text, members: [member] });
  };
  for (const tie of snapshot.associationsByPerson.get(personId) ?? []) {
    place(groupKeyOf(tie.role, "theirs", false, tie.roleDetail), {
      key: `held:${tie.id}`,
      kind: "held",
      tie,
    });
  }
  for (const tie of snapshot.associationsByAssociate.get(personId) ?? []) {
    place(groupKeyOf(tie.role, "ours", false, tie.roleDetail), {
      key: `named:${tie.id}`,
      kind: "named",
      tie,
    });
  }
  for (const entry of circle.persons) {
    const { first } = entry;
    place(
      groupKeyOf(
        first.role,
        first.side,
        isWedding(first.event.type),
        first.roleDetail
      ),
      {
        entry,
        key: `person:${entry.personId}`,
        kind: "person",
      }
    );
  }
  for (const name of circle.names) {
    const { first } = name;
    place(
      groupKeyOf(
        first.role,
        first.side,
        isWedding(first.event.type),
        first.roleDetail
      ),
      {
        key: `name:${foldPhrase(name.phrase)}`,
        kind: "name",
        name,
      }
    );
  }
  const rank = (group: CircleGroup): number =>
    ROLE_ORDER.indexOf(group.role) * 2 + (group.side === "ours" ? 1 : 0);
  return [...groups.values()].toSorted(
    (left, right) => rank(left) - rank(right)
  );
};

/** How many people stand around a person, as their card in a tree shows it. */
export interface CircleSize {
  /** Ties entered by hand and persons the entries name. */
  known: number;
  /** Names from the entries that no person stands for yet. */
  names: number;
}

/**
 * The size of a person's circle: ties in either direction and persons the
 * entries name count each person once; `null` when nobody stands there.
 */
export const circleSizeOf = (
  snapshot: TreeSnapshot,
  personId: string,
  circle: PersonCircle = personCircle(snapshot, personId)
): CircleSize | null => {
  const known = addTiedIds(
    snapshot,
    personId,
    new Set(circle.persons.map((entry) => entry.personId))
  );
  return known.size + circle.names.length > 0
    ? { known: known.size, names: circle.names.length }
    : null;
};

/** At most this many dots stand for a circle; a number says the rest. */
const MAX_CIRCLE_DOTS = 5;

/** A circle as dots: filled for who is known, hollow for names. */
export interface CircleDotRow {
  dots: ("known" | "name")[];
  /** The whole count, when the dots do not show everyone. */
  count: number | null;
}

/**
 * The dots a card shows for a person's circle, in tree, fan chart and
 * pedigree alike: known persons first, then names, at most five, and the
 * number of all when there are more.
 */
export const circleDots = (size: CircleSize): CircleDotRow => {
  const total = size.known + size.names;
  const shown = Math.min(total, MAX_CIRCLE_DOTS);
  const known = Math.min(size.known, shown);
  return {
    count: total > shown ? total : null,
    dots: [
      ...Array.from({ length: known }, () => "known" as const),
      ...Array.from({ length: shown - known }, () => "name" as const),
    ],
  };
};
