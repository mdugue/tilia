import { isBiological } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";

import { birthKey } from "../rings";

/*
 * Everyone as families joined to each other: who gets a box, who stands in
 * a partner's box, and which boxes a family joins. Nobody is drawn twice.
 */

/** A person's box, with the partners who have no family of their own in the tree. */
export interface KinBox {
  id: string;
  partners: string[];
}

interface KinChild {
  id: string;
  /** A tie that is not one of birth (step, foster): drawn dashed. */
  loose: boolean;
  /** Which of the partners in the parent's box they are from (from 1), where several have children. */
  from: number | null;
}

/** The children of one or two boxes, or siblings whose parents are not in the tree. */
export interface KinUnion {
  parents: string[];
  children: KinChild[];
}

export interface Kin {
  boxes: Map<string, KinBox>;
  unions: KinUnion[];
}

interface Couple {
  partners: string[];
  /** Each child, and whether they were born to one of the two. */
  children: Map<string, { born: boolean }>;
}

/** Every family once: two that name the same couple count as one. */
const couplesOf = (snapshot: TreeSnapshot): Couple[] => {
  const known = (id: string) => snapshot.persons.has(id);
  const couples = new Map<string, Couple>();
  const families = new Set([
    ...snapshot.partnersByFamily.keys(),
    ...snapshot.childrenByFamily.keys(),
  ]);
  for (const familyId of families) {
    const slots = (snapshot.partnersByFamily.get(familyId) ?? []).filter(
      ({ personId }) => known(personId)
    );
    const partners = [...new Set(slots.map(({ personId }) => personId))];
    const key =
      partners.length === 2 ? partners.toSorted().join(" ") : familyId;
    const couple = couples.get(key) ?? { children: new Map(), partners };
    couples.set(key, couple);
    for (const child of snapshot.childrenByFamily.get(familyId) ?? []) {
      const { childId, relationToPartner1, relationToPartner2 } = child;
      if (known(childId) && !partners.includes(childId)) {
        const born =
          slots.length === 0 ||
          slots.some(({ slot }) =>
            isBiological(slot === 1 ? relationToPartner1 : relationToPartner2)
          );
        couple.children.set(childId, { born });
      }
    }
  }
  return [...couples.values()].filter(
    ({ partners, children }) => partners.length + children.size > 1
  );
};

/**
 * Who stands in their partner's box: married once and without parents or
 * siblings in the tree, so no line but the partner's leads to them.
 */
const guestsOf = (couples: readonly Couple[]): Map<string, string> => {
  const isChild = new Set(
    couples.flatMap(({ children }) => [...children.keys()])
  );
  const unions = new Map<string, number>();
  for (const id of couples.flatMap(({ partners }) => partners)) {
    unions.set(id, (unions.get(id) ?? 0) + 1);
  }
  const alone = (id: string) => !isChild.has(id) && unions.get(id) === 1;
  const hosts = new Map<string, string>();
  for (const { partners } of couples) {
    const [first, second] = partners;
    if (first && second) {
      if (alone(second)) {
        hosts.set(second, first);
      } else if (alone(first)) {
        hosts.set(first, second);
      }
    }
  }
  return hosts;
};

/**
 * The place in their box of partners who have children there, where more
 * than one has: their children name it.
 */
const numbersOf = (
  couples: readonly Couple[],
  hosts: ReadonlyMap<string, string>,
  boxes: ReadonlyMap<string, KinBox>
): Map<string, number> => {
  const parents = new Set(
    couples
      .filter(({ children }) => children.size > 0)
      .flatMap(({ partners }) => partners.filter((id) => hosts.has(id)))
  );
  return new Map(
    [...boxes.values()]
      .filter(
        ({ partners }) => partners.filter((id) => parents.has(id)).length > 1
      )
      .flatMap(({ partners }) =>
        partners.map((id, index) => [id, index + 1] as const)
      )
  );
};

/** The families of `snapshot` as boxes and what joins them. */
export const kinOf = (snapshot: TreeSnapshot): Kin => {
  const couples = couplesOf(snapshot);
  const hosts = guestsOf(couples);
  const boxes = new Map<string, KinBox>();
  for (const id of snapshot.persons.keys()) {
    if (!hosts.has(id)) {
      boxes.set(id, { id, partners: [] });
    }
  }
  for (const [guest, host] of hosts) {
    boxes.get(host)?.partners.push(guest);
  }
  const numberOf = numbersOf(couples, hosts, boxes);
  const unions: KinUnion[] = [];
  /** All that hangs from the foot of one box hangs from one line. */
  const ofBox = new Map<string, KinUnion>();
  for (const { partners, children } of couples) {
    const parents = partners.filter((id) => !hosts.has(id));
    const guest = partners.find((id) => hosts.has(id));
    const [host] = parents;
    const from = guest ? (numberOf.get(guest) ?? null) : null;
    const own = [...children].map(([id, { born }]): KinChild => ({
      from,
      id,
      loose: !born,
    }));
    const shared = parents.length === 1 && host ? ofBox.get(host) : undefined;
    if (shared) {
      shared.children.push(...own);
    } else if (parents.length > 1 || own.length > 0) {
      const union = { children: own, parents };
      unions.push(union);
      if (parents.length === 1 && host) {
        ofBox.set(host, union);
      }
    }
  }
  for (const union of unions) {
    union.children.sort(
      (a, b) =>
        (a.from ?? 0) - (b.from ?? 0) ||
        birthKey(snapshot, a.id) - birthKey(snapshot, b.id)
    );
  }
  return { boxes, unions };
};
