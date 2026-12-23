import { toast } from "@ui-sdk/react/toast";
import { addPerson, tieClashesOf } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { useMemo } from "react";

import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";
import { namesFromText } from "../person-picker/create";
import { askTies } from "./child-ties";
import { applyFamilyPlan, planLink } from "./family-plan";
import type { LinkRequest } from "./family-plan";
import { likelySurnames } from "./likely-surnames";
import { LinkPersonDialog } from "./link-person-dialog";

const TITLE_KEY: Record<LinkRequest["kind"], string> = {
  child: "link.title.child",
  "family-child": "link.title.child",
  "family-partner": "link.title.partner",
  parent: "link.title.parent",
  partner: "link.title.partner",
  sibling: "link.title.sibling",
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
  // A child of the person's own: none of their partners.
  if (request.kind === "child" && !request.familyId) {
    for (const familyId of snapshot.familiesByPartner.get(request.personId) ??
      []) {
      for (const partner of snapshot.partnersByFamily.get(familyId) ?? []) {
        ids.push(partner.personId);
      }
    }
  }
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
 * Connects a person as a parent, partner or child: one from the project or
 * one created from the typed name. Families are created or reused as
 * needed (never more than two partners per family).
 */
export const FamilyLinkDialog = ({
  request,
  onClose,
}: FamilyLinkDialogProps) => {
  const { t } = useTranslation("families");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const exclude = useMemo(
    () => excludedFor(snapshot, request),
    [snapshot, request]
  );

  const surnames = useMemo(
    () => likelySurnames(snapshot, request),
    [snapshot, request]
  );

  const link = async (pickedId: string) => {
    if (!request) {
      return;
    }
    let plan = planLink(snapshot, request, pickedId);
    if (plan.kind === "none") {
      toast.error(t(`link.refused.${plan.reason}`));
      return;
    }
    if (plan.kind === "merge-family") {
      const clashes = tieClashesOf(snapshot, plan.keepId, [plan.otherId]);
      if (clashes.length > 0) {
        // The search is answered; the question takes its place.
        onClose();
      }
      const ties = await askTies(clashes);
      if (!ties) {
        return;
      }
      plan = { ...plan, ties };
    }
    const settled = plan;
    const done = await run(async () => {
      await mutate((tx) => applyFamilyPlan(tx, settled, pickedId, snapshot));
      return true;
    });
    if (done && plan.kind === "merge-family") {
      const [first, second] = (
        snapshot.partnersByFamily.get(plan.keepId) ?? []
      ).map((partner) => labels.person(partner.personId, "short"));
      toast.success(
        t("link.merged", { first, second: second ?? labels.person(pickedId) })
      );
    }
    onClose();
  };

  const create = async (name: string) => {
    if (!request) {
      return;
    }
    await run(async () => {
      await mutate((tx) => {
        const personId = addPerson(tx, { names: namesFromText(name) });
        applyFamilyPlan(tx, planLink(snapshot, request, personId), personId);
      });
    });
    onClose();
  };

  return (
    <LinkPersonDialog
      exclude={exclude}
      onCreate={(name) => {
        void create(name);
      }}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      onPick={(pickedId) => {
        void link(pickedId);
      }}
      open={request !== null}
      surnames={surnames}
      title={t(request ? TITLE_KEY[request.kind] : "link.title.partner")}
    />
  );
};
