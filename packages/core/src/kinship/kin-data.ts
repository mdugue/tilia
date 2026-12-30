import { buildIndex } from "tree-utile/graph";
import type {
  CoupleInput,
  Issue,
  KinData,
  KinIndex,
  ParentChildInput,
  PersonInput,
} from "tree-utile/graph";
import type {
  CoupleType,
  DatePoint as KinDatePoint,
  DateSpec,
  Gender,
  ParentLink,
} from "tree-utile/type";

import { fromCanonical, toJdn } from "../dates";
import type { DatePoint, DateQualifier, HistoricalDate } from "../dates";
import { gregorianFromJdn } from "../dates/jdn";
import type { FamilyType, ParentRelation, Sex } from "../schema";
import { principalEvent, relationIn } from "../snapshot/selectors";
import type { LifeEvent, TreeSnapshot } from "../snapshot/types";
import { unionEndOf, unionStartOf } from "../snapshot/union";

/*
 * Urahn's tree as input for the tree-utile kinship library: persons with
 * sex and vital dates, one parent link per child and partner of a family,
 * one couple per family with two partners. Names never leave the snapshot.
 */

const GENDERS: Record<Sex, Gender> = {
  F: "female",
  M: "male",
  U: "unknown",
  X: "diverse",
};

const PARENT_LINKS: Record<ParentRelation, ParentLink> = {
  adopted: "adoptive",
  biological: "biological",
  foster: "foster",
  guardian: "guardian",
  step: "step",
  unknown: "unknown",
};

const COUPLE_TYPES: Record<FamilyType, CoupleType> = {
  civil_union: "civilUnion",
  marriage: "marriage",
  unknown: "unknown",
  unmarried: "partnership",
};

/** Closest bond first; used when one child–parent pair has several links. */
const LINK_ORDER: readonly ParentLink[] = [
  "biological",
  "unknown",
  "adoptive",
  "foster",
  "guardian",
  "step",
];

type Approximation = "about" | "estimated" | "calculated";

const APPROXIMATIONS: Record<DateQualifier, Approximation | undefined> = {
  ABOUT: "about",
  CALCULATED: "calculated",
  ESTIMATED: "estimated",
  EXACT: undefined,
};

const PLACEHOLDER_PREFIX = "placeholder:";

/**
 * Id of a stand-in parent for a family whose children have no recorded
 * parent at all. Two of them make the children full siblings.
 */
const placeholderId = (familyId: string, slot: number): string =>
  `${PLACEHOLDER_PREFIX}${familyId}:${slot}`;

/** Whether a person id of a kinship path is such a stand-in parent. */
export const isPlaceholderId = (personId: string): boolean =>
  personId.startsWith(PLACEHOLDER_PREFIX);

/**
 * A Gregorian point as is; `null` when it has to be converted by day. A full
 * date always is: the library leaves a couple out whose wedding day does not
 * exist ("31 FEB 1850"), and with it the couple itself.
 */
const plainPoint = (point: DatePoint): KinDatePoint | null => {
  if (point.calendar !== "GREGORIAN" || point.bce) {
    return null;
  }
  const year = point.dualYear ?? point.year;
  if (point.month === undefined) {
    return { year };
  }
  return point.day === undefined ? { month: point.month, year } : null;
};

const earliest = (point: DatePoint): KinDatePoint =>
  plainPoint(point) ?? gregorianFromJdn(toJdn(point).min);

const latest = (point: DatePoint): KinDatePoint =>
  plainPoint(point) ?? gregorianFromJdn(toJdn(point).max);

const pointSpec = (point: DatePoint, qualifier: DateQualifier): DateSpec => {
  const range = toJdn(point);
  const plain =
    plainPoint(point) ??
    (range.min === range.max ? gregorianFromJdn(range.min) : null);
  if (plain) {
    const approx = APPROXIMATIONS[qualifier];
    return approx ? { approx, on: plain } : { on: plain };
  }
  return {
    between: [gregorianFromJdn(range.min), gregorianFromJdn(range.max)],
  };
};

/** `undefined` for free text and for periods, which say nothing certain. */
const toDateSpec = (date: HistoricalDate): DateSpec | undefined => {
  if (date.kind === "point") {
    return pointSpec(date.date, date.qualifier);
  }
  if (date.kind === "before") {
    return { before: earliest(date.date) };
  }
  if (date.kind === "after") {
    return { after: latest(date.date) };
  }
  if (date.kind === "between") {
    return { between: [earliest(date.from), latest(date.to)] };
  }
  return undefined;
};

const dateOf = (event: LifeEvent | undefined): DateSpec | undefined =>
  event?.dateValue ? toDateSpec(fromCanonical(event.dateValue)) : undefined;

const DEATH_EVENTS = ["death", "burial", "cremation"] as const;

