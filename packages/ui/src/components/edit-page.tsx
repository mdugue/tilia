import type { Tx } from "@tilia/core";
import { useShortcut } from "@ui-sdk/react/shortcuts";
import { CheckIcon, XIcon } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { i18n, useTranslation } from "../i18n";
import { confirm } from "../lib/confirm";
import { run } from "../lib/run";
import { mutate } from "../state/app";
import { leaveTo } from "../state/router";
import type { Route } from "../state/router";
import { ActionBar } from "./action-bar";
import type { PageAction } from "./action-bar";
import { useEditGuards } from "./edit-guards";
import { Page } from "./page";

export interface DraftState<Draft> {
  draft: Draft;
  patch: (changes: Partial<Draft>) => void;
  dirty: boolean;
  /** Stores the draft; resolves to true once it is written. */
  save: () => Promise<boolean>;
}

interface DraftOptions<Record, Draft> {
  draftOf: (record: Record) => Draft;
  isSame: (a: Draft, b: Draft) => boolean;
  write: (tx: Tx, record: Record, draft: Draft) => void;
}

/**
 * The draft behind an edit page: a copy of the record's fields that is
 * only written, as one undoable change, when the page saves.
 */
export const useDraft = <Record, Draft>(
  record: Record,
  { draftOf, isSame, write }: DraftOptions<Record, Draft>
): DraftState<Draft> => {
  const { t } = useTranslation();
  const saved = useMemo(() => draftOf(record), [draftOf, record]);
  const [session, setSession] = useState({ base: saved, draft: saved });
  if (session.base !== saved) {
    // The record changed underneath (undo, redo): a draft without changes
    // follows it, so the page does not offer to save what was just undone.
    setSession({
      base: saved,
      draft: isSame(session.draft, session.base) ? saved : session.draft,
    });
  }
  const { draft } = session;
  const save = async (): Promise<boolean> =>
    (await run(
      async () => {
        await mutate((tx) => {
          write(tx, record, draft);
        });
        return true;
      },
      { success: t("common:feedback.saved") }
    )) === true;
  return {
    dirty: !isSame(draft, saved),
    draft,
    patch: (changes) => {
      setSession((current) => ({
        ...current,
        draft: { ...current.draft, ...changes },
      }));
    },
    save,
  };
};

interface EditFrameProps {
  title: string;
  crumb: ReactNode;
  subtitle: string;
  actions: readonly PageAction[];
  /** The draft form: nothing in it is stored before Save. */
  children?: ReactNode;
  /** Parts with dialogs and links of their own, which store at once. */
  immediate?: ReactNode;
}

/**
 * The frame of every edit page: the header with its actions, the draft
 * form in a reading column and, below a rule that says so, the parts that
 * store at once. Without a draft only those parts are shown.
 */
export const EditFrame = ({
  title,
  crumb,
  subtitle,
  actions,
  children,
  immediate,
}: EditFrameProps) => {
  const { t } = useTranslation("registers");
  let below: ReactNode = null;
  if (immediate && children) {
    below = (
      <div className="border-border mt-8 flex flex-col border-t pt-8">
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">{t("record.immediate.title")}</p>
          <p className="text-muted-foreground text-xs">
            {t("record.immediate.hint")}
          </p>
        </div>
        {immediate}
      </div>
    );
  } else if (immediate) {
    below = immediate;
  }
  return (
    <Page
      actions={<ActionBar actions={actions} label={title} />}
      breadcrumb={crumb}
      subtitle={subtitle}
      title={title}
      variant="flush"
    >
      <div className="tilia-scroll absolute inset-0" data-mode="edit">
        <div className="mx-auto flex max-w-4xl flex-col px-4 pb-16 md:px-8">
          {children ? (
            <form
              aria-label={title}
              className="flex flex-col"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
              }}
            >
              {children}
            </form>
          ) : null}
          {below}
        </div>
      </div>
    </Page>
  );
};

/** Asks before a draft with changes is dropped. */
export const confirmDiscard = async (): Promise<boolean> =>
  await confirm({
    cancelLabel: i18n.t("common:actions.cancel"),
    confirmLabel: i18n.t("registers:record.discard.confirm"),
    description: i18n.t("registers:record.discard.description"),
    destructive: true,
    title: i18n.t("registers:record.discard.title"),
  });

interface EditPageProps {
  title: string;
  crumb: ReactNode;
  /** The record's page: where Save, Cancel and Done lead. */
  back: Route;
  dirty: boolean;
  valid: boolean;
  /** Writes the draft; resolves to true once it is stored. */
  store: () => Promise<boolean>;
  /** The draft form: nothing in it is stored before Save. */
  children: ReactNode;
  /** Parts with dialogs and links of their own, which store at once. */
  immediate?: ReactNode;
}

/**
 * The edit page of a place, source or media item, built like the person's:
 * what is typed is a draft, Save (Cmd/Ctrl+S) stores it in one undoable
 * step, Cancel (Escape) drops it, and leaving with changes asks first.
 */
export const EditPage = ({
  title,
  crumb,
  back,
  dirty,
  valid,
  store,
  children,
  immediate,
}: EditPageProps) => {
  const { t } = useTranslation("registers");
  const [saving, setSaving] = useState(false);
  // Set once the draft is stored, so the guard lets the page go.
  const leaving = useRef(false);
  const leave = () => {
    leaving.current = true;
    leaveTo(back, { force: true });
  };
  const save = async () => {
    if (saving || !(dirty && valid)) {
      return;
    }
    setSaving(true);
    const stored = await store();
    setSaving(false);
    if (stored) {
      leave();
    }
  };
  const confirmLeave = async (): Promise<boolean> =>
    leaving.current || !dirty || (await confirmDiscard());
  const cancel = async () => {
    if (await confirmLeave()) {
      leave();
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
      priority: "secondary",
      run: () => {
        void cancel();
      },
    },
    {
      disabled: saving || !(dirty && valid),
      icon: CheckIcon,
      id: "save",
      label: t("common:actions.save"),
      priority: "primary",
      run: () => {
        void save();
      },
    },
  ];
  return (
    <EditFrame
      actions={actions}
      crumb={crumb}
      immediate={immediate}
      subtitle={dirty ? t("record.unsaved") : t("record.noChanges")}
      title={title}
    >
      {children}
    </EditFrame>
  );
};

interface DonePageProps {
  title: string;
  crumb: ReactNode;
  back: Route;
  children: ReactNode;
}

/**
 * An edit page whose every part stores at once (a family: links between
 * persons, events with their own dialog). There is nothing to save or
 * drop, so the one button says Done; Escape leads back as well.
 */
export const DonePage = ({ title, crumb, back, children }: DonePageProps) => {
  const { t } = useTranslation("registers");
  const done = () => {
    leaveTo(back);
  };
  useShortcut("escape", done, { description: t("record.done") });
  const actions: PageAction[] = [
    {
      icon: CheckIcon,
      id: "done",
      label: t("record.done"),
      priority: "primary",
      run: done,
    },
  ];
  return (
    <EditFrame
      actions={actions}
      crumb={crumb}
      immediate={children}
      subtitle={t("record.immediate.title")}
      title={title}
    />
  );
};
