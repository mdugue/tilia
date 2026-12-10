import type { EventType, ParticipantRole, TreeSnapshot } from "@urahn/core";
import type { TFunction } from "i18next";

/** What decides the word for a role besides the role itself. */
export interface RoleFor {
  /** The sex of who had the role: "Pate" or "Patin". */
  sex?: string | null;
  /** At a wedding a witness is a "Trauzeuge". */
  wedding?: boolean;
}

/** The context that picks the word for a man or a woman, if known. */
export const contextOf = (
  sex: string | null | undefined
): string | undefined => {
  if (sex === "M") {
    return "male";
  }
  return sex === "F" ? "female" : undefined;
};

/**
 * The word for a role: "Patin" for a woman, "Pate" for a man,
 * "Pate/Patin" when nobody knows; "Trauzeuge" at a wedding.
 */
export const roleWord = (
  t: TFunction<"persons">,
  role: ParticipantRole,
  { sex, wedding = false }: RoleFor = {}
): string => {
  if (role === "other") {
    return t("ties.unnamed");
  }
  const context = contextOf(sex);
  if (role === "witness" && wedding) {
    return t("domain:role.witnessWedding", { context });
  }
  return t(`domain:role.${role}`, { context });
};

/** How a tie reads: the words of the file or the user, else its role. */
export const tieLabel = (
  t: TFunction<"persons">,
  fields: { role: ParticipantRole; roleDetail: string | null },
  roleFor: RoleFor = {}
): string => fields.roleDetail?.trim() || roleWord(t, fields.role, roleFor);

/** The sex the snapshot knows for a person, for the word of their role. */
export const sexOf = (
  snapshot: TreeSnapshot,
  personId: string | null
): string | null =>
  personId ? (snapshot.persons.get(personId)?.sex ?? null) : null;

/** A wedding's witnesses are its "Trauzeugen". */
export const isWedding = (type: EventType): boolean => type === "marriage";

/** The plural heading of those who had a role: "Paten", "Trauzeugen". */
export const groupWord = (
  t: TFunction<"persons">,
  role: ParticipantRole,
  wedding: boolean
): string => {
  if (role === "witness" && wedding) {
    return t("circle.groups.witnessWedding");
  }
  return role === "principal"
    ? t("circle.groups.other")
    : t(`circle.groups.${role}`);
};
