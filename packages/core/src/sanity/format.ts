import { formatYear, formatYearSpan } from "../dates/years";
import { displayName } from "../snapshot/selectors";
import type { TreeSnapshot } from "../snapshot/types";
import { eventTypeLabel } from "./labels";
import type { SanityLocale } from "./labels";
import { name, plural } from "./template";
import type { SanityMessage, Template } from "./template";
import { spanish } from "./texts-es";
import { french } from "./texts-fr";
import { portuguese } from "./texts-pt";
import type { SanityCode, SanityIssue } from "./types";

export type { SanityMessage } from "./template";

/** "12 Jahre" (nominative / accusative). */
const jahre = (count: number): string => plural(count, "Jahr", "Jahre");
/** "mit 12 Jahren" (dative). */
const jahren = (count: number): string => plural(count, "Jahr", "Jahren");
const tage = (count: number): string => plural(count, "Tag", "Tage");
const years = (count: number): string => plural(count, "year", "years");
const days = (count: number): string => plural(count, "day", "days");

const geboren = (when: string): string =>
  when ? `geboren ${when}` : "Geburt nicht bekannt";
const born = (when: string): string =>
  when ? `born ${when}` : "birth not known";

const GERMAN: Record<SanityCode, Template> = {
  age_over_limit: (a) => ({
    detail: `${name(a, 0)} wäre mindestens ${jahre(a.num("age"))} alt geworden (Grenzwert ${a.num("limit")}).`,
    title: `Alter von ${jahren(a.num("age"))}`,
  }),
  baptism_before_birth: (a) => ({
    detail: `Die Taufe von ${name(a, 0)} liegt mindestens ${tage(a.num("days"))} vor der Geburt.`,
    title: "Taufe vor der Geburt",
  }),
  birth_after_death: (a) => ({
    detail: `Für ${name(a, 0)} ist die Geburt ${a.year("birthYear")} eingetragen, der Tod aber schon ${a.year("deathYear")}.`,
    title: "Geburt nach dem Tod",
  }),
  burial_before_death: (a) => ({
    detail: `Die Bestattung von ${name(a, 0)} liegt mindestens ${tage(a.num("days"))} vor dem Tod.`,
    title: "Bestattung vor dem Tod",
  }),
  child_after_father_death: (a) => ({
    detail: `${name(a, 0)} wurde ${a.year("childYear")} geboren, mehr als zehn Monate nach dem Tod des Vaters ${name(a, 1)} (${a.year("deathYear")}).`,
    title: "Geburt lange nach dem Tod des Vaters",
  }),
  child_after_mother_death: (a) => ({
    detail: `${name(a, 0)} wurde ${a.year("childYear")} geboren, der Tod der Mutter ${name(a, 1)} ist aber schon für ${a.year("deathYear")} eingetragen.`,
    title: "Geburt nach dem Tod der Mutter",
  }),
  child_before_parent_birth: (a) => ({
    detail: `${name(a, 0)} (geboren ${a.year("childYear")}) ist älter als der Elternteil ${name(a, 1)} (geboren ${a.year("parentYear")}).`,
    title: "Kind älter als Elternteil",
  }),
  cycle_in_ancestry: (a) => ({
    detail: `${name(a, 0)} taucht unter den eigenen Vorfahren auf.`,
    title: "Abstammung im Kreis",
  }),
  duplicate_candidate: (a) => ({
    detail: `${name(a, 0)} (${geboren(a.years("birth"))}) und ${name(a, 1)} (${geboren(a.years("otherBirth"))}) könnten dieselbe Person sein.`,
    title: "Mögliches Duplikat",
  }),
  duplicate_family: (a) => ({
    detail: `Für ${name(a, 0)} und ${name(a, 1)} sind ${a.num("count") === 2 ? "zwei" : a.num("count")} Familien angelegt. Ein Paar ist eine Familie, auch nach einer Scheidung und einer zweiten Heirat. Zusammengeführt stehen alle Kinder beieinander.`,
    title: "Doppelte Familie",
  }),
  event_after_death: (a) => ({
    detail: `${a.event} (${a.year("eventYear")}) von ${name(a, 0)} liegt nach dem Tod (${a.year("deathYear")}).`,
    title: `${a.event} nach dem Tod`,
  }),
  event_before_birth: (a) => ({
    detail: `${a.event} (${a.year("eventYear")}) von ${name(a, 0)} liegt vor der Geburt (${a.year("birthYear")}).`,
    title: `${a.event} vor der Geburt`,
  }),
  event_no_source: (a) => ({
    detail: `${a.event} von ${a.names.join(" und ")} hat noch keinen Beleg.`,
    title: `${a.event} ohne Beleg`,
  }),
  father_too_old: (a) => ({
    detail: `${name(a, 0)} war bei der Geburt von ${name(a, 1)} mindestens ${jahre(a.num("age"))} alt (Grenzwert ${a.num("limit")}).`,
    title: `Vater mit ${jahren(a.num("age"))}`,
  }),
  marriage_after_death: (a) => ({
    detail: `Die Heirat von ${name(a, 0)} (${a.year("marriageYear")}) liegt nach dem Tod (${a.year("deathYear")}).`,
    title: "Heirat nach dem Tod",
  }),
  marriage_before_birth: (a) => ({
    detail: `Die Heirat von ${name(a, 0)} (${a.year("marriageYear")}) liegt vor der Geburt (${a.year("birthYear")}).`,
    title: "Heirat vor der Geburt",
  }),
  marriage_too_young: (a) => ({
    detail: `${name(a, 0)} war bei der Heirat etwa ${jahre(a.num("age"))} alt (Grenzwert ${a.num("limit")}).`,
    title: `Heirat mit ${jahren(a.num("age"))}`,
  }),
  media_files_missing: (a) => ({
    detail:
      a.num("count") === 1
        ? "Ein Medium ist eingetragen, aber seine Datei ist nicht im Projekt. Füge sie bei den Medien hinzu: Urahn erkennt sie am Dateinamen."
        : `${a.num("count")} Medien sind eingetragen, aber ihre Dateien sind nicht im Projekt. Füge sie bei den Medien hinzu: Urahn erkennt sie am Dateinamen.`,
    title:
      a.num("count") === 1
        ? "Eine Datei fehlt"
        : `${a.num("count")} Dateien fehlen`,
  }),
  mother_too_old: (a) => ({
    detail: `${name(a, 0)} war bei der Geburt von ${name(a, 1)} mindestens ${jahre(a.num("age"))} alt (Grenzwert ${a.num("limit")}).`,
    title: `Mutter mit ${jahren(a.num("age"))}`,
  }),
  no_sources: (a) => ({
    detail: `Mit ${name(a, 0)} ist noch kein Beleg verknüpft.`,
    title: "Noch keine Belege",
  }),
  parent_too_young: (a) => ({
    detail: `${name(a, 0)} war bei der Geburt von ${name(a, 1)} höchstens ${jahre(a.num("age"))} alt (Grenzwert ${a.num("limit")}).`,
    title: `Elternteil mit ${jahren(a.num("age"))}`,
  }),
  partner_age_gap: (a) => ({
    detail: `${name(a, 0)} ist mindestens ${jahre(a.num("years"))} älter als ${name(a, 1)}.`,
    title: `Altersunterschied von ${jahren(a.num("years"))}`,
  }),
  probably_dead_no_death: (a) => ({
    detail: `${name(a, 0)} wurde ${a.year("birthYear")} geboren und wäre heute mindestens ${jahre(a.num("age"))} alt. Ein Tod ist nicht eingetragen.`,
    title: "Vermutlich verstorben",
  }),
  sibling_too_close: (a) => ({
    detail: `${name(a, 0)} und ${name(a, 1)} haben dieselbe Mutter (${name(a, 2)}), ihre Geburten liegen aber höchstens ${tage(a.num("days"))} auseinander.`,
    title: "Geburten dicht nacheinander",
  }),
  too_many_biological_parents: (a) => ({
    detail: `Für ${name(a, 0)} sind ${a.num("count")} leibliche Elternteile eingetragen.`,
    title: "Mehr als zwei leibliche Eltern",
  }),
};

