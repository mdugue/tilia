import type { TreeSnapshot } from "@tilia/core";
import { toast } from "@ui-sdk/react/toast";
import { useMemo } from "react";

import { useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";
import { applyFamilyPlan, planLink } from "./family-plan";
import type { LinkRequest } from "./family-plan";
import { LinkPersonDialog } from "./link-person-dialog";

const TITLE_KEY: Record<LinkRequest["kind"], string> = {
  child: "link.title.child",
  "family-child": "link.title.child",
  "family-partner": "link.title.partner",
  parent: "link.title.parent",
  partner: "link.title.partner",
};

/** People who must not be offered: the person and the family's members. */
const excludedFor = (
  snapshot: TreeSnapshot,
  request: LinkRequest | null
): string[] => {
  if (!request) {
    return [];
  }
  const ids = "personId" in request ? [request.personId] : [];
  if (request.familyId) {
    for (const partner of snapshot.partnersByFamily.get(request.familyId) ??
      []) {
      ids.push(partner.personId);
    }
    for (const child of snapshot.childrenByFamily.get(request.familyId) ?? []) {
      ids.push(child.childId);
    }
  }
  return ids;
};

interface FamilyLinkDialogProps {
  /** `null` = closed. */
  request: LinkRequest | null;
  onClose: () => void;
}

/**
 * Connects an existing person as a parent, partner or child, creating or
 * reusing families as needed (never more than two partners per family).
 */
export const FamilyLinkDialog = ({
  request,
  onClose,
}: FamilyLinkDialogProps) => {
  const { t } = useTranslation("families");
  const snapshot = useSnapshot();
  const exclude = useMemo(
    () => excludedFor(snapshot, request),
    [snapshot, request]
  );

  const link = async (pickedId: string) => {
    if (!request) {
      return;
    }
    const plan = planLink(snapshot, request, pickedId);
    if (plan.kind === "none") {
      toast.error(t(`link.refused.${plan.reason}`));
      return;
    }
    await run(async () => {
      await mutate((tx) => applyFamilyPlan(tx, plan, pickedId));
    });
    onClose();
  };

  return (
    <LinkPersonDialog
      exclude={exclude}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      onPick={(pickedId) => {
        void link(pickedId);
      }}
      open={request !== null}
      title={t(request ? TITLE_KEY[request.kind] : "link.title.partner")}
    />
  );
};
