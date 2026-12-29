import type { TreeSnapshot } from "../../snapshot/types";

export type PartnerTag = "HUSB" | "WIFE";

const TAG_BY_SEX: Readonly<Record<string, PartnerTag | undefined>> = {
  F: "WIFE",
  M: "HUSB",
};

const opposite = (tag: PartnerTag): PartnerTag =>
  tag === "HUSB" ? "WIFE" : "HUSB";

/**
 * HUSB / WIFE for slot 1 and slot 2: by sex where that separates the two
 * partners, else by slot. An import reads HUSB into slot 1, so a mother
 * entered first has changed places in a file and its copies.
 */
export const partnerTags = (
  snapshot: TreeSnapshot,
  familyId: string
): [PartnerTag, PartnerTag] => {
  const partners = snapshot.partnersByFamily.get(familyId) ?? [];
  const tagOfSlot = (slot: number): PartnerTag | undefined => {
    const partner = partners.find((candidate) => candidate.slot === slot);
    const sex = partner ? snapshot.persons.get(partner.personId)?.sex : "";
    return TAG_BY_SEX[sex ?? ""];
  };
  const first = tagOfSlot(1);
  const second = tagOfSlot(2);
  if (first === second) {
    return ["HUSB", "WIFE"];
  }
  const firstTag = first ?? opposite(second ?? "WIFE");
  return [firstTag, opposite(firstTag)];
};
