import type { Source } from "@tilia/core";

import { EditPage } from "../../components/edit-page";
import { FormSection } from "../../components/form-section";
import { EditableEvidence } from "../../components/panels/record-evidence";
import { SectionCrumb } from "../../components/record-page";
import { useTranslation } from "../../i18n";
import { SourceFields, useSourceDraft } from "./source-form";

/** The edit page of a source: its fields as a draft, attachments below. */
export const SourceEdit = ({ source }: { source: Source }) => {
  const { t } = useTranslation("sources");
  const form = useSourceDraft(source);
  return (
    <EditPage
      back={{ id: source.id, view: "sources" }}
      crumb={<SectionCrumb section="sources" />}
      dirty={form.dirty}
      immediate={
        <EditableEvidence
          citations={false}
          target={{ id: source.id, kind: "source" }}
        />
      }
      store={form.save}
      title={t("registers:record.editTitle", { name: source.title })}
      valid={form.valid}
    >
      <FormSection hint={t("edit.hint")} title={t("sections.details")}>
        <SourceFields draft={form.draft} patch={form.patch} />
      </FormSection>
    </EditPage>
  );
};
