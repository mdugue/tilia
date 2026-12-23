import { homePersonOf } from "@urahn/core";
import { FrameIcon, HouseIcon, NetworkIcon } from "lucide-react";
import { lazy, Suspense, useMemo, useState } from "react";

import { mergeFields } from "../../../components/edit-session";
import type { FieldDraft } from "../../../components/edit-session";
import { EvidenceSuggestions } from "../../../components/panels/evidence";
import { RecordNotes } from "../../../components/panels/record-evidence";
import {
  askDeletePerson,
  makeHomePerson,
} from "../../../components/person-actions";
import { mergePageAction } from "../../../components/record-actions";
import { RecordPage, RecordSection } from "../../../components/record-page";
import { useRowEdits } from "../../../components/row-edits";
import { useLocale, useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import {
  usePlatform,
  useSnapshot,
  useStoredSnapshot,
} from "../../../state/app";
import { useSteppedChange } from "../../../state/draft-steps";
import { navigate } from "../../../state/router";
import { personOrder } from "../../persons/rows";
import { showInTree, useTreeAhead } from "../../tree/root";
import { PersonsCrumb } from "../breadcrumb";
import { usePersonSuggestions } from "../claim-label";
import { PlausibilityHints } from "../detail/hints";
import { PlacesSection } from "../detail/places-section";
import {
  applyDraft,
  draftFromSnapshot,
  hasUnnamedEvent,
  otherEventsOf,
  patchDraft,
  changedFields,
  planDraft,
  rebaseDraft,
} from "../edit/draft";
import type { DraftPatch } from "../edit/draft";
import { MediaSection } from "../edit/media-section";
import { panelCounts } from "../panel-counts";
import { SourcesSection } from "../sources-section";
import { EVENT_ROWS, hasUnnamedUnionEvent } from "./event-row";
import { PersonHead } from "./head";
import { PersonKin } from "./kin";
import { PersonResearch } from "./research";
import { PersonTies, tieRows } from "./ties";
import { PersonTimeline } from "./timeline";

// Only Urahn Atelier shows it (ADR 019), so Urahn does not load it.
const FindRelatives = lazy(async () => await import("../find"));

interface PersonRecordProps {
  personId: string;
  editing: boolean;
}

/**
 * A person, for reading and for editing. Portrait and name lead the page
 * in both states, with birth and death; below them the families, the life
 * in order, the people around it, then media, places, citations and notes.
 */
export const PersonRecord = ({ personId, editing }: PersonRecordProps) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const storedSnapshot = useStoredSnapshot();
  useTreeAhead(personId);
  const locale = useLocale();
  const labels = useLabels();
  const stored = useMemo(
    () => draftFromSnapshot(snapshot, personId),
    [snapshot, personId]
  );
  const [session, setSession] = useState({
    base: stored,
    draft: stored,
    editing,
  });
  let draft = stored;
  if (session.editing !== editing) {
    // Entering or leaving the edit state starts from the stored person.
    setSession({ base: stored, draft: stored, editing });
  } else if (editing) {
    draft = rebaseDraft(session.draft, session.base, stored);
    if (session.base !== stored) {
      setSession({ base: stored, draft, editing });
    }
  }
  const change = useSteppedChange(session, setSession);
  const patch = (changes: DraftPatch) => {
    change(changedFields(changes), (current) => ({
      ...current,
      draft: patchDraft(current.draft, changes),
    }));
  };
  const ties = useMemo(() => tieRows(personId), [personId]);
  const tieEdits = useRowEdits(ties, editing);
  const unionEdits = useRowEdits(EVENT_ROWS, editing);
  // Events added in this draft are in the tree already; one of the
  // person's own kind still needs its words before the page can save.
  const unnamed =
    hasUnnamedEvent(
      draft,
      otherEventsOf(snapshot, personId),
      (id) => !storedSnapshot.events.has(id)
    ) ||
    hasUnnamedUnionEvent(
      (snapshot.familiesByPartner.get(personId) ?? []).flatMap(
        (familyId) => snapshot.eventsByFamily.get(familyId) ?? []
      ),
      unionEdits,
      storedSnapshot
    );
  const fields: FieldDraft = {
    ...mergeFields(
      {
        changes: editing ? planDraft(snapshot, personId, draft).length : 0,
        write: (tx) => {
          applyDraft(tx, snapshot, personId, draft);
        },
      },
      tieEdits,
      unionEdits
    ),
    problem: unnamed ? t("edit.events.labelMissing") : null,
  };
  const counts = panelCounts(snapshot, personId);
  const suggestions = usePersonSuggestions(personId);
  const isHome = homePersonOf(snapshot) === personId;
  const target = { id: personId, kind: "person" } as const;
  const { research } = usePlatform();

  return (
    <RecordPage
      crumb={<PersonsCrumb />}
      defaultOrder={() =>
        personOrder(snapshot, t("common:unnamedPerson"), locale)
      }
      editing={editing}
      extra={[
        {
          command: "record.tree",
          icon: NetworkIcon,
          id: "graph",
          label: t("detail.showInTree"),
          priority: "aside",
          run: () => {
            showInTree(personId, "graph");
          },
        },
        {
          icon: FrameIcon,
          id: "poster",
          label: t("detail.showAsPoster"),
          priority: "rare" as const,
          run: () => {
            navigate({ id: personId, view: "poster" });
          },
        },
        {
          disabled: isHome,
          icon: HouseIcon,
          id: "home",
          label: t(isHome ? "header.isHome" : "header.setHome"),
          priority: "rare",
          run: () => {
            void makeHomePerson(personId);
          },
        },
        mergePageAction("person", personId),
      ]}
      fields={fields}
      id={personId}
      onDelete={async () => {
        await askDeletePerson(personId);
      }}
      section="persons"
      title={labels.person(personId)}
    >
      <EvidenceSuggestions suggestions={suggestions}>
        <PersonHead
          draft={draft}
          patch={patch}
          personId={personId}
          stored={stored}
        />
        <PlausibilityHints personId={personId} />
        <PersonKin draft={draft} patch={patch} personId={personId} />
        <PersonTimeline
          draft={draft}
          patch={patch}
          personId={personId}
          stored={stored}
          unions={unionEdits}
        />
        <PersonTies edits={tieEdits} personId={personId} />
        <MediaSection
          draft={draft}
          patch={patch}
          personId={personId}
          readOnly={!editing}
        />
        <PlacesSection personId={personId} />
        {counts.sources > 0 ? (
          <RecordSection count={counts.sources} title={t("panels.tab.sources")}>
            <SourcesSection personId={personId} />
          </RecordSection>
        ) : null}
        <RecordNotes target={target} />
        {research && !editing ? (
          <Suspense fallback={null}>
            <FindRelatives adapter={research} personId={personId} />
          </Suspense>
        ) : null}
        <PersonResearch draft={draft} />
      </EvidenceSuggestions>
    </RecordPage>
  );
};
