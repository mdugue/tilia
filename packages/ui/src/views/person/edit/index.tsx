import { toast } from "@ui-sdk/react/toast";
import { CheckIcon, XIcon } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";

import type { PageAction } from "../../../components/action-bar";
import { useEditGuards } from "../../../components/edit-guards";
import { confirmDiscard, EditFrame } from "../../../components/edit-page";
import { settlePage, useOpenDraft } from "../../../components/edit-session";
import { useTranslation } from "../../../i18n";
import { announceSaved } from "../../../lib/backup-action";
import { run } from "../../../lib/run";
import { draftSession, saveDraft, waitsForSave } from "../../../state/app";
import { useSteppedChange } from "../../../state/draft-steps";
import {
  registerRoute,
  leaveBack,
  leaveTo,
  navigate,
} from "../../../state/router";
import type { Route } from "../../../state/router";
import { PersonsCrumb } from "../breadcrumb";
import {
  createFromDraft,
  differsFrom,
  emptyDraft,
  hasUnnamedEvent,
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

const back = (): void => {
  if (!leaveBack()) {
    navigate(registerRoute("persons"), { force: true, replace: true });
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
  const storing = useRef(false);
  const latest = useRef(draft);
  useLayoutEffect(() => {
    latest.current = draft;
  });

  /** Creates the person and leads to their page, or on to `then`. */
  const save = async (then?: Route) => {
    if (storing.current) {
      return;
    }
    storing.current = true;
    setSaving(true);
    // A file that is still being read in belongs to the person.
    const opened = draftSession();
    await settlePage();
    if (draftSession() !== opened) {
      // The page was left while Save waited for a file: nothing to store.
      return;
    }
    if (!differsFrom(latest.current, initial)) {
      storing.current = false;
      setSaving(false);
      toast.error(t("edit.nothingYet"));
      return;
    }
    if (hasUnnamedEvent(latest.current)) {
      storing.current = false;
      setSaving(false);
      toast.error(t("edit.events.labelMissing"));
      return;
    }
    const savedId = await run(
      async () => await saveDraft((tx) => createFromDraft(tx, latest.current))
    );
    storing.current = false;
    setSaving(false);
    if (savedId) {
      void announceSaved();
      leaveTo(then ?? { id: savedId, view: "person" }, { force: true });
    }
  };
  /**
   * A person who is not created yet is not saved on the way elsewhere: the
   * page asks before it drops what was typed. One way is different: a
   * record the page itself added (a file) is not there without the
   * person, so the way to it creates the person first.
   */
  const confirmLeave = async (to: Route | null = null): Promise<boolean> => {
    if (!dirty) {
      return true;
    }
    if (to && "id" in to && to.id && waitsForSave(to.id)) {
      void save(to);
      return false;
    }
    return await confirmDiscard();
  };
  const cancel = async () => {
    if (await confirmLeave()) {
      back();
    }
  };
  useEditGuards({
    confirmLeave,
    dirty,
  });

  const actions: PageAction[] = [
    {
      command: "edit.cancel",
      icon: XIcon,
      id: "cancel",
      label: t("common:actions.cancel"),
      priority: "plain",
      run: () => {
        void cancel();
      },
    },
    {
      command: "edit.save",
      disabled: saving,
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
        <VitalsSection draft={draft} patch={patch} />
        <EventsSection draft={draft} patch={patch} />
        <MediaSection draft={draft} patch={patch} personId={null} />
        <NotesSection draft={draft} patch={patch} />
      </div>
    </EditFrame>
  );
};
