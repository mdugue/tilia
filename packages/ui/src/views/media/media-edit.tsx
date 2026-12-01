import type { MediaItem } from "@tilia/core";

import { EditPage } from "../../components/edit-page";
import { FormSection } from "../../components/form-section";
import { SectionCrumb } from "../../components/record-page";
import { useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { kindOfItem } from "./logic";
import { MediaFields, useMediaDraft } from "./media-form";
import { MediaLinks } from "./media-links";
import { mediaTitleOf } from "./thumb";

/** The edit page of a media item: catalogue data as a draft, links below. */
export const MediaEdit = ({ item }: { item: MediaItem }) => {
  const { t } = useTranslation("media");
  const snapshot = useSnapshot();
  const form = useMediaDraft(item);
  const title = mediaTitleOf(item);
  return (
    <EditPage
      back={{ id: item.id, view: "media" }}
      crumb={<SectionCrumb section="media" />}
      dirty={form.dirty}
      immediate={
        <div className="py-9">
          <MediaLinks
            image={
              item.thumbnailDataUrl
                ? { alt: title, source: item.thumbnailDataUrl }
                : null
            }
            links={snapshot.mediaLinksByMedia.get(item.id) ?? []}
            mediaId={item.id}
            regions={kindOfItem(item) === "image"}
          />
        </div>
      }
      store={form.save}
      title={t("registers:record.editTitle", { name: title })}
      valid
    >
      <FormSection title={t("sections.details")}>
        <MediaFields draft={form.draft} patch={form.patch} />
      </FormSection>
    </EditPage>
  );
};
