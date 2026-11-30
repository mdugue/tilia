import type { TreeSnapshot } from "@tilia/core";
import { useCallback } from "react";

import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";

/** Partner ids of a family by slot; `null` for an empty slot. */
export const partnerSlots = (
  snapshot: TreeSnapshot,
  familyId: string
): [string | null, string | null] => {
  const partners = snapshot.partnersByFamily.get(familyId) ?? [];
  return [
    partners.find((partner) => partner.slot === 1)?.personId ?? null,
    partners.find((partner) => partner.slot !== 1)?.personId ?? null,
  ];
};

/** "Johann Lindner ∞ Maria Weber", with a placeholder for a missing partner. */
export const useFamilyLabel = (): ((familyId: string) => string) => {
  const snapshot = useSnapshot();
  const labels = useLabels();
  const { t } = useTranslation("families");
  return useCallback(
    (familyId: string) =>
      partnerSlots(snapshot, familyId)
        .map((personId) =>
          personId ? labels.person(personId) : t("unknownPartner")
        )
        .join(" ∞ "),
    [snapshot, labels, t]
  );
};
