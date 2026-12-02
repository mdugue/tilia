import { CheckIcon, XIcon } from "lucide-react";
import { useState } from "react";

import type { PageAction } from "../../../components/action-bar";
import { useEditGuards } from "../../../components/edit-guards";
import { confirmDiscard, EditFrame } from "../../../components/edit-page";
import { useTranslation } from "../../../i18n";
import { run } from "../../../lib/run";
import { mutate } from "../../../state/app";
import { leaveTo, navigate } from "../../../state/router";
import { PersonsCrumb } from "../breadcrumb";
import { createFromDraft, differsFrom, emptyDraft } from "./draft";
import type { PersonDraft } from "./draft";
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
 * draft: Save creates the person in one undoable step and leads to their
 * page, Cancel drops it.
 */
export const NewPersonView = () => {
  const { t } = useTranslation("persons");
  const [session, setSession] = useState(() => {
    const empty = emptyDraft();
    return { draft: empty, initial: empty };
  });
  const { draft, initial } = session;
  const [saving, setSaving] = useState(false);
  const dirty = differsFrom(draft, initial);
  const patch = (changes: Partial<PersonDraft>) => {
    setSession((current) => ({
      ...current,
      draft: { ...current.draft, ...changes },
    }));
  };

  const save = async () => {
    if (saving || !dirty) {
      return;
    }
    setSaving(true);
    const savedId = await run(
      async () => await mutate((tx) => createFromDraft(tx, draft)),
      { success: t("common:feedback.saved") }
    );
    setSaving(false);
    if (savedId) {
      leaveTo({ id: savedId, view: "person" }, { force: true });
    }
  };
  const confirmLeave = async (): Promise<boolean> =>
    !dirty || (await confirmDiscard());
  const cancel = async () => {
    if (await confirmLeave()) {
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
