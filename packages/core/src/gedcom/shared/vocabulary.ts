import type {
  FamilyType,
  NameType,
  ParentRelation,
  PlaceType,
  Sex,
  SourceType,
  TranscriptionStatus,
} from "../../schema";
import { NAME_TYPES, TRANSCRIPTION_STATUSES } from "../../schema";
import { foldLabel } from "./extensions.ts";

const lookup = <T>(
  table: ReadonlyMap<string, T>,
  text: string | undefined
): T | undefined =>
  text === undefined ? undefined : table.get(foldLabel(text));

/** First entry whose keyword occurs in the text. */
const lookupKeyword = <T>(
  table: readonly (readonly [string, T])[],
  text: string | undefined
): T | undefined => {
  const folded = foldLabel(text ?? "");
  if (folded === "") {
    return undefined;
  }
  return table.find(([keyword]) => folded.includes(keyword))?.[1];
};

// --- Sex -------------------------------------------------------------------

const SEX_BY_INITIAL: ReadonlyMap<string, Sex> = new Map<string, Sex>([
  ["m", "M"],
  ["f", "F"],
  ["w", "F"],
  ["x", "X"],
  ["u", "U"],
]);

/**
 * Tolerates "Male", "female", "W" (weiblich) and the like; `undefined` when
 * the text names no known sex ("N", not recorded).
 */
export const decodeSex = (text: string | undefined): Sex | undefined =>
  SEX_BY_INITIAL.get(foldLabel(text ?? "").charAt(0));

// --- Privacy ---------------------------------------------------------------

const RESTRICTION_SEPARATOR = /[\s,]+/u;

/** The `RESN` flags that make a person private. */
export const PRIVATE_RESTRICTIONS: ReadonlySet<string> = new Set([
  "PRIVACY",
  "CONFIDENTIAL",
]);

/** `RESN` as a list of upper-case flags: "confidential, locked". */
export const restrictionsOf = (value: string | undefined): string[] =>
  (value ?? "").toUpperCase().split(RESTRICTION_SEPARATOR).filter(Boolean);

// --- Name types ------------------------------------------------------------

const NAME_TYPE_SYNONYMS: readonly (readonly [string, NameType])[] = [
  ["also known as", "aka"],
  ["alias", "aka"],
  ["geburtsname", "birth"],
  ["mädchenname", "maiden"],
  ["ehename", "married"],
  ["rufname", "call"],
  ["adelsname", "nobility"],
  ["ordensname", "religious"],
  ["variation", "variant"],
  ["name nach änderung", "changed"],
];

const NAME_TYPE_BY_TEXT: ReadonlyMap<string, NameType> = new Map<
  string,
  NameType
>([
  ...NAME_TYPES.map((type): [string, NameType] => [type, type]),
  ...NAME_TYPE_SYNONYMS,
]);

/** Name types GEDCOM 7 has an enumeration value for. */
const NAME_TYPE_CODES: ReadonlySet<string> = new Set([
  "AKA",
  "BIRTH",
  "IMMIGRANT",
  "MAIDEN",
  "MARRIED",
  "PROFESSIONAL",
]);

/** `undefined` when the text names no known type. */
export const decodeNameType = (
  text: string | undefined
): NameType | undefined => lookup(NAME_TYPE_BY_TEXT, text);

/** GEDCOM 7 `NAME.TYPE` value for a type text, with PHRASE for the rest. */
export const nameTypeCode = (
  text: string
): { code: string; phrase?: string } => {
  const code = text.toUpperCase();
  return NAME_TYPE_CODES.has(code) ? { code } : { code: "OTHER", phrase: text };
};

// --- Parent relations ------------------------------------------------------

const PEDIGREES: ReadonlyMap<string, ParentRelation> = new Map<
  string,
  ParentRelation
>([
  ["birth", "biological"],
  ["adopted", "adopted"],
  ["foster", "foster"],
]);

const PEDIGREE_OF_RELATION: Readonly<Partial<Record<ParentRelation, string>>> =
  {
    adopted: "adopted",
    foster: "foster",
  };

export const decodePedigree = (
  text: string | undefined
): ParentRelation | undefined => lookup(PEDIGREES, text);

/** `PEDI` value for a relation both parents share, if GEDCOM has one. */
export const encodePedigree = (relation: ParentRelation): string | undefined =>
  PEDIGREE_OF_RELATION[relation];

const RELATION_LABELS: Readonly<Record<ParentRelation, string>> = {
  adopted: "Adopted",
  biological: "Natural",
  foster: "Foster",
  guardian: "Guardian",
  step: "Step",
  unknown: "Unknown",
};

const RELATIONS: ReadonlyMap<string, ParentRelation> = new Map<
  string,
  ParentRelation
>([
  ["natural", "biological"],
  ["birth", "biological"],
  ["biological", "biological"],
  ["adopted", "adopted"],
  ["step", "step"],
  ["foster", "foster"],
  ["guardian", "guardian"],
  ["unknown", "unknown"],
]);

/** Reads `_FREL` / `_MREL`. */
export const decodeRelation = (
  text: string | undefined
): ParentRelation | undefined => lookup(RELATIONS, text);

export const encodeRelation = (relation: ParentRelation): string =>
  RELATION_LABELS[relation];

// --- Family status ---------------------------------------------------------

const FAMILY_STATUS_KEYWORDS: readonly (readonly [string, FamilyType])[] = [
  ["never married", "unmarried"],
  ["not married", "unmarried"],
  ["unmarried", "unmarried"],
  ["unverheiratet", "unmarried"],
  ["civil", "civil_union"],
  ["partner", "unmarried"],
  ["unknown", "unknown"],
  ["married", "marriage"],
  ["marriage", "marriage"],
  ["verheiratet", "marriage"],
];

