import type { EventType } from "../schema";
import type { SanityCode } from "./types";

export type SanityLocale = "de" | "en";

const CODE_LABELS: Record<SanityLocale, Record<SanityCode, string>> = {
  de: {
    age_over_limit: "Sehr hohes Alter",
    baptism_before_birth: "Taufe vor Geburt",
    birth_after_death: "Geburt nach Tod",
    burial_before_death: "Bestattung vor Tod",
    child_after_father_death: "Kind nach Tod des Vaters",
    child_after_mother_death: "Kind nach Tod der Mutter",
    child_before_parent_birth: "Kind vor Geburt des Elternteils",
    cycle_in_ancestry: "Zirkelbezug",
    duplicate_candidate: "Mögliches Duplikat",
    event_after_death: "Ereignis nach Tod",
    event_before_birth: "Ereignis vor Geburt",
    event_no_source: "Ereignis ohne Quelle",
    father_too_old: "Vater sehr alt",
    marriage_after_death: "Heirat nach Tod",
    marriage_before_birth: "Heirat vor Geburt",
    marriage_too_young: "Heirat sehr jung",
    mother_too_old: "Mutter sehr alt",
    no_sources: "Keine Quellen",
    parent_too_young: "Elternteil sehr jung",
    partner_age_gap: "Großer Altersunterschied",
    probably_dead_no_death: "Vermutlich verstorben",
    sibling_too_close: "Geburten zu dicht",
    too_many_biological_parents: "Zu viele leibliche Eltern",
  },
  en: {
    age_over_limit: "Very old age",
    baptism_before_birth: "Baptism before birth",
    birth_after_death: "Birth after death",
    burial_before_death: "Burial before death",
    child_after_father_death: "Child after father's death",
    child_after_mother_death: "Child after mother's death",
    child_before_parent_birth: "Child before parent's birth",
    cycle_in_ancestry: "Ancestry cycle",
    duplicate_candidate: "Possible duplicate",
    event_after_death: "Event after death",
    event_before_birth: "Event before birth",
    event_no_source: "Event without source",
    father_too_old: "Very old father",
    marriage_after_death: "Marriage after death",
    marriage_before_birth: "Marriage before birth",
    marriage_too_young: "Very young marriage",
    mother_too_old: "Very old mother",
    no_sources: "No sources",
    parent_too_young: "Very young parent",
    partner_age_gap: "Large age gap",
    probably_dead_no_death: "Probably deceased",
    sibling_too_close: "Births too close",
    too_many_biological_parents: "Too many biological parents",
  },
};

/** Short label of a code, e.g. for filter chips. */
export const sanityCodeLabel = (
  code: SanityCode,
  locale: SanityLocale
): string => CODE_LABELS[locale][code];

const EVENT_LABELS: Record<SanityLocale, Record<EventType, string>> = {
  de: {
    adoption: "Adoption",
    baptism: "Taufe",
    birth: "Geburt",
    burial: "Bestattung",
    census: "Volkszählung",
    confirmation: "Konfirmation",
    cremation: "Einäscherung",
    custom: "Ereignis",
    death: "Tod",
    divorce: "Scheidung",
    education: "Ausbildung",
    emigration: "Auswanderung",
    engagement: "Verlobung",
    immigration: "Einwanderung",
    marriage: "Heirat",
    marriage_banns: "Aufgebot",
    military: "Militärdienst",
    nationality: "Staatsangehörigkeit",
    naturalization: "Einbürgerung",
    occupation: "Beruf",
    probate: "Nachlassverfahren",
    religion: "Religion",
    residence: "Wohnort",
    title: "Titel",
    will: "Testament",
  },
  en: {
    adoption: "Adoption",
    baptism: "Baptism",
    birth: "Birth",
    burial: "Burial",
    census: "Census",
    confirmation: "Confirmation",
    cremation: "Cremation",
    custom: "Event",
    death: "Death",
    divorce: "Divorce",
    education: "Education",
    emigration: "Emigration",
    engagement: "Engagement",
    immigration: "Immigration",
    marriage: "Marriage",
    marriage_banns: "Marriage banns",
    military: "Military service",
    nationality: "Nationality",
    naturalization: "Naturalization",
    occupation: "Occupation",
    probate: "Probate",
    religion: "Religion",
    residence: "Residence",
    title: "Title",
    will: "Will",
  },
};

const isEventType = (
  labels: Record<EventType, string>,
  value: string
): value is EventType => Object.hasOwn(labels, value);

export const eventTypeLabel = (
  type: string | number | undefined,
  locale: SanityLocale
): string => {
  const labels = EVENT_LABELS[locale];
  return typeof type === "string" && isEventType(labels, type)
    ? labels[type]
    : labels.custom;
};
