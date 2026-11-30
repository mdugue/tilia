import { displayName } from "../snapshot/selectors";
import type { TreeSnapshot } from "../snapshot/types";
import { eventTypeLabel } from "./labels";
import type { SanityLocale } from "./labels";
import type { SanityCode, SanityIssue } from "./types";

export interface SanityMessage {
  title: string;
  detail: string;
}

/** Everything a template may use. */
interface MessageArgs {
  /** Display names of `personIds`, in order. */
  names: string[];
  /** Numeric params; missing ones read as 0. */
  num: (key: string) => number;
  /** Localised label of `params.eventType`. */
  event: string;
}

type Template = (args: MessageArgs) => SanityMessage;

const name = (args: MessageArgs, index: number): string =>
  args.names[index] ?? "?";

const plural = (count: number, one: string, many: string): string =>
  `${count} ${count === 1 ? one : many}`;

/** "12 Jahre" (nominative / accusative). */
const jahre = (count: number): string => plural(count, "Jahr", "Jahre");
/** "mit 12 Jahren" (dative). */
const jahren = (count: number): string => plural(count, "Jahr", "Jahren");
const tage = (count: number): string => plural(count, "Tag", "Tage");
const years = (count: number): string => plural(count, "year", "years");
const days = (count: number): string => plural(count, "day", "days");

const GERMAN: Record<SanityCode, Template> = {
  age_over_limit: (a) => ({
    detail: `${name(a, 0)} wäre mindestens ${jahre(a.num("age"))} alt geworden (Grenze ${a.num("limit")}).`,
    title: `Alter von ${jahren(a.num("age"))}`,
  }),
  baptism_before_birth: (a) => ({
    detail: `Die Taufe von ${name(a, 0)} liegt mindestens ${tage(a.num("days"))} vor der Geburt.`,
    title: "Taufe vor der Geburt",
  }),
  birth_after_death: (a) => ({
    detail: `${name(a, 0)} wurde laut den Daten ${a.num("birthYear")} geboren, starb aber bereits ${a.num("deathYear")}.`,
    title: "Geburt nach dem Tod",
  }),
  burial_before_death: (a) => ({
    detail: `Die Bestattung von ${name(a, 0)} liegt mindestens ${tage(a.num("days"))} vor dem Tod.`,
    title: "Bestattung vor dem Tod",
  }),
  child_after_father_death: (a) => ({
    detail: `${name(a, 0)} wurde ${a.num("childYear")} geboren, mehr als zehn Monate nach dem Tod des Vaters ${name(a, 1)} (${a.num("deathYear")}).`,
    title: "Geburt lange nach dem Tod des Vaters",
  }),
  child_after_mother_death: (a) => ({
    detail: `${name(a, 0)} wurde ${a.num("childYear")} geboren, die Mutter ${name(a, 1)} starb aber bereits ${a.num("deathYear")}.`,
    title: "Geburt nach dem Tod der Mutter",
  }),
  child_before_parent_birth: (a) => ({
    detail: `${name(a, 0)} (geboren ${a.num("childYear")}) kam vor dem Elternteil ${name(a, 1)} (geboren ${a.num("parentYear")}) zur Welt.`,
    title: "Kind älter als Elternteil",
  }),
  cycle_in_ancestry: (a) => ({
    detail: `${name(a, 0)} ist laut den Verknüpfungen eigener Vorfahre.`,
    title: "Zirkelbezug in der Abstammung",
  }),
  duplicate_candidate: (a) => ({
    detail: `${name(a, 0)} (geboren ${a.num("birthYear")}) und ${name(a, 1)} (geboren ${a.num("otherBirthYear")}) könnten dieselbe Person sein.`,
    title: "Mögliches Duplikat",
  }),
  event_after_death: (a) => ({
    detail: `${a.event} (${a.num("eventYear")}) von ${name(a, 0)} liegt nach dem Tod (${a.num("deathYear")}).`,
    title: `${a.event} nach dem Tod`,
  }),
  event_before_birth: (a) => ({
    detail: `${a.event} (${a.num("eventYear")}) von ${name(a, 0)} liegt vor der Geburt (${a.num("birthYear")}).`,
    title: `${a.event} vor der Geburt`,
  }),
  event_no_source: (a) => ({
    detail: `${a.event} von ${a.names.join(" und ")} ist nicht durch eine Quelle belegt.`,
    title: `${a.event} ohne Quelle`,
  }),
  father_too_old: (a) => ({
    detail: `${name(a, 0)} war bei der Geburt von ${name(a, 1)} mindestens ${jahre(a.num("age"))} alt (Maximum ${a.num("limit")}).`,
    title: `Vater mit ${jahren(a.num("age"))}`,
  }),
  marriage_after_death: (a) => ({
    detail: `Die Heirat von ${name(a, 0)} (${a.num("marriageYear")}) liegt nach dem Tod (${a.num("deathYear")}).`,
    title: "Heirat nach dem Tod",
  }),
  marriage_before_birth: (a) => ({
    detail: `Die Heirat von ${name(a, 0)} (${a.num("marriageYear")}) liegt vor der Geburt (${a.num("birthYear")}).`,
    title: "Heirat vor der Geburt",
  }),
  marriage_too_young: (a) => ({
    detail: `${name(a, 0)} war bei der Heirat erst etwa ${jahre(a.num("age"))} alt (Minimum ${a.num("limit")}).`,
    title: `Heirat mit ${jahren(a.num("age"))}`,
  }),
  mother_too_old: (a) => ({
    detail: `${name(a, 0)} war bei der Geburt von ${name(a, 1)} mindestens ${jahre(a.num("age"))} alt (Maximum ${a.num("limit")}).`,
    title: `Mutter mit ${jahren(a.num("age"))}`,
  }),
  no_sources: (a) => ({
    detail: `Für ${name(a, 0)} ist keine einzige Quelle verknüpft.`,
    title: "Keine Quellen",
  }),
  parent_too_young: (a) => ({
    detail: `${name(a, 0)} war bei der Geburt von ${name(a, 1)} höchstens ${jahre(a.num("age"))} alt (Minimum ${a.num("limit")}).`,
    title: `Elternteil mit ${jahren(a.num("age"))}`,
  }),
  partner_age_gap: (a) => ({
    detail: `${name(a, 0)} ist mindestens ${jahre(a.num("years"))} älter als ${name(a, 1)}.`,
    title: `Altersunterschied von ${jahren(a.num("years"))}`,
  }),
  probably_dead_no_death: (a) => ({
    detail: `${name(a, 0)} wurde ${a.num("birthYear")} geboren und wäre heute mindestens ${jahre(a.num("age"))} alt, ein Tod ist aber nicht erfasst.`,
    title: "Vermutlich verstorben",
  }),
  sibling_too_close: (a) => ({
    detail: `${name(a, 0)} und ${name(a, 1)} haben dieselbe Mutter (${name(a, 2)}), wurden aber höchstens ${tage(a.num("days"))} nacheinander geboren.`,
    title: "Geburten zu dicht beieinander",
  }),
  too_many_biological_parents: (a) => ({
    detail: `Für ${name(a, 0)} sind ${a.num("count")} leibliche Elternteile erfasst.`,
    title: "Mehr als zwei leibliche Eltern",
  }),
};

