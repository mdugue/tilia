import { confirm } from "@ui-sdk/react/alert-dialog";
import { CheckIcon, XIcon } from "lucide-react";
import { useMemo, useRef, useState } from "react";

import { ActionBar } from "../../../components/action-bar";
import type { PageAction } from "../../../components/action-bar";
import { Morph } from "../../../components/morph";
import { Page } from "../../../components/page";
import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { run } from "../../../lib/run";
import { mutate, useSnapshot } from "../../../state/app";
import { navigate } from "../../../state/router";
import { closeNewPerson, openNewPerson, useUi } from "../../../state/ui";
import type { NewPersonLink } from "../../../state/ui";
import { PersonsCrumb } from "../breadcrumb";
import { DangerSection } from "./danger-section";
import {
  applyDraft,
  createFromDraft,
  differsFrom,
  draftFromSnapshot,
  emptyDraft,
  planDraft,
  rebaseDraft,
} from "./draft";
import type { PersonDraft } from "./draft";
import { EventsSection } from "./events-section";
import { FamilySection } from "./family-section";
import { useEditGuards } from "./guards";
import { IdentitySection } from "./identity-section";
import { LinksSection } from "./links-section";
import { MediaSection } from "./media-section";
import { NameSection } from "./name-section";
import { NotesSection } from "./notes-section";
import { PlacesSection } from "./places-section";
import { PortraitButton } from "./portrait";
import { RecordsSection } from "./records-section";
import { VitalsSection } from "./vitals-section";

const NO_LINK: NewPersonLink = { kind: "none" };

const goBack = (): void => {
  if (globalThis.history.length > 1) {
    globalThis.history.back();
  } else {
    navigate({ view: "persons" }, { force: true, replace: true });
  }
};

/** "Will be created as a child of Anna Meier", for a linked new person. */
const useLinkContext = (link: NewPersonLink): string => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  if (link.kind === "child-of-person") {
    return t("new.asChildOf", { name: labels.person(link.parentId) });
  }
  if (link.kind === "parent-of") {
    return t("new.asParentOf", { name: labels.person(link.childId) });
  }
  if (link.kind === "partner-of") {
    return t("new.asPartnerOf", { name: labels.person(link.personId) });
  }
  if (link.kind === "child-of-family") {
    return t("new.asChild");
  }
  return link.kind === "partner-in-family" ? t("new.asPartner") : "";
};

interface ImmediateSectionsProps {
  personId: string;
  onNewPerson: (link: NewPersonLink) => void;
}

/**
 * Everything that writes at once instead of with Save: dialogs and links.
 * A rule and a line of text set this part off from the staged form above.
 */
const ImmediateSections = ({
  personId,
  onNewPerson,
}: ImmediateSectionsProps) => {
  const { t } = useTranslation("persons");
  return (
    <div className="border-border mt-8 flex flex-col border-t pt-8">
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium">{t("edit.immediate.title")}</p>
        <p className="text-muted-foreground text-xs">
          {t("edit.immediate.hint")}
        </p>
      </div>
      <LinksSection onNewPerson={onNewPerson} personId={personId} />
      <RecordsSection personId={personId} />
      <DangerSection personId={personId} />
    </div>
  );
};

interface EditHeadProps {
  personId: string;
  portraitId: string | null;
}

const EditHead = ({ personId, portraitId }: EditHeadProps) => {
  const labels = useLabels();
  return (
    <div className="flex items-center gap-4 pt-10">
      <PortraitButton personId={personId} portraitId={portraitId} />
      <div className="min-w-0">
        <Morph hero id={personId} kind="person" part="name">
          <p className="font-display w-fit max-w-full truncate text-2xl leading-tight">
            {labels.person(personId)}
          </p>
        </Morph>
        <p className="text-muted-foreground text-xs tabular-nums">
          {labels.lifespan(personId)}
        </p>
      </div>
    </div>
  );
};

interface PersonEditViewProps {
  /** `null` creates a person. */
  personId: string | null;
}

/**
 * The edit mode of a person, as a page of its own. Everything typed here
 * is a draft: Save writes it in one undoable step, Cancel drops it.
 */
