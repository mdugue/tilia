import type { Place } from "@tilia/core";

import { EditPage } from "../../components/edit-page";
import { FormSection } from "../../components/form-section";
import { EditableEvidence } from "../../components/panels/record-evidence";
import { useTranslation } from "../../i18n";
import { PlaceFields, usePlaceDraft } from "./place-form";
import { PlaceNames } from "./place-names";
import { PlacesCrumb } from "./place-page";

/** The edit page of a place: its fields as a draft, names and attachments below. */
export const PlaceEdit = ({ place }: { place: Place }) => {
  const { t } = useTranslation("places");
  const form = usePlaceDraft(place);
  return (
    <EditPage
      back={{ id: place.id, view: "places" }}
      crumb={<PlacesCrumb />}
      dirty={form.dirty}
      immediate={
        <>
          <div className="py-9">
            <PlaceNames placeId={place.id} />
          </div>
          <EditableEvidence target={{ id: place.id, kind: "place" }} />
        </>
      }
      store={form.save}
      title={t("registers:record.editTitle", { name: place.name })}
      valid={form.valid}
    >
      <FormSection hint={t("edit.hint")} title={t("sections.details")}>
        <PlaceFields draft={form.draft} patch={form.patch} place={place} />
      </FormSection>
    </EditPage>
  );
};
