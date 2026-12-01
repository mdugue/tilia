import type { Source } from "@tilia/core";
import { useState } from "react";

import { EditPage } from "../../components/edit-page";
import { FormSection } from "../../components/form-section";
import { EditableEvidence } from "../../components/panels/record-evidence";
import { SectionCrumb } from "../../components/record-page";
import { useTranslation } from "../../i18n";
import {
  SourceArchiveDialog,
  SourceFields,
  useSourceDraft,
} from "./source-form";
import type { ArchiveRequest } from "./source-form";

/** The edit page of a source: its fields as a draft, attachments below. */
export const SourceEdit = ({ source }: { source: Source }) => {
  const { t } = useTranslation("sources");
  const form = useSourceDraft(source);
  const [archive, setArchive] = useState<ArchiveRequest>();
  return (
    <EditPage
      back={{ id: source.id, view: "sources" }}
      crumb={<SectionCrumb section="sources" />}
      dirty={form.dirty}
      immediate={
        <>
          <EditableEvidence
            citations={false}
            target={{ id: source.id, kind: "source" }}
          />
          <SourceArchiveDialog
            archive={archive}
            draft={form.draft}
            onClose={() => {
              setArchive(undefined);
            }}
            patch={form.patch}
          />
        </>
      }
      store={form.save}
      title={t("registers:record.editTitle", { name: source.title })}
      valid={form.valid}
    >
      <FormSection hint={t("edit.hint")} title={t("sections.details")}>
        <SourceFields
          draft={form.draft}
          onEditArchive={setArchive}
          patch={form.patch}
        />
      </FormSection>
    </EditPage>
  );
};
