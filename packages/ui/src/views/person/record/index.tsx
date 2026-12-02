import { META_KEYS } from "@tilia/core";
import { HouseIcon, NetworkIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { RecordNotes } from "../../../components/panels/record-evidence";
import {
  askDeletePerson,
  askSetHomePerson,
} from "../../../components/person-actions";
import { RecordPage, RecordSection } from "../../../components/record-page";
import type { FieldDraft } from "../../../components/record-page";
import { useLocale, useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { useSnapshot } from "../../../state/app";
import { personOrder } from "../../persons/rows";
import { showInTree } from "../../tree/root";
import { PersonsCrumb } from "../breadcrumb";
import { MediaGallery } from "../detail/gallery";
import { PlausibilityHints } from "../detail/hints";
import { NamesOverview } from "../detail/names";
import { PlacesSection } from "../detail/places-section";
import {
  applyDraft,
  draftFromSnapshot,
  planDraft,
  rebaseDraft,
} from "../edit/draft";
import type { PersonDraft } from "../edit/draft";
import { MediaSection } from "../edit/media-section";
import { NameSection } from "../edit/name-section";
import { panelCounts } from "../panel-counts";
import { SourcesSection } from "../sources-section";
import { PersonHead } from "./head";
import { PersonTimeline } from "./timeline";

interface PersonRecordProps {
  personId: string;
  editing: boolean;
}

/**
 * A person, for reading and for editing. Portrait, name and the nearest
 * relatives lead the page in both states; below them the life in order,
 * then names, media, places, citations and notes.
 */
export const PersonRecord = ({ personId, editing }: PersonRecordProps) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const labels = useLabels();
  const stored = useMemo(
    () => draftFromSnapshot(snapshot, personId),
    [snapshot, personId]
  );
  const [session, setSession] = useState({ draft: stored, editing });
  let draft = stored;
  if (session.editing !== editing) {
    // Entering or leaving the edit state starts from the stored person.
    setSession({ draft: stored, editing });
  } else if (editing) {
    draft = rebaseDraft(snapshot, personId, session.draft);
    if (draft !== session.draft) {
      setSession({ draft, editing });
    }
  }
  const patch = (changes: Partial<PersonDraft>) => {
    setSession((current) => ({
      ...current,
      draft: { ...current.draft, ...changes },
    }));
  };
  const unnamedEvent = [
    ...draft.addedEvents,
    ...Object.values(draft.eventEdits),
  ].some((event) => event.type === "custom" && !event.customLabel.trim());
  const fields: FieldDraft = {
    changes: editing ? planDraft(snapshot, personId, draft).length : 0,
    problem: unnamedEvent ? t("edit.events.labelMissing") : null,
    write: (tx) => {
      applyDraft(tx, snapshot, personId, draft);
    },
  };
  const counts = panelCounts(snapshot, personId);
  const isHome = snapshot.meta.get(META_KEYS.homePersonId) === personId;
  const target = { id: personId, kind: "person" } as const;

  return (
    <RecordPage
      crumb={<PersonsCrumb />}
      defaultOrder={() => personOrder(snapshot, t("common:unnamed"), locale)}
      editing={editing}
      extra={[
        {
          icon: NetworkIcon,
          id: "graph",
          label: t("detail.showInTree"),
          priority: "rare",
          run: () => {
            showInTree(personId, "graph");
          },
        },
        {
          disabled: isHome,
          icon: HouseIcon,
          id: "home",
          label: t(isHome ? "header.isHome" : "header.setHome"),
          priority: "rare",
          run: () => {
            void askSetHomePerson(personId);
          },
        },
      ]}
      fields={fields}
      id={personId}
      onDelete={async () => {
        await askDeletePerson(personId);
      }}
      section="persons"
      subtitle={labels.lifespan(personId)}
      title={labels.person(personId)}
    >
      <PersonHead
        draft={draft}
        patch={patch}
        personId={personId}
        stored={stored}
      />
      <PlausibilityHints personId={personId} />
      <PersonTimeline
        draft={draft}
        patch={patch}
        personId={personId}
        stored={stored}
      />
      {editing ? (
        <NameSection autoFocus={false} draft={draft} patch={patch} />
      ) : (
        <NamesOverview personId={personId} />
      )}
      {editing ? (
        <MediaSection draft={draft} patch={patch} personId={personId} />
      ) : null}
      {!editing && counts.media > 0 ? (
        <RecordSection count={counts.media} title={t("edit.media.title")}>
          <MediaGallery personId={personId} />
        </RecordSection>
      ) : null}
      <PlacesSection personId={personId} />
      {editing || counts.sources > 0 ? (
        <RecordSection
          count={counts.sources || undefined}
          title={t("panels.tab.sources")}
        >
          <SourcesSection personId={personId} readOnly={!editing} />
        </RecordSection>
      ) : null}
      <RecordNotes target={target} />
    </RecordPage>
  );
};
