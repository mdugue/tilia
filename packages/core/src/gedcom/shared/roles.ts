import type { ParticipantRole } from "../../schema";
import { foldLabel } from "./extensions.ts";

export interface RoleValue {
  role: ParticipantRole;
  roleDetail: string | null;
}

/** GEDCOM 7 `ROLE` as written: the enumeration value and its PHRASE. */
export interface RoleCode {
  code: string;
  phrase?: string;
}

interface CodeEntry {
  role: ParticipantRole;
  /** Detail text standing for a code that has no role of its own. */
  label?: string;
}

const SEPARATOR = ": ";

const CODES: ReadonlyMap<string, CodeEntry> = new Map<string, CodeEntry>([
  ["GODP", { role: "godparent" }],
  ["WITN", { role: "witness" }],
  ["OFFICIATOR", { role: "officiant" }],
  ["CLERGY", { label: "Clergy", role: "officiant" }],
  ["CHIL", { label: "Child", role: "other" }],
  ["FATH", { label: "Father", role: "other" }],
  ["FRIEND", { role: "friend" }],
  ["HUSB", { label: "Husband", role: "other" }],
  ["MOTH", { label: "Mother", role: "other" }],
  ["MULTIPLE", { label: "Multiple", role: "other" }],
  ["NGHBR", { role: "neighbor" }],
  ["PARENT", { label: "Parent", role: "other" }],
  ["SPOU", { label: "Spouse", role: "other" }],
  ["WIFE", { label: "Wife", role: "other" }],
]);

const DEFAULT_CODES: Readonly<Partial<Record<ParticipantRole, string>>> = {
  friend: "FRIEND",
  godparent: "GODP",
  neighbor: "NGHBR",
  officiant: "OFFICIATOR",
  witness: "WITN",
};

const ROLE_LABELS: Readonly<Record<ParticipantRole, string>> = {
  friend: "Friend",
  godparent: "Godparent",
  informant: "Informant",
  midwife: "Midwife",
  neighbor: "Neighbor",
  officiant: "Officiant",
  other: "Other",
  principal: "Principal",
  witness: "Witness",
};

/** Free-text spellings that name a role; they are kept as the detail. */
const SYNONYMS: Readonly<Record<string, ParticipantRole>> = {
  celebrant: "officiant",
  clergy: "officiant",
  freund: "friend",
  freundin: "friend",
  godfather: "godparent",
  godmother: "godparent",
  hebamme: "midwife",
  minister: "officiant",
  nachbar: "neighbor",
  nachbarin: "neighbor",
  neighbour: "neighbor",
  pastor: "officiant",
  pate: "godparent",
  patin: "godparent",
  pfarrer: "officiant",
  priest: "officiant",
  priester: "officiant",
  taufpate: "godparent",
  taufpatin: "godparent",
  taufzeuge: "witness",
  taufzeugin: "witness",
  trauzeuge: "witness",
  trauzeugin: "witness",
  zeuge: "witness",
  zeugin: "witness",
};

const ROLE_BY_LABEL: ReadonlyMap<string, ParticipantRole> = new Map(
  Object.entries(ROLE_LABELS).map(
    ([role, label]): [string, ParticipantRole] => [
      foldLabel(label),
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Object.entries widens the keys of ROLE_LABELS to string
      role as ParticipantRole,
    ]
  )
);

const SYNONYM_ROLES: ReadonlyMap<string, ParticipantRole> = new Map(
  Object.entries(SYNONYMS)
);

const joinDetail = (
  label: string | undefined,
  detail: string | undefined
): string | null => {
  if (label && detail) {
    return `${label}${SEPARATOR}${detail}`;
  }
  return label || detail || null;
};

const decodeCode = (code: string, phrase?: string): RoleValue | undefined => {
  const entry = CODES.get(code.toUpperCase());
  return entry
    ? { role: entry.role, roleDetail: joinDetail(entry.label, phrase) }
    : undefined;
};

const decodeLabelled = (text: string): RoleValue | undefined => {
  const cut = text.indexOf(SEPARATOR);
  const label = cut === -1 ? text : text.slice(0, cut);
  const role = ROLE_BY_LABEL.get(foldLabel(label));
  if (!role) {
    return undefined;
  }
  const detail = cut === -1 ? "" : text.slice(cut + SEPARATOR.length).trim();
  return { role, roleDetail: detail || null };
};

/** Reads a free-text role ("Witness", "Trauzeuge", "Informant: Nachbar"). */
export const decodeRoleText = (text: string | undefined): RoleValue => {
  const trimmed = text?.trim() ?? "";
  if (trimmed === "") {
    return { role: "other", roleDetail: null };
  }
  const synonym = SYNONYM_ROLES.get(foldLabel(trimmed));
  return (
    decodeLabelled(trimmed) ??
    decodeCode(trimmed) ??
    (synonym
      ? { role: synonym, roleDetail: trimmed }
      : { role: "other", roleDetail: trimmed })
  );
};

/** Reads a GEDCOM 7 `ROLE` enumeration value with its optional PHRASE. */
export const decodeRoleCode = (code: string, phrase?: string): RoleValue =>
  code.toUpperCase() === "OTHER"
    ? decodeRoleText(phrase)
    : (decodeCode(code, phrase) ??
      decodeRoleText(joinDetail(code, phrase) ?? ""));

const sameRole = (left: RoleValue, right: RoleValue): boolean =>
  left.role === right.role && left.roleDetail === right.roleDetail;

/** Free-text role that `decodeRoleText` reads back unchanged. */
export const encodeRoleText = (value: RoleValue): string | undefined => {
  const { role, roleDetail } = value;
  if (!roleDetail) {
    return role === "other" ? undefined : ROLE_LABELS[role];
  }
  return sameRole(decodeRoleText(roleDetail), value)
    ? roleDetail
    : `${ROLE_LABELS[role]}${SEPARATOR}${roleDetail}`;
};

const withPhrase = (code: string, phrase: string | null): RoleCode =>
  phrase ? { code, phrase } : { code };

const labelledCode = (value: RoleValue): RoleCode | undefined => {
  for (const [code, entry] of CODES) {
    const prefix = `${entry.label}${SEPARATOR}`;
    if (entry.label && entry.role === value.role) {
      if (value.roleDetail === entry.label) {
        return { code };
      }
      if (value.roleDetail?.startsWith(prefix)) {
        return { code, phrase: value.roleDetail.slice(prefix.length) };
      }
    }
  }
  return undefined;
};

/** GEDCOM 7 role that `decodeRoleCode` reads back unchanged. */
export const encodeRoleCode = (value: RoleValue): RoleCode => {
  const labelled = labelledCode(value);
  if (labelled) {
    return labelled;
  }
  const code = DEFAULT_CODES[value.role];
  if (code) {
    return withPhrase(code, value.roleDetail);
  }
  return withPhrase("OTHER", encodeRoleText(value) ?? null);
};
