import type {
  EventParticipant,
  LifeEvent,
  ParticipantRole,
  TreeSnapshot,
} from "@urahn/core";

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

/** Parents, siblings, partners and children: who the family section shows. */
const closeFamilyOf = (
  snapshot: TreeSnapshot,
  personId: string
): Set<string> => {
  const close = new Set<string>([personId]);
  const addFamily = (familyId: string) => {
    for (const partner of snapshot.partnersByFamily.get(familyId) ?? []) {
      if (partner.personId) {
        close.add(partner.personId);
      }
    }
    for (const child of snapshot.childrenByFamily.get(familyId) ?? []) {
      close.add(child.childId);
    }
  };
  for (const link of snapshot.familiesByChild.get(personId) ?? []) {
    addFamily(link.familyId);
  }
  for (const familyId of snapshot.familiesByPartner.get(personId) ?? []) {
    addFamily(familyId);
  }
  return close;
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
  const close = closeFamilyOf(snapshot, personId);
  for (const tie of snapshot.associationsByPerson.get(personId) ?? []) {
    close.add(tie.associateId);
  }
  for (const tie of snapshot.associationsByAssociate.get(personId) ?? []) {
    close.add(tie.personId);
  }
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