const ENGLISH: Record<SanityCode, Template> = {
  age_over_limit: (a) => ({
    detail: `${name(a, 0)} would have lived at least ${years(a.num("age"))} (limit ${a.num("limit")}).`,
    title: `Age of ${years(a.num("age"))}`,
  }),
  baptism_before_birth: (a) => ({
    detail: `The baptism of ${name(a, 0)} is at least ${days(a.num("days"))} before the birth.`,
    title: "Baptism before birth",
  }),
  birth_after_death: (a) => ({
    detail: `${name(a, 0)} is recorded as born in ${a.num("birthYear")} but died in ${a.num("deathYear")}.`,
    title: "Birth after death",
  }),
  burial_before_death: (a) => ({
    detail: `The burial of ${name(a, 0)} is at least ${days(a.num("days"))} before the death.`,
    title: "Burial before death",
  }),
  child_after_father_death: (a) => ({
    detail: `${name(a, 0)} was born in ${a.num("childYear")}, more than ten months after the death of the father ${name(a, 1)} (${a.num("deathYear")}).`,
    title: "Born long after the father's death",
  }),
  child_after_mother_death: (a) => ({
    detail: `${name(a, 0)} was born in ${a.num("childYear")}, but the mother ${name(a, 1)} had died in ${a.num("deathYear")}.`,
    title: "Born after the mother's death",
  }),
  child_before_parent_birth: (a) => ({
    detail: `${name(a, 0)} (born ${a.num("childYear")}) was born before the parent ${name(a, 1)} (born ${a.num("parentYear")}).`,
    title: "Child older than parent",
  }),
  cycle_in_ancestry: (a) => ({
    detail: `${name(a, 0)} is linked as their own ancestor.`,
    title: "Cycle in the ancestry",
  }),
  duplicate_candidate: (a) => ({
    detail: `${name(a, 0)} (born ${a.num("birthYear")}) and ${name(a, 1)} (born ${a.num("otherBirthYear")}) may be the same person.`,
    title: "Possible duplicate",
  }),
  event_after_death: (a) => ({
    detail: `${a.event} (${a.num("eventYear")}) of ${name(a, 0)} is after the death (${a.num("deathYear")}).`,
    title: `${a.event} after death`,
  }),
  event_before_birth: (a) => ({
    detail: `${a.event} (${a.num("eventYear")}) of ${name(a, 0)} is before the birth (${a.num("birthYear")}).`,
    title: `${a.event} before birth`,
  }),
  event_no_source: (a) => ({
    detail: `${a.event} of ${a.names.join(" and ")} is not backed by a source.`,
    title: `${a.event} without source`,
  }),
  father_too_old: (a) => ({
    detail: `${name(a, 0)} was at least ${years(a.num("age"))} old when ${name(a, 1)} was born (maximum ${a.num("limit")}).`,
    title: `Father aged ${a.num("age")}`,
  }),
  marriage_after_death: (a) => ({
    detail: `The marriage of ${name(a, 0)} (${a.num("marriageYear")}) is after the death (${a.num("deathYear")}).`,
    title: "Marriage after death",
  }),
  marriage_before_birth: (a) => ({
    detail: `The marriage of ${name(a, 0)} (${a.num("marriageYear")}) is before the birth (${a.num("birthYear")}).`,
    title: "Marriage before birth",
  }),
  marriage_too_young: (a) => ({
    detail: `${name(a, 0)} was only about ${years(a.num("age"))} old at the marriage (minimum ${a.num("limit")}).`,
    title: `Married at ${a.num("age")}`,
  }),
  mother_too_old: (a) => ({
    detail: `${name(a, 0)} was at least ${years(a.num("age"))} old when ${name(a, 1)} was born (maximum ${a.num("limit")}).`,
    title: `Mother aged ${a.num("age")}`,
  }),
  no_sources: (a) => ({
    detail: `No source at all is linked to ${name(a, 0)}.`,
    title: "No sources",
  }),
  parent_too_young: (a) => ({
    detail: `${name(a, 0)} was at most ${years(a.num("age"))} old when ${name(a, 1)} was born (minimum ${a.num("limit")}).`,
    title: `Parent aged ${a.num("age")}`,
  }),
  partner_age_gap: (a) => ({
    detail: `${name(a, 0)} is at least ${years(a.num("years"))} older than ${name(a, 1)}.`,
    title: `Age gap of ${years(a.num("years"))}`,
  }),
  probably_dead_no_death: (a) => ({
    detail: `${name(a, 0)} was born in ${a.num("birthYear")} and would be at least ${years(a.num("age"))} old today, but no death is recorded.`,
    title: "Probably deceased",
  }),
  sibling_too_close: (a) => ({
    detail: `${name(a, 0)} and ${name(a, 1)} have the same mother (${name(a, 2)}) but were born at most ${days(a.num("days"))} apart.`,
    title: "Births too close together",
  }),
  too_many_biological_parents: (a) => ({
    detail: `${a.num("count")} biological parents are recorded for ${name(a, 0)}.`,
    title: "More than two biological parents",
  }),
};

const TEMPLATES: Record<SanityLocale, Record<SanityCode, Template>> = {
  de: GERMAN,
  en: ENGLISH,
};

const UNNAMED: Record<SanityLocale, string> = {
  de: "Unbenannte Person",
  en: "Unnamed person",
};

/** Fully localised title and one-sentence detail of an issue. */
export const formatSanityIssue = (
  issue: SanityIssue,
  snapshot: TreeSnapshot,
  locale: SanityLocale
): SanityMessage =>
  TEMPLATES[locale][issue.code]({
    event: eventTypeLabel(issue.params.eventType, locale),
    names: issue.personIds.map(
      (personId) => displayName(snapshot, personId) || UNNAMED[locale]
    ),
    num: (key) => Number(issue.params[key] ?? 0),
  });