const ENGLISH: Record<SanityCode, Template> = {
  age_over_limit: (a) => ({
    detail: `${name(a, 0)} would have lived at least ${years(a.num("age"))} (threshold ${a.num("limit")}).`,
    title: `Age of ${years(a.num("age"))}`,
  }),
  baptism_before_birth: (a) => ({
    detail: `The baptism of ${name(a, 0)} is at least ${days(a.num("days"))} before the birth.`,
    title: "Baptism before birth",
  }),
  birth_after_death: (a) => ({
    detail: `${name(a, 0)} is recorded as born in ${a.year("birthYear")} but died in ${a.year("deathYear")}.`,
    title: "Birth after death",
  }),
  burial_before_death: (a) => ({
    detail: `The burial of ${name(a, 0)} is at least ${days(a.num("days"))} before the death.`,
    title: "Burial before death",
  }),
  child_after_father_death: (a) => ({
    detail: `${name(a, 0)} was born in ${a.year("childYear")}, more than ten months after the death of the father ${name(a, 1)} (${a.year("deathYear")}).`,
    title: "Born long after the father’s death",
  }),
  child_after_mother_death: (a) => ({
    detail: `${name(a, 0)} was born in ${a.year("childYear")}, but the mother ${name(a, 1)} had died in ${a.year("deathYear")}.`,
    title: "Born after the mother’s death",
  }),
  child_before_parent_birth: (a) => ({
    detail: `${name(a, 0)} (born ${a.year("childYear")}) was born before the parent ${name(a, 1)} (born ${a.year("parentYear")}).`,
    title: "Child older than parent",
  }),
  cycle_in_ancestry: (a) => ({
    detail: `${name(a, 0)} appears among their own ancestors.`,
    title: "Circular ancestry",
  }),
  duplicate_candidate: (a) => ({
    detail: `${name(a, 0)} (${born(a.years("birth"))}) and ${name(a, 1)} (${born(a.years("otherBirth"))}) may be the same person.`,
    title: "Possible duplicate",
  }),
  duplicate_family: (a) => ({
    detail: `${name(a, 0)} and ${name(a, 1)} have ${a.num("count") === 2 ? "two" : a.num("count")} families. A couple is one family, even after a divorce and a second marriage. Once merged, all their children appear together.`,
    title: "Duplicate family",
  }),
  event_after_death: (a) => ({
    detail: `${a.event} (${a.year("eventYear")}) of ${name(a, 0)} is after the death (${a.year("deathYear")}).`,
    title: `${a.event} after death`,
  }),
  event_before_birth: (a) => ({
    detail: `${a.event} (${a.year("eventYear")}) of ${name(a, 0)} is before the birth (${a.year("birthYear")}).`,
    title: `${a.event} before birth`,
  }),
  event_no_source: (a) => ({
    detail: `${a.event} of ${a.names.join(" and ")} has no citation yet.`,
    title: `${a.event} without citation`,
  }),
  father_too_old: (a) => ({
    detail: `${name(a, 0)} was at least ${years(a.num("age"))} old when ${name(a, 1)} was born (threshold ${a.num("limit")}).`,
    title: `Father aged ${a.num("age")}`,
  }),
  marriage_after_death: (a) => ({
    detail: `The marriage of ${name(a, 0)} (${a.year("marriageYear")}) is after the death (${a.year("deathYear")}).`,
    title: "Marriage after death",
  }),
  marriage_before_birth: (a) => ({
    detail: `The marriage of ${name(a, 0)} (${a.year("marriageYear")}) is before the birth (${a.year("birthYear")}).`,
    title: "Marriage before birth",
  }),
  marriage_too_young: (a) => ({
    detail: `${name(a, 0)} was about ${years(a.num("age"))} old at the marriage (threshold ${a.num("limit")}).`,
    title: `Married at ${a.num("age")}`,
  }),
  media_files_missing: (a) => ({
    detail:
      a.num("count") === 1
        ? "One media item is listed, but its file is not in the project. Add it under Media: Urahn recognises it by its file name."
        : `${a.num("count")} media items are listed, but their files are not in the project. Add them under Media: Urahn recognises them by their file names.`,
    title:
      a.num("count") === 1
        ? "One file is missing"
        : `${a.num("count")} files are missing`,
  }),
  mother_too_old: (a) => ({
    detail: `${name(a, 0)} was at least ${years(a.num("age"))} old when ${name(a, 1)} was born (threshold ${a.num("limit")}).`,
    title: `Mother aged ${a.num("age")}`,
  }),
  no_sources: (a) => ({
    detail: `No citation is linked to ${name(a, 0)} yet.`,
    title: "No citations yet",
  }),
  parent_too_young: (a) => ({
    detail: `${name(a, 0)} was at most ${years(a.num("age"))} old when ${name(a, 1)} was born (threshold ${a.num("limit")}).`,
    title: `Parent aged ${a.num("age")}`,
  }),
  partner_age_gap: (a) => ({
    detail: `${name(a, 0)} is at least ${years(a.num("years"))} older than ${name(a, 1)}.`,
    title: `Age gap of ${years(a.num("years"))}`,
  }),
  probably_dead_no_death: (a) => ({
    detail: `${name(a, 0)} was born in ${a.year("birthYear")} and would be at least ${years(a.num("age"))} old today. No death is recorded.`,
    title: "Probably deceased",
  }),
  sibling_too_close: (a) => ({
    detail: `${name(a, 0)} and ${name(a, 1)} have the same mother (${name(a, 2)}) but were born at most ${days(a.num("days"))} apart.`,
    title: "Births close together",
  }),
  too_many_biological_parents: (a) => ({
    detail: `${a.num("count")} biological parents are recorded for ${name(a, 0)}.`,
    title: "More than two biological parents",
  }),
};

