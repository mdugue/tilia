import type { Sex } from "../schema";
import type { TreeSnapshot } from "../snapshot/types";
import type { Form, Lang, Qualifier } from "./lang";
import { german } from "./terms-de";
import { english } from "./terms-en";
import { spanish } from "./terms-es";
import { french } from "./terms-fr";
import { portuguese } from "./terms-pt";
import type { KinLocale, Kinship, KinshipKind } from "./types";

const FORMS: Record<Sex, Form> = { F: "f", M: "m", U: "n", X: "n" };
const LANGS: Record<KinLocale, Lang> = {
  de: german,
  en: english,
  es: spanish,
  fr: french,
  pt: portuguese,
};

const QUALIFIERS: ReadonlySet<string> = new Set<Qualifier>([
  "adopted",
  "foster",
  "guardian",
  "step",
]);

const isQualifier = (relation: string | null): relation is Qualifier =>
  relation !== null && QUALIFIERS.has(relation);

/** The first non-biological parent relation on the path. */
const qualifierOf = (kinship: Kinship): Qualifier | null => {
  for (const step of kinship.path) {
    if (isQualifier(step.relation)) {
      return step.relation;
    }
  }
  return null;
};

interface TermInfo {
  term: string;
  /** The non-biological nature is already part of the term. */
  qualified: boolean;
}

type TermBuilder = (kinship: Kinship, form: Form, lang: Lang) => TermInfo;

const isDirect = (kinship: Kinship): boolean =>
  kinship.up === 0 || kinship.down === 0;

const isSibling = (kinship: Kinship): boolean =>
  kinship.up === 1 && kinship.down === 1;

const plain: TermBuilder = (kinship, form, lang) => ({
  qualified: false,
  term: lang.lineage(
    kinship.up,
    kinship.down,
    form,
    kinship.half ? "half" : null
  ),
});

const guardianTerm: TermBuilder = (kinship, form, lang) => {
  if (!isDirect(kinship)) {
    return plain(kinship, form, lang);
  }
  return {
    qualified: true,
    term: kinship.up === 1 ? lang.guardian : lang.ward,
  };
};

/**
 * Parents, children and siblings carry the relation in the word itself
 * ("Adoptivvater", "foster sister"); more distant relatives keep the plain
 * term and get a qualifier from `describeKinship`.
 */
const bloodTerm: TermBuilder = (kinship, form, lang) => {
  const qualifier = qualifierOf(kinship);
  const isClose = kinship.up + kinship.down === 1 || isSibling(kinship);
  if (qualifier === null || !isClose) {
    return plain(kinship, form, lang);
  }
  if (qualifier === "guardian") {
    return guardianTerm(kinship, form, lang);
  }
  return {
    qualified: true,
    term: lang.lineage(kinship.up, kinship.down, form, qualifier),
  };
};

const stepTerm: TermBuilder = (kinship, form, lang) => {
  if (!(isDirect(kinship) || isSibling(kinship))) {
    return plain(kinship, form, lang);
  }
  return {
    qualified: true,
    term: lang.lineage(kinship.up, kinship.down, form, "step"),
  };
};

const inLawTerm: TermBuilder = (kinship, form, lang) => {
  const { up, down } = kinship;
  if (isSibling(kinship) && kinship.viaPartnerOfA && kinship.viaPartnerOfB) {
    return { qualified: false, term: lang.coInLaw(form) };
  }
  if (isDirect(kinship) || isSibling(kinship)) {
    return { qualified: false, term: lang.lineage(up, down, form, "in-law") };
  }
  return {
    qualified: false,
    term: lang.byMarriage(lang.lineage(up, down, form, null), form),
  };
};

const BUILDERS: Record<KinshipKind, TermBuilder> = {
  blood: bloodTerm,
  "in-law": inLawTerm,
  partner: (kinship, form, lang) => ({
    qualified: false,
    term: lang.partner(form, kinship.partnerFamilyType === "marriage"),
  }),
  self: (_kinship, _form, lang) => ({ qualified: false, term: lang.self }),
  step: stepTerm,
};

/**
 * What B is to A, e.g. "Urgroßmutter" / "great-grandmother". The form
 * follows B's sex: M / F, and a neutral form for X / U ("Elternteil",
 * "Onkel/Tante", "sibling").
 */
export const kinshipTerm = (
  kinship: Kinship,
  target: { sex: Sex },
  locale: KinLocale
): string =>
  BUILDERS[kinship.kind](kinship, FORMS[target.sex], LANGS[locale]).term;

/**
 * Short label including qualifiers the bare term cannot express, e.g.
 * "Halbschwester" or "Cousin 2. Grades (über Adoption)". B's sex is read
 * from the snapshot.
 */
export const describeKinship = (
  kinship: Kinship,
  snapshot: TreeSnapshot,
  locale: KinLocale
): string => {
  const targetId = kinship.path.at(-1)?.personId;
  const sex =
    (targetId === undefined ? undefined : snapshot.persons.get(targetId))
      ?.sex ?? "U";
  const lang = LANGS[locale];
  const info = BUILDERS[kinship.kind](kinship, FORMS[sex], lang);
  const qualifier = qualifierOf(kinship);
  if (info.qualified || qualifier === null) {
    return info.term;
  }
  return `${info.term} (${lang.qualifier[qualifier]})`;
};