const toPerson = (
  snapshot: TreeSnapshot,
  person: { id: string; sex: Sex; isLiving: boolean | null }
): PersonInput<string> => {
  const born = dateOf(principalEvent(snapshot, person.id, ["birth"]));
  const died = dateOf(principalEvent(snapshot, person.id, ["death"]));
  const deceased =
    person.isLiving === false ||
    principalEvent(snapshot, person.id, DEATH_EVENTS) !== undefined;
  return {
    gender: GENDERS[person.sex],
    id: person.id,
    ...(born ? { born } : {}),
    ...(died ? { died } : {}),
    ...(deceased ? { deceased: true } : {}),
  };
};

const closerLink = (a: ParentLink, b: ParentLink): ParentLink =>
  LINK_ORDER.indexOf(a) <= LINK_ORDER.indexOf(b) ? a : b;

/** The library drops all parents of a kind once a child has more of it. */
const PARENTS_PER_LINK = 2;

/** Both count as descent by birth; one takes in what the other has no room for. */
const OTHER_BIRTH_LINK: Partial<Record<ParentLink, ParentLink>> = {
  biological: "unknown",
  unknown: "biological",
};

/**
 * At most two parents of a kind for each child. Sources that disagree name a
 * third biological parent: at most two of them are right, so the further ones
 * are parents whose bond is not known, and all of them are still related.
 */
const withinLimits = (
  links: Iterable<ParentChildInput<string>>
): ParentChildInput<string>[] => {
  const taken = new Map<string, number>();
  return [...links].flatMap(({ child, parent, type: recorded }) => {
    const type = [recorded, OTHER_BIRTH_LINK[recorded]].find(
      (each) => each && (taken.get(`${child}|${each}`) ?? 0) < PARENTS_PER_LINK
    );
    if (!type) {
      return [];
    }
    const key = `${child}|${type}`;
    taken.set(key, (taken.get(key) ?? 0) + 1);
    return [{ child, parent, type }];
  });
};

/**
 * One link per child and parent. A pair recorded in several families (for
 * example as a step-child in one and adopted in another) keeps the closest
 * bond, because the library allows only one open link per pair.
 */
const collectParentLinks = (
  snapshot: TreeSnapshot,
  placeholders: PersonInput<string>[]
): ParentChildInput<string>[] => {
  const links = new Map<string, ParentChildInput<string>>();
  const add = (parent: string, child: string, type: ParentLink): void => {
    const key = `${parent}|${child}`;
    const known = links.get(key);
    links.set(key, {
      child,
      parent,
      type: known ? closerLink(known.type, type) : type,
    });
  };
  for (const [familyId, children] of snapshot.childrenByFamily) {
    const partners = snapshot.partnersByFamily.get(familyId) ?? [];
    if (partners.length === 0 && children.length > 1) {
      const standIns = [placeholderId(familyId, 1), placeholderId(familyId, 2)];
      for (const id of standIns) {
        placeholders.push({ id, placeholder: true });
        for (const child of children) {
          add(id, child.childId, "unknown");
        }
      }
    }
    for (const child of children) {
      for (const partner of partners) {
        const relation = relationIn(child, partner.slot);
        add(partner.personId, child.childId, PARENT_LINKS[relation]);
      }
    }
  }
  return withinLimits(links.values());
};

const collectCouples = (snapshot: TreeSnapshot): CoupleInput<string>[] => {
  const couples: CoupleInput<string>[] = [];
  for (const family of snapshot.families.values()) {
    const [first, second] = snapshot.partnersByFamily.get(family.id) ?? [];
    if (!(first && second) || first.personId === second.personId) {
      continue;
    }
    const start = dateOf(unionStartOf(snapshot, family.id));
    const ending = unionEndOf(snapshot, family.id);
    const endDate = dateOf(ending);
    couples.push({
      id: family.id,
      partners: [first.personId, second.personId],
      type: COUPLE_TYPES[family.type],
      ...(start ? { start } : {}),
      ...(ending
        ? {
            end: { reason: ending.type, ...(endDate ? { date: endDate } : {}) },
          }
        : {}),
    });
  }
  return couples;
};

/** The snapshot's persons, parent links and couples in the library's shape. */
export const toKinData = (snapshot: TreeSnapshot): KinData<string> => {
  const placeholders: PersonInput<string>[] = [];
  const parentChild = collectParentLinks(snapshot, placeholders);
  const persons = [...snapshot.persons.values()].map((person) =>
    toPerson(snapshot, person)
  );
  return {
    couples: collectCouples(snapshot),
    parentChild,
    persons: [...persons, ...placeholders],
  };
};

export interface KinGraph {
  index: KinIndex<string>;
  /** Records the library left out, e.g. an ancestry cycle. */
  issues: readonly Issue<string>[];
}

const graphs = new WeakMap<TreeSnapshot, KinGraph>();

/**
 * The kinship index of a snapshot. Built on first use and kept as long as
 * the snapshot lives; a snapshot is immutable and replaced after each write.
 */
export const kinGraphOf = (snapshot: TreeSnapshot): KinGraph => {
  let graph = graphs.get(snapshot);
  if (!graph) {
    const { index, issues } = buildIndex(toKinData(snapshot));
    graph = { index, issues };
    graphs.set(snapshot, graph);
  }
  return graph;
};
