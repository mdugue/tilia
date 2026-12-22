import {
  birthOf,
  deathOf,
  displayName,
  formatName,
  relativesOf,
} from "@urahn/core";
import type {
  AddedToPerson,
  KinRelation,
  LifeEvent,
  Locale,
  PersonGains,
  TreeSnapshot,
} from "@urahn/core";
import type { TFunction } from "i18next";
import { useMemo } from "react";

import { useLocale, useTranslation } from "../../i18n";
import { lifespanOf } from "../../lib/event-year";
import { eventTitle, whenAndWhere } from "../../lib/labels";

/** Names shown before "3 weitere Personen" stands for the rest. */
const MOST_NAMES = 3;

/** One statement about a person, as the page sets it beside another one. */
export interface PersonFact {
  key: "birth" | "death" | KinRelation;
  label: string;
  value: string;
  /** What two of these are compared by: everyone, in no order. */
  says: string;
}

/** How persons, names and events of either tree read on the page. */
export interface MergeWords {
  locale: Locale;
  person: (snapshot: TreeSnapshot, personId: string) => string;
  lifespan: (snapshot: TreeSnapshot, personId: string) => string;
  /** "Anna, Karl und 3 weitere Personen". */
  persons: (snapshot: TreeSnapshot, personIds: readonly string[]) => string;
  facts: (snapshot: TreeSnapshot, personId: string) => PersonFact[];
  event: (snapshot: TreeSnapshot, event: LifeEvent) => string;
  when: (snapshot: TreeSnapshot, event: LifeEvent) => string;
  /** Names and events, each in words. */
  items: (snapshot: TreeSnapshot, items: AddedToPerson) => string[];
  /** What else comes with a person: citations, notes, pictures. */
  extras: (gains: PersonGains) => string[];
}

const wordsIn = (
  locale: Locale,
  t: TFunction<"transfer">,
  translate: TFunction
): MergeWords => {
  const list = new Intl.ListFormat(locale, { type: "conjunction" });
  const person: MergeWords["person"] = (snapshot, personId) =>
    displayName(snapshot, personId) || t("common:unnamedPerson");
  const persons: MergeWords["persons"] = (snapshot, personIds) => {
    // One more name takes no more room than saying that there is one.
    const shown =
      personIds.length > MOST_NAMES + 1
        ? personIds.slice(0, MOST_NAMES)
        : personIds;
    const more = personIds.length - shown.length;
    return list.format([
      ...shown.map((id) => person(snapshot, id)),
      ...(more > 0 ? [t("merge.facts.more", { count: more })] : []),
    ]);
  };
  const event: MergeWords["event"] = (snapshot, entry) =>
    [
      eventTitle(entry, translate),
      [
        entry.value,
        entry.description,
        entry.cause,
        whenAndWhere(snapshot, entry, locale),
      ]
        .filter(Boolean)
        .join(", "),
    ]
      .filter(Boolean)
      .join(" ");
  const relatives = (
    snapshot: TreeSnapshot,
    personId: string,
    relation: KinRelation
  ): Pick<PersonFact, "says" | "value"> => {
    const found = relativesOf(snapshot, personId).flatMap(([kind, id]) =>
      kind === relation ? [id] : []
    );
    const ids = [...new Set(found)];
    return {
      says: ids
        .map((id) => person(snapshot, id))
        .toSorted()
        .join("\n"),
      value: persons(snapshot, ids),
    };
  };
  const dated = (
    snapshot: TreeSnapshot,
    entry: LifeEvent | undefined
  ): Pick<PersonFact, "says" | "value"> => {
    const value = whenAndWhere(snapshot, entry, locale);
    return { says: value, value };
  };
  return {
    event,
    extras: (gains) => [
      ...(gains.citations > 0
        ? [t("merge.gains.citations", { count: gains.citations })]
        : []),
      ...(gains.notes > 0
        ? [t("merge.gains.notes", { count: gains.notes })]
        : []),
      ...(gains.media > 0
        ? [t("merge.gains.media", { count: gains.media })]
        : []),
      ...(gains.isPatched ? [t("merge.gains.details")] : []),
    ],
    facts: (snapshot, personId) => {
      const birth = birthOf(snapshot, personId);
      const death = deathOf(snapshot, personId);
      const facts: PersonFact[] = [
        {
          key: "birth",
          label: t(`domain:eventType.${birth?.type ?? "birth"}`),
          ...dated(snapshot, birth),
        },
        {
          key: "death",
          label: t(`domain:eventType.${death?.type ?? "death"}`),
          ...dated(snapshot, death),
        },
        {
          key: "parent",
          label: t("merge.facts.parents"),
          ...relatives(snapshot, personId, "parent"),
        },
        {
          key: "partner",
          label: t("merge.facts.partners"),
          ...relatives(snapshot, personId, "partner"),
        },
        {
          key: "child",
          label: t("merge.facts.children"),
          ...relatives(snapshot, personId, "child"),
        },
      ];
      return facts;
    },
    items: (snapshot, { events, names }) => [
      ...names.flatMap((id) => {
        const name = snapshot.names.get(id);
        return name ? [formatName(name, "full", snapshot.nameScript)] : [];
      }),
      ...events.flatMap((id) => {
        const entry = snapshot.events.get(id);
        return entry ? [event(snapshot, entry)] : [];
      }),
    ],
    lifespan: (snapshot, personId) => lifespanOf(snapshot, personId, locale),
    locale,
    person,
    persons,
    when: (snapshot, entry) => whenAndWhere(snapshot, entry, locale),
  };
};

export const useMergeWords = (): MergeWords => {
  const locale = useLocale();
  const { t } = useTranslation("transfer");
  const { t: translate } = useTranslation();
  return useMemo(() => wordsIn(locale, t, translate), [locale, t, translate]);
};
