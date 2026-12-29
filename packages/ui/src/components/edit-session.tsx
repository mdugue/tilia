import { toast } from "@ui-sdk/react/toast";
import type { Tx } from "@urahn/core";
import { CheckIcon, Undo2Icon } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";

import { useTranslation } from "../i18n";
import { announceSaved } from "../lib/backup-action";
import { delay } from "../lib/delay";
import { run } from "../lib/run";
import { announceStored } from "../lib/undo-keys";
import {
  beginDraft,
  draftSession,
  endDraft,
  filesArrived,
  saveDraft,
} from "../state/app";
import {
  currentRoute,
  editStateOf,
  formatRoute,
  leaveTo,
} from "../state/router";
import type { Leaving, Route } from "../state/router";
import type { PageAction } from "./action-bar";
import { useEditGuards } from "./edit-guards";
import { confirmDiscard } from "./edit-page";
import { askForText } from "./hand-over";

/**
 * The part of an edit page that lives in fields: typed text, choices. It
 * is written together with the page's draft (`mutate` on an edit page).
 */
export interface FieldDraft {
  /** How many fields differ from what is stored. */
  changes: number;
  /** Why the page cannot be saved as it is, in the user's words. */
  problem?: string | null;
  write: (tx: Tx) => void;
}

/** Several parts of a page's fields as one, e.g. its form and its rows. */
export const mergeFields = (
  ...parts: readonly Omit<FieldDraft, "problem">[]
): Omit<FieldDraft, "problem"> => ({
  changes: parts.reduce((sum, part) => sum + part.changes, 0),
  write: (tx) => {
    for (const part of parts) {
      part.write(tx);
    }
  },
});

/**
 * Lets the fields that store when they are left (notes) hand over what is
 * still in them, before the page counts its changes or saves them.
 */
const settleFields = async (): Promise<void> => {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
  await askForText();
  await delay(0);
};

/**
 * What storing waits for before it reads the page: a file that is still
 * being read in belongs to what is saved, and so does the text that still
 * stands in a field.
 */
export const settlePage = async (): Promise<void> => {
  await filesArrived();
  await settleFields();
};

/**
 * From the first paint on, and before any child can write, what is written
 * is a draft (`beginDraft`); it is dropped when the page goes or stops
 * being edited. The stored tree is untouched until `saveDraft`.
 */
export const useOpenDraft = (active: boolean): void => {
  useLayoutEffect(() => {
    if (active) {
      beginDraft();
    }
    return () => {
      if (active) {
        endDraft();
      }
    };
  }, [active]);
};

/** The line under the title of a page that is edited: how much waits. */
export const useChangesLine = (changes: number): string => {
  const { t } = useTranslation("registers");
  return changes === 0
    ? t("record.noChanges")
    : t("record.changes", { count: changes });
};

interface EditSession {
  /** Whether the page is being edited; nothing happens while it is not. */
  active: boolean;
  /** Where "Fertig" and "Verwerfen" lead: the same place, read. */
  back: () => Route;
  /** What is edited, for the note that says it was saved on the way on. */
  name?: string;
  /** Rows the draft adds, changes or removes, plus changed fields. */
  changes: number;
  fields?: FieldDraft;
  /**
   * A place that still belongs to what is being edited (another person in
   * the tree's edit mode): going there takes the draft along and asks
   * nothing.
   */
  stays?: (to: Route) => boolean;
}

/**
 * Where a way on from an edited page leads instead of `to`: editing goes
 * along to another record or to the tree (`editStateOf`). `null` where the
 * place has nothing to edit, and for the page's own read state: a link
 * there ends editing.
 */
const onwardFrom = (to: Route): Route | null => {
  const edited = editStateOf(to);
  const here = formatRoute(currentRoute());
  return edited && formatRoute(edited) !== here ? edited : null;
};

/**
 * What "Edit" means everywhere (D-52, D-130): from here on everything that
 * is written is a draft (`beginDraft`). Only "Verwerfen" (Escape) drops
 * it, after a question. Every other way out stores it in one undoable
 * step and asks nothing: "Fertig" (Cmd/Ctrl+S, never disabled) leads back
 * to reading; a link or command leads on and arrives in the edit state
 * where the place has one; Back leads back; another project or a closing
 * window of the desktop app goes its way.
 *
 * Every address that ends in `/edit` runs this and puts the two actions it
 * returns in its header; no page keeps a draft or a save button of its own.
 */
export const useEditSession = ({
  active,
  back,
  changes,
  fields,
  name,
  stays,
}: EditSession): PageAction[] => {
  const { t } = useTranslation("registers");
  const [saving, setSaving] = useState(false);
  // Two ways out taken close together must not store the page twice.
  const storing = useRef(false);
  useOpenDraft(active);
  const latest = useRef({ back, changes, fields, name, stays });
  useLayoutEffect(() => {
    latest.current = { back, changes, fields, name, stays };
  });
  const leave = () => {
    leaveTo(latest.current.back(), { force: true });
  };
  /**
   * Stores what the page holds and says so: with the way to take it back
   * where the page is left for another one (`undoable`), since nobody
   * pressed a button for it. Resolves to whether the page may be left;
   * a page that cannot be saved as it is says why and stays.
   */
  const storeOnce = async (undoable: boolean): Promise<boolean> => {
    const session = draftSession();
    await settlePage();
    if (draftSession() !== session) {
      // The page was left while it waited for a file: nothing to store.
      return false;
    }
    const now = latest.current;
    if (now.fields?.problem) {
      toast.error(now.fields.problem);
      return false;
    }
    if (now.changes === 0) {
      return true;
    }
    setSaving(true);
    const stored = await run(async () => {
      await saveDraft(now.fields?.write);
      return true;
    });
    setSaving(false);
    if (!stored) {
      return false;
    }
    if (undoable) {
      announceStored(now.name, now.back());
    } else {
      void announceSaved();
    }
    return true;
  };
  const store = async (undoable: boolean): Promise<boolean> => {
    if (storing.current) {
      return false;
    }
    storing.current = true;
    const stored = await storeOnce(undoable);
    storing.current = false;
    return stored;
  };
  const done = async () => {
    if (await store(false)) {
      leave();
    }
  };
  const confirmLeave = async (
    to: Route | null,
    how: Leaving
  ): Promise<boolean | Route> => {
    if (to && latest.current.stays?.(to)) {
      return true;
    }
    // Away means another project or a closing window: no page follows on
    // which the step could be taken back.
    if (!(await store(how !== "away"))) {
      return false;
    }
    // Editing goes along where somebody goes on, not back in the history.
    return (to && how === "onward" ? onwardFrom(to) : null) ?? true;
  };
  const discard = async () => {
    await settleFields();
    if (latest.current.changes === 0 || (await confirmDiscard())) {
      leave();
    }
  };
  useEditGuards({
    active,
    confirmLeave,
    dirty: changes > 0,
    stays,
  });
  return [
    {
      command: "edit.cancel",
      // Without changes there is nothing to drop; Escape still ends editing.
      hidden: changes === 0,
      icon: Undo2Icon,
      id: "cancel",
      label: t("record.discard.confirm"),
      priority: "plain",
      run: () => {
        void discard();
      },
    },
    {
      command: "edit.save",
      disabled: saving,
      icon: CheckIcon,
      id: "save",
      label: t("record.done"),
      priority: "primary",
      run: () => {
        void done();
      },
    },
  ];
};