const FAMILY_STATUS_LABELS: Readonly<Record<FamilyType, string>> = {
  civil_union: "Civil Union",
  marriage: "Married",
  unknown: "Unknown",
  unmarried: "Never Married",
};

/** Reads a `_STAT` hint such as "Never Married". */
export const decodeFamilyStatus = (
  text: string | undefined
): FamilyType | undefined => lookupKeyword(FAMILY_STATUS_KEYWORDS, text);

export const encodeFamilyStatus = (type: FamilyType): string =>
  FAMILY_STATUS_LABELS[type];

// --- Source types ----------------------------------------------------------

const SOURCE_TYPE_KEYWORDS: readonly (readonly [string, SourceType])[] = [
  ["family book", "family_book"],
  ["ortsfamilienbuch", "family_book"],
  ["online tree", "online_tree"],
  ["family tree", "online_tree"],
  ["stammbaum", "online_tree"],
  ["church", "church_book"],
  ["kirchenbuch", "church_book"],
  ["parish register", "church_book"],
  ["civil", "civil_register"],
  ["standesamt", "civil_register"],
  ["census", "census"],
  ["volkszählung", "census"],
  ["newspaper", "newspaper"],
  ["zeitung", "newspaper"],
  ["letter", "letter"],
  ["brief", "letter"],
  ["photo", "photo"],
  ["foto", "photo"],
  ["tombstone", "gravestone"],
  ["gravestone", "gravestone"],
  ["grabstein", "gravestone"],
  ["oral", "oral"],
  ["interview", "oral"],
  ["website", "website"],
  ["internet", "website"],
  ["electronic", "website"],
  ["book", "book"],
  ["buch", "book"],
];

const SOURCE_TYPE_LABELS: Readonly<Record<SourceType, string>> = {
  book: "Book",
  census: "Census",
  church_book: "Church Book",
  civil_register: "Civil Register",
  family_book: "Family Book",
  gravestone: "Gravestone",
  letter: "Letter",
  newspaper: "Newspaper",
  online_tree: "Online Tree",
  oral: "Oral",
  other: "Other",
  photo: "Photo",
  website: "Website",
};

/** Reads a `_TYPE` / `MEDI` hint on a source. */
export const decodeSourceType = (
  text: string | undefined
): SourceType | undefined => lookupKeyword(SOURCE_TYPE_KEYWORDS, text);

export const encodeSourceType = (type: SourceType): string =>
  SOURCE_TYPE_LABELS[type];

// --- Place types -----------------------------------------------------------

const PLACE_TYPE_KEYWORDS: readonly (readonly [string, PlaceType])[] = [
  ["building", "building"],
  ["address", "building"],
  ["gebäude", "building"],
  ["district", "district"],
  ["ortsteil", "district"],
  ["village", "village"],
  ["dorf", "village"],
  ["municipality", "municipality"],
  ["gemeinde", "municipality"],
  ["parish", "parish"],
  ["kirchspiel", "parish"],
  ["pfarrei", "parish"],
  ["county", "county"],
  ["kreis", "county"],
  ["region", "region"],
  ["country", "country"],
  ["nation", "country"],
  ["staat", "country"],
  ["state", "state"],
  ["province", "state"],
  ["provinz", "state"],
  ["bundesland", "state"],
  ["city", "city"],
  ["town", "city"],
  ["stadt", "city"],
  ["land", "state"],
  ["ort", "village"],
  ["place", "village"],
];

/** Jurisdiction type named by one level of `HEAD.PLAC.FORM`. */
export const decodePlaceType = (text: string | undefined): PlaceType =>
  lookupKeyword(PLACE_TYPE_KEYWORDS, text) ?? "other";

const PLACE_TYPE_LABELS: Readonly<Record<PlaceType, string>> = {
  building: "Building",
  city: "City",
  country: "Country",
  county: "County",
  district: "District",
  municipality: "Municipality",
  other: "Other",
  parish: "Parish",
  region: "Region",
  state: "State",
  village: "Village",
};

/** Reads the `TYPE` of a `_LOC` record; undefined when it names no type. */
export const decodePlaceTypeHint = (
  text: string | undefined
): PlaceType | undefined =>
  foldLabel(text ?? "") === "other"
    ? "other"
    : lookupKeyword(PLACE_TYPE_KEYWORDS, text);

export const encodePlaceType = (type: PlaceType): string =>
  PLACE_TYPE_LABELS[type];

// --- Transcriptions --------------------------------------------------------

/** Reads the `_TSTAT` / `_TRANSCRIPT` payload; undefined when unknown. */
export const decodeTranscriptionStatus = (
  text: string | undefined
): TranscriptionStatus | undefined =>
  TRANSCRIPTION_STATUSES.find((status) => status === foldLabel(text ?? ""));

/**
 * `TYPE` of the `FACT` that names the line a person founds: the first
 * label is written, all are read.
 */
const LINEAGE_LABELS = ["Lineage", "Linie"] as const;
const LINEAGE_TYPES: ReadonlySet<string> = new Set(
  LINEAGE_LABELS.map((label) => foldLabel(label))
);

export const [LINEAGE_TYPE] = LINEAGE_LABELS;

export const isLineageType = (text: string | undefined): boolean =>
  LINEAGE_TYPES.has(foldLabel(text ?? ""));
