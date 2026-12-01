import { families } from "@tilia/core";
import type { FamilyType } from "@tilia/core";
import { useState } from "react";

import { DonePage } from "../../components/edit-page";
import { useFamilyLabel } from "../../components/editors/family-label";
import { FamilyLinkDialog } from "../../components/editors/family-link-dialog";
import type { LinkRequest } from "../../components/editors/family-plan";
import { OptionSelect } from "../../components/editors/form-parts";
import { FormSection } from "../../components/form-section";
import { EditableEvidence } from "../../components/panels/record-evidence";
import { SectionCrumb } from "../../components/record-page";
import { useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";
import { ChildrenCard } from "./children-card";
import { FamilyEvents } from "./family-events";
import { useFamilyTypeOptions } from "./new-family-dialog";
import { PartnersCard } from "./partners-card";

/**
 * The edit page of a family. A family consists of links between persons
 * and of events with a dialog of their own, so every change here is stored
 * at once and can be undone from the change history.
 */
export const FamilyEdit = ({ familyId }: { familyId: string }) => {
  const { t } = useTranslation("families");
  const snapshot = useSnapshot();
  const familyLabel = useFamilyLabel();
  const types = useFamilyTypeOptions();
  const [request, setRequest] = useState<LinkRequest | null>(null);
  const family = snapshot.families.get(familyId);

  const setType = async (type: FamilyType) => {
    await run(async () => {
      await mutate((tx) => {
        tx.update(families, familyId, { type });
      });
    });
  };

  return (
    <DonePage
      back={{ id: familyId, view: "families" }}
      crumb={<SectionCrumb section="families" />}
      title={t("registers:record.editTitle", { name: familyLabel(familyId) })}
    >
      <FormSection hint={t("edit.partnersHint")} title={t("detail.partners")}>
        <PartnersCard familyId={familyId} onLink={setRequest} />
        <OptionSelect
          label={t("detail.type")}
          onChange={(type) => {
            void setType(type);
          }}
          options={types}
          value={family?.type ?? "unknown"}
        />
      </FormSection>
      <div className="py-9">
        <FamilyEvents familyId={familyId} />
      </div>
      <FormSection hint={t("edit.childrenHint")} title={t("detail.children")}>
        <ChildrenCard familyId={familyId} onLink={setRequest} />
      </FormSection>
      <EditableEvidence target={{ id: familyId, kind: "family" }} />
      <FamilyLinkDialog
        onClose={() => {
          setRequest(null);
        }}
        request={request}
      />
    </DonePage>
  );
};