export const PersonEditView = ({ personId }: PersonEditViewProps) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const [session, setSession] = useState(() => {
    const initial = personId
      ? draftFromSnapshot(snapshot, personId)
      : emptyDraft();
    return {
      draft: initial,
      initial,
      link: useUi.getState().newPerson ?? NO_LINK,
    };
  });
  const [saving, setSaving] = useState(false);
  // Set once the draft is saved or given up, so the guard lets us leave.
  const leaving = useRef(false);
  const { draft, initial, link } = session;
  const context = useLinkContext(link);

  const rebased = personId ? rebaseDraft(snapshot, personId, draft) : draft;
  if (rebased !== draft) {
    setSession({ ...session, draft: rebased });
  }
  const stored = useMemo(
    () => (personId ? draftFromSnapshot(snapshot, personId) : initial).vitals,
    [snapshot, personId, initial]
  );
  const dirty = personId
    ? planDraft(snapshot, personId, draft).length > 0
    : differsFrom(draft, initial);
  const patch = (changes: Partial<PersonDraft>) => {
    setSession((current) => ({
      ...current,
      draft: { ...current.draft, ...changes },
    }));
  };

  const write = async (): Promise<string | undefined> => {
    setSaving(true);
    const savedId = await run(
      async () =>
        await mutate((tx) => {
          if (personId) {
            applyDraft(tx, snapshot, personId, draft);
            return personId;
          }
          return createFromDraft(tx, snapshot, draft, link);
        }),
      { success: t("common:feedback.saved") }
    );
    setSaving(false);
    return savedId;
  };
  const save = async () => {
    if (saving || !dirty) {
      return;
    }
    const savedId = await write();
    if (!savedId) {
      return;
    }
    closeNewPerson();
    if (personId || link.kind === "none") {
      navigate({ id: savedId, view: "person" }, { force: true, replace: true });
    } else {
      goBack();
    }
  };
  const confirmLeave = async (): Promise<boolean> =>
    leaving.current ||
    !dirty ||
    (await confirm({
      cancelLabel: t("common:actions.cancel"),
      confirmLabel: t("edit.discard.confirm"),
      description: t("edit.discard.description"),
      title: t("edit.discard.title"),
    }));
  const cancel = async () => {
    if (!(await confirmLeave())) {
      return;
    }
    closeNewPerson();
    if (personId) {
      navigate(
        { id: personId, view: "person" },
        { force: true, replace: true }
      );
    } else {
      goBack();
    }
  };
  const addRelative = async (target: NewPersonLink) => {
    const proceed =
      !dirty ||
      (await confirm({
        cancelLabel: t("common:actions.cancel"),
        confirmLabel: t("edit.saveFirst.confirm"),
        description: t("edit.saveFirst.description"),
        title: t("edit.saveFirst.title"),
      }));
    if (proceed && (!dirty || (await write()))) {
      leaving.current = true;
      openNewPerson(target);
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

  const title = personId
    ? t("edit.title", { name: labels.person(personId) })
    : t("edit.newTitle");
  const idle = personId ? t("edit.noChanges") : context || t("edit.newHint");
  const actions: PageAction[] = [
    {
      icon: XIcon,
      id: "cancel",
      label: t("common:actions.cancel"),
      priority: "secondary",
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
    <Page
      actions={<ActionBar actions={actions} label={title} />}
      breadcrumb={<PersonsCrumb />}
      subtitle={dirty ? t("edit.unsaved") : idle}
      title={title}
      variant="flush"
    >
      <div className="tilia-scroll absolute inset-0" data-mode="edit">
        <div className="mx-auto flex max-w-4xl flex-col px-4 pb-16 md:px-8">
          <form
            aria-label={title}
            className="flex flex-col"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
            }}
          >
            {personId ? (
              <EditHead personId={personId} portraitId={draft.portraitId} />
            ) : null}
            {personId || !context ? null : (
              <p className="text-muted-foreground pt-7 text-sm">{context}</p>
            )}
            <div className="flex flex-col">
              <NameSection autoFocus draft={draft} patch={patch} />
              <IdentitySection draft={draft} patch={patch} />
              <VitalsSection draft={draft} patch={patch} stored={stored} />
              <EventsSection draft={draft} patch={patch} personId={personId} />
              <PlacesSection draft={draft} personId={personId} />
              <MediaSection draft={draft} patch={patch} personId={personId} />
              <NotesSection draft={draft} patch={patch} personId={personId} />
              {personId ? (
                <FamilySection
                  draft={draft}
                  patch={patch}
                  personId={personId}
                />
              ) : null}
            </div>
          </form>
          {/* Saved at once and with forms of their own, so outside the draft form. */}
          {personId ? (
            <ImmediateSections
              onNewPerson={(target) => {
                void addRelative(target);
              }}
              personId={personId}
            />
          ) : null}
        </div>
      </div>
    </Page>
  );
};
