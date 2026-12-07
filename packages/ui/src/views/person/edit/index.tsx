import { CheckIcon, XIcon } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";

import type { PageAction } from "../../../components/action-bar";
import { useEditGuards } from "../../../components/edit-guards";
import { confirmLeaving, EditFrame } from "../../../components/edit-page";
import { settlePage, useOpenDraft } from "../../../components/edit-session";
import { useTranslation } from "../../../i18n";
import { announceSaved } from "../../../lib/backup-action";
import { run } from "../../../lib/run";
import { draftSession, saveDraft } from "../../../state/app";
import { useSteppedChange } from "../../../state/draft-steps";
import { leaveTo, navigate } from "../../../state/router";
import type { Route } from "../../../state/router";
import { PersonsCrumb } from "../breadcrumb";
import {
  createFromDraft,
  differsFrom,
  emptyDraft,
  patchDraft,
  changedFields,
} from "./draft";
import type { DraftPatch } from "./draft";
import { EventsSection } from "./events-section";
import { IdentitySection } from "./identity-section";
import { MediaSection } from "./media-section";
import { NameSection } from "./name-section";
import { NotesSection } from "./notes-section";
import { VitalsSection } from "./vitals-section";

const goBack = (): void => {
  if (globalThis.history.length > 1) {
    globalThis.history.back();
  } else {
    navigate({ view: "persons" }, { force: true, replace: true });
  }
};

/**
 * The page on which a new person is entered. Everything typed here is a
 * draft, and so is what is written on the way (a file that is added):
 * Save creates the person with all of it in one undoable step and leads
 * to their page, Cancel drops it.
 */
export const NewPersonView = () => {
  const { t } = useTranslation("persons");
  const [session, setSession] = useState(() => {
    const empty = emptyDraft();
    return { draft: empty, initial: empty };
  });
  const { draft, initial } = session;
  const [saving, setSaving] = useState(false);
  useOpenDraft(true);
  const dirty = differsFrom(draft, initial);
  const change = useSteppedChange(session, setSession);
  const patch = (changes: DraftPatch) => {
    change(changedFields(changes), (current) => ({
      ...current,
      draft: patchDraft(current.draft, changes),
    }));
  };
  const latest = useRef(draft);
  useLayoutEffect(() => {
    latest.current = draft;
  });

  /** Creates the person and leads to their page, or on to `then`. */
  const save = async (then?: Route) => {
    if (saving || !dirty) {
      return;
    }
    setSaving(true);
    // A file that is still being read in belongs to the person.
    const opened = draftSession();
    await settlePage();
    if (draftSession() !== opened) {
      // The page was left while Save waited for a file: nothing to store.
      return;
    }
    const savedId = await run(
      async () => await saveDraft((tx) => createFromDraft(tx, latest.current))
    );
    setSaving(false);
    if (savedId) {
      void announceSaved();
      leaveTo(then ?? { id: savedId, view: "person" }, { force: true });
    }
  };
  const confirmLeave = async (to: Route | null): Promise<boolean> =>
    !dirty || (await confirmLeaving(to, save));
  const cancel = async () => {
    if (await confirmLeave(null)) {
      goBack();
    }
  };
  useEditGuards({
    confirmLeave,
    dirty,
    onCancel: () => {
      void cancel();
    },
    onSave: () => {
      void save();
    },
  });

  const actions: PageAction[] = [
    {
      icon: XIcon,
      id: "cancel",
      label: t("common:actions.cancel"),
      priority: "plain",
      run: () => {
        void cancel();
      },
    },
    {
      disabled: saving || !dirty,
      icon: CheckIcon,
      id: "save",
      label: t("edit.save"),
      priority: "primary",
      run: () => {
        void save();
      },
    },
  ];
  return (
    <EditFrame
      actions={actions}
      crumb={<PersonsCrumb />}
      subtitle={dirty ? t("registers:record.unsaved") : ""}
      title={t("edit.newTitle")}
    >
      <p className="text-muted-foreground pt-7 text-sm">{t("edit.newHint")}</p>
      <div className="flex flex-col">
        <NameSection autoFocus draft={draft} patch={patch} />
        <IdentitySection draft={draft} patch={patch} />
        <VitalsSection draft={draft} patch={patch} stored={initial.vitals} />
        <EventsSection draft={draft} patch={patch} personId={null} />
        <MediaSection draft={draft} patch={patch} personId={null} />
        <NotesSection draft={draft} patch={patch} personId={null} />
      </div>
    </EditFrame>
  );
};
