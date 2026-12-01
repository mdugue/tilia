import { useMemo, useState } from "react";

import { AddRelativeMenu } from "../../../components/editors/add-relative-menu";
import { FamilyLinkDialog } from "../../../components/editors/family-link-dialog";
import type { LinkRequest } from "../../../components/editors/family-plan";
import { freeSlotOf } from "../../../components/editors/family-plan";
import { FormSection } from "../../../components/form-section";
import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { useSnapshot } from "../../../state/app";
import type { NewPersonLink } from "../../../state/ui";
import { parentFamiliesOf, unionsOf } from "../relatives";

interface LinkAction {
  key: string;
  label: string;
  existing: LinkRequest;
  created: NewPersonLink;
}

interface LinksSectionProps {
  personId: string;
  /** Leaves the page for the new person's editor. */
  onNewPerson: (link: NewPersonLink) => void;
}

/**
 * Adds relatives. Unlike the rest of the page these links are written at
 * once, which is why they live in a block of their own.
 */
export const LinksSection = ({ personId, onNewPerson }: LinksSectionProps) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const [request, setRequest] = useState<LinkRequest | null>(null);
  const actions = useMemo((): LinkAction[] => {
    const openSlot = parentFamiliesOf(snapshot, personId).find(
      (family) => freeSlotOf(snapshot, family.familyId) !== null
    );
    const unions = unionsOf(snapshot, personId);
    const children: LinkAction[] = unions.map((union) => ({
      created: { familyId: union.familyId, kind: "child-of-family" },
      existing: { familyId: union.familyId, kind: "child", personId },
      key: `child:${union.familyId}`,
      label: union.partnerId
        ? t("edit.links.childWith", {
            name: labels.person(union.partnerId, "short"),
          })
        : t("family.addChild"),
    }));
    const openUnions: LinkAction[] = unions
      .filter((union) => union.partnerId === null)
      .map((union) => ({
        created: { familyId: union.familyId, kind: "partner-in-family" },
        existing: { familyId: union.familyId, kind: "partner", personId },
        key: `partner:${union.familyId}`,
        label: t("edit.links.partnerInUnion"),
      }));
    return [
      {
        created: openSlot
          ? { familyId: openSlot.familyId, kind: "partner-in-family" }
          : { childId: personId, kind: "parent-of" },
        existing: { kind: "parent", personId },
        key: "parent",
        label: t("family.addParent"),
      },
      {
        created: { kind: "partner-of", personId },
        existing: { kind: "partner", personId },
        key: "partner",
        label: t("family.addPartner"),
      },
      ...openUnions,
      ...(children.length > 0
        ? children
        : [
            {
              created: { kind: "child-of-person", parentId: personId },
              existing: { kind: "child", personId },
              key: "child",
              label: t("family.addChild"),
            } satisfies LinkAction,
          ]),
    ];
  }, [snapshot, personId, labels, t]);
  return (
    <FormSection hint={t("edit.links.hint")} title={t("edit.links.title")}>
      <div className="-ms-2 flex flex-wrap gap-x-1 gap-y-1">
        {actions.map((action) => (
          <AddRelativeMenu
            key={action.key}
            label={action.label}
            onExisting={() => {
              setRequest(action.existing);
            }}
            onNew={() => {
              onNewPerson(action.created);
            }}
          />
        ))}
      </div>
      <FamilyLinkDialog
        onClose={() => {
          setRequest(null);
        }}
        request={request}
      />
    </FormSection>
  );
};
