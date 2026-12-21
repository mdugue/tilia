import {
  canMergePersons,
  displayName,
  eventSaysNoMore,
  formatName,
  nameSaysNoMore,
  pairRelatives,
  personWeight,
  primaryName,
  principalEvent,
  relativesOf,
} from "@urahn/core";
import type {
  EventType,
  LifeEvent,
  KinRelation,
  Sex,
  TreeSnapshot,
} from "@urahn/core";

import type { Locale } from "../../i18n";
import { lifespanOf } from "../../lib/event-year";
import { whenAndWhere } from "../../lib/labels";

/** Someone the comparison names. */
export interface ComparedPerson {
  personId: string;
  name: string;
  lifespan: string;
  sex: Sex;
}

/** What one record states: the id of the row, and how it reads. */
export interface FieldValue {
  id: string;
  text: string;
}

const LIFE_EVENTS = [
  "birth",
  "baptism",
  "death",
  "burial",
  "cremation",
] as const satisfies readonly EventType[];

export type FieldKey =
  | "portrait"
  | "name"
  | "sex"
  | (typeof LIFE_EVENTS)[number];

/** One statement of both records, next to each other. */
export interface ComparedField {
  key: FieldKey;
  values: readonly [FieldValue | null, FieldValue | null];
  /** The value that leads at first; `null` where there is nothing to choose. */
  choice: string | null;
}

/** The relatives of one kind: who both records share, and who only one has. */
export interface ComparedRelatives {
  relation: KinRelation;
  shared: ComparedPerson[];
  first: ComparedPerson[];
  second: ComparedPerson[];
}

/** What the comparison of a possible duplicate shows, taken when it opens. */
export interface Comparison {
  sides: readonly [ComparedPerson, ComparedPerson];
  /** The record the other one is merged into; its links stay valid. */
  keepId: string;
  mergeable: boolean;
  fields: ComparedField[];
  relatives: ComparedRelatives[];
  /** Relatives who are probably one person: of the first → of the second. */
  same: Readonly<Record<string, string>>;
}

/** The fuller record stays; the first on a tie. */
export const keptByDefault = (
  snapshot: TreeSnapshot,
  first: string,
  second: string
): string =>
  personWeight(snapshot, second) > personWeight(snapshot, first)
    ? second
    : first;

const comparedPerson = (
  snapshot: TreeSnapshot,
  personId: string,
  locale: Locale,
  unnamed: string
): ComparedPerson => ({
  lifespan: lifespanOf(snapshot, personId, locale),
  name: displayName(snapshot, personId) || unnamed,
  personId,
  sex: snapshot.persons.get(personId)?.sex ?? "U",
});

/** Days a date leaves open; an event without a date leaves everything open. */
const openDays = (event: LifeEvent): number =>
  event.dateSortMin === null || event.dateSortMax === null
    ? Number.POSITIVE_INFINITY
    : event.dateSortMax - event.dateSortMin;

const knownSex = (sex: Sex | undefined): Sex | null =>
  sex && sex !== "U" ? sex : null;

const relativeIds = (
  snapshot: TreeSnapshot,
  personId: string,
  relation: KinRelation
): Set<string> =>
  new Set(
    relativesOf(snapshot, personId).flatMap(([kind, id]) =>
      kind === relation ? [id] : []
    )
  );

const RELATIONS: readonly KinRelation[] = ["parent", "partner", "child"];

/**
 * Both records as they are now: after the merge one of them is gone, and
 * the dialog still shows both while it fades out.
 */
export const comparisonOf = (
  snapshot: TreeSnapshot,
  first: string,
  second: string,
  locale: Locale,
  unnamed: string
): Comparison => {
  const keepId = keptByDefault(snapshot, first, second);
  const ids = [first, second] as const;
  /** The value of the record that stays, for what differs. */
  const ofKept = (a: string, b: string): string => (keepId === first ? a : b);

  const nameField = (): ComparedField => {
    const [a, b] = [
      primaryName(snapshot, first),
      primaryName(snapshot, second),
    ];
    return {
      choice:
        a && b && !nameSaysNoMore(a, b) && !nameSaysNoMore(b, a)
          ? ofKept(a.id, b.id)
          : null,
      key: "name",
      values: [
        a ? { id: a.id, text: formatName(a, "full") || unnamed } : null,
        b ? { id: b.id, text: formatName(b, "full") || unnamed } : null,
      ],
    };
  };

  const eventField = (key: (typeof LIFE_EVENTS)[number]): ComparedField => {
    const [a, b] = [
      principalEvent(snapshot, first, [key]),
      principalEvent(snapshot, second, [key]),
    ];
    const value = (event: LifeEvent | undefined): FieldValue | null =>
      event
        ? { id: event.id, text: whenAndWhere(snapshot, event, locale) }
        : null;
    let choice: string | null = null;
    if (a && b && !eventSaysNoMore(a, b) && !eventSaysNoMore(b, a)) {
      const difference = openDays(a) - openDays(b);
      // The closer date leads, as "3 March 1856" does before "1856".
      choice =
        Number.isNaN(difference) || difference === 0
          ? ofKept(a.id, b.id)
          : ([a.id, b.id][difference < 0 ? 0 : 1] ?? null);
    }
    return { choice, key, values: [value(a), value(b)] };
  };

  /** Shown only where the two differ: there is nothing to say otherwise. */
  const plainField = (
    key: "portrait" | "sex",
    values: readonly [string | null, string | null]
  ): ComparedField[] => {
    const [a, b] = values;
    return a && b && a !== b
      ? [
          {
            choice: ofKept(a, b),
            key,
            values: [
              { id: a, text: "" },
              { id: b, text: "" },
            ],
          },
        ]
      : [];
  };
  const [one, two] = ids.map((id) => snapshot.persons.get(id));

  const shown = (list: Iterable<string>) =>
    [...list].map((id) => comparedPerson(snapshot, id, locale, unnamed));
  const relativesIn = (relation: KinRelation): ComparedRelatives => {
    const ofFirst = relativeIds(snapshot, first, relation);
    const ofSecond = relativeIds(snapshot, second, relation);
    return {
      first: shown([...ofFirst].filter((id) => !ofSecond.has(id))),
      relation,
      second: shown([...ofSecond].filter((id) => !ofFirst.has(id))),
      shared: shown([...ofFirst].filter((id) => ofSecond.has(id))),
    };
  };

  return {
    fields: [
      ...plainField("portrait", [
        one?.primaryMediaId ?? null,
        two?.primaryMediaId ?? null,
      ]),
      nameField(),
      ...plainField("sex", [knownSex(one?.sex), knownSex(two?.sex)]),
      ...LIFE_EVENTS.map(eventField).filter(
        ({ values, key }) =>
          key === "birth" || key === "death" || values.some(Boolean)
      ),
    ],
    keepId,
    mergeable: canMergePersons(snapshot, first, second),
    relatives: RELATIONS.map(relativesIn),
    same: Object.fromEntries(
      pairRelatives(snapshot, first, second).map((pair) => [
        pair.first,
        pair.second,
      ])
    ),
    sides: [
      comparedPerson(snapshot, first, locale, unnamed),
      comparedPerson(snapshot, second, locale, unnamed),
    ],
  };
};