const TEMPLATES: Record<SanityLocale, Record<SanityCode, Template>> = {
  de: GERMAN,
  en: ENGLISH,
  es: spanish.templates,
  fr: french.templates,
  pt: portuguese.templates,
};

const UNNAMED: Record<SanityLocale, string> = {
  de: "Person ohne Namen",
  en: "Unnamed person",
  es: spanish.unnamed,
  fr: french.unnamed,
  pt: portuguese.unnamed,
};

/** A sentence that ends with an era ("44 v. Chr.") has its full stop. */
const DOUBLED_STOP = /\.\.$/u;

const yearsText = (
  from: number | null,
  to: number | null,
  locale: SanityLocale
): string => {
  if (from !== null && to !== null) {
    return formatYearSpan(from, to, locale);
  }
  if (from !== null) {
    return `≥ ${formatYear(from, locale)}`;
  }
  return to === null ? "" : `≤ ${formatYear(to, locale)}`;
};

/** Fully localised title and one-sentence detail of an issue. */
export const formatSanityIssue = (
  issue: SanityIssue,
  snapshot: TreeSnapshot,
  locale: SanityLocale
): SanityMessage => {
  const numberOf = (key: string): number | null => {
    const value = issue.params[key];
    return value === undefined ? null : Number(value);
  };
  const { detail, title } = TEMPLATES[locale][issue.code]({
    event: eventTypeLabel(issue.params.eventType, locale),
    names: issue.personIds.map(
      (personId) => displayName(snapshot, personId) || UNNAMED[locale]
    ),
    num: (key) => numberOf(key) ?? 0,
    year: (key) => formatYear(numberOf(key) ?? 0, locale),
    years: (key) =>
      yearsText(numberOf(`${key}From`), numberOf(`${key}To`), locale),
  });
  return { detail: detail.replace(DOUBLED_STOP, "."), title };
};
