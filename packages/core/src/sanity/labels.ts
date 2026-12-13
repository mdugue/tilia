import type { Locale } from "../locale";
import type { EventType } from "../schema";
import { spanish } from "./texts-es";
import { french } from "./texts-fr";
import { portuguese } from "./texts-pt";
import type { SanityCode } from "./types";

export type SanityLocale = Locale;

const CODE_LABELS = {
  de: {
    age_over_limit: "Sehr hohes Alter",
    baptism_before_birth: "Taufe vor der Geburt",
    birth_after_death: "Geburt nach dem Tod",
    burial_before_death: "Bestattung vor dem Tod",
    child_after_father_death: "Kind nach dem Tod des Vaters",
    child_after_mother_death: "Kind nach dem Tod der Mutter",
    child_before_parent_birth: "Kind älter als Elternteil",
    cycle_in_ancestry: "Abstammung im Kreis",
    duplicate_candidate: "Mögliches Duplikat",
    duplicate_family: "Doppelte Familie",
    event_after_death: "Ereignis nach dem Tod",
    event_before_birth: "Ereignis vor der Geburt",
    event_no_source: "Ereignis ohne Beleg",
    father_too_old: "Späte Vaterschaft",
    marriage_after_death: "Heirat nach dem Tod",
    marriage_before_birth: "Heirat vor der Geburt",
    marriage_too_young: "Sehr frühe Heirat",
    media_files_missing: "Fehlende Dateien",
    mother_too_old: "Späte Mutterschaft",
    no_sources: "Noch keine Belege",
    parent_too_young: "Sehr junger Elternteil",
    partner_age_gap: "Großer Altersunterschied",
    probably_dead_no_death: "Vermutlich verstorben",
    sibling_too_close: "Geburten dicht nacheinander",
    too_many_biological_parents: "Mehr als zwei leibliche Eltern",
  },
  en: {
    age_over_limit: "Very old age",
    baptism_before_birth: "Baptism before birth",
    birth_after_death: "Birth after death",
    burial_before_death: "Burial before death",
    child_after_father_death: "Child after father’s death",
    child_after_mother_death: "Child after mother’s death",
    child_before_parent_birth: "Child older than parent",
    cycle_in_ancestry: "Circular ancestry",
    duplicate_candidate: "Possible duplicate",
    duplicate_family: "Duplicate family",
    event_after_death: "Event after death",
    event_before_birth: "Event before birth",
    event_no_source: "Event without citation",
    father_too_old: "Late fatherhood",
    marriage_after_death: "Marriage after death",
    marriage_before_birth: "Marriage before birth",
    marriage_too_young: "Very early marriage",
    media_files_missing: "Missing files",
    mother_too_old: "Late motherhood",
    no_sources: "No citations yet",
    parent_too_young: "Very young parent",
    partner_age_gap: "Large age gap",
    probably_dead_no_death: "Probably deceased",
    sibling_too_close: "Births close together",
    too_many_biological_parents: "More than two biological parents",
  },
  es: spanish.codes,
  fr: french.codes,
  pt: portuguese.codes,
} satisfies Record<SanityLocale, Record<SanityCode, string>>;

/** Short label of a code, e.g. for filter chips. */
export const sanityCodeLabel = (
  code: SanityCode,
  locale: SanityLocale
): string => CODE_LABELS[locale][code];

const EVENT_LABELS = {
  de: {
    bar_mitzvah: "Bar Mizwa",
    bat_mitzvah: "Bat Mizwa",
    blessing: "Segnung",
    circumcision: "Beschneidung",
    first_communion: "Erstkommunion",
    gender_change: "Änderung des Geschlechtseintrags",
    graduation: "Abschluss",
    naming: "Namensgebung",
    ordination: "Ordination",
    retirement: "Ruhestand",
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
    annulment: "Annullierung",
    separation: "Trennung",
    partnership: "Beginn der Partnerschaft",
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
    probate: "Nachlass",
    religion: "Religion",
    residence: "Wohnort",
    title: "Titel",
    will: "Testament",
  },
  en: {
    bar_mitzvah: "Bar mitzvah",
    bat_mitzvah: "Bat mitzvah",
    blessing: "Blessing",
    circumcision: "Circumcision",
    first_communion: "First communion",
    gender_change: "Change of gender marker",
    graduation: "Graduation",
    naming: "Naming ceremony",
    ordination: "Ordination",
    retirement: "Retirement",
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
    annulment: "Annulment",
    separation: "Separation",
    partnership: "Start of relationship",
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
  es: spanish.events,
  fr: french.events,
  pt: portuguese.events,
} satisfies Record<SanityLocale, Record<EventType, string>>;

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
