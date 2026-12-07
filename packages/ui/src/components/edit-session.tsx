import { toast } from "@ui-sdk/react/toast";
import type { Tx } from "@urahn/core";
import { CheckIcon, XIcon } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";

import { useTranslation } from "../i18n";
import { announceSaved } from "../lib/backup-action";
import { delay } from "../lib/delay";
import { run } from "../lib/run";
import {
  beginDraft,
  draftSession,
  endDraft,
  filesArrived,
  saveDraft,
} from "../state/app";
import { leaveTo } from "../state/router";
import type { Route } from "../state/router";
import type { PageAction } from "./action-bar";
import { useEditGuards } from "./edit-guards";
import { confirmLeaving } from "./edit-page";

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
 * Lets a field that stores when it is left (a note) hand over what is
 * still in it, before the page counts its changes or saves them.
 */
export const settleFields = async (): Promise<void> => {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
  await delay(0);
};

/**
 * What Save waits for before it reads the page: a file that is still
 * being read in belongs to what is saved, and so does the text of the
 * field the user is in.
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
  /** Where Save and Cancel lead: the same place, read. */
  back: () => Route;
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
 * What "Edit" means everywhere (D-52): from here on everything that is
 * written is a draft (`beginDraft`). Save (Cmd/Ctrl+S) stores it in one
 * undoable step, Cancel (Escape) drops it, and leaving with changes asks
 * first. Save is never disabled: without changes it just leads back.
 *
 * Every address that ends in `/edit` runs this and puts the two actions it
 * returns in its header; no page keeps a draft or a save button of its own.
 */
export const useEditSession = ({
  active,
  back,
  changes,
  fields,
  stays,
}: EditSession): PageAction[] => {
  const { t } = useTranslation("registers");
  const [saving, setSaving] = useState(false);
  // Set once the draft is stored or dropped, so the guard lets the page go.
  const leaving = useRef(false);
  useOpenDraft(active);
  useLayoutEffect(() => {
    if (active) {
      leaving.current = false;
    }
  }, [active]);
  const latest = useRef({ back, changes, fields, stays });
  useLayoutEffect(() => {
    latest.current = { back, changes, fields, stays };
  });
  const leave = (to?: Route) => {
    leaving.current = true;
    leaveTo(to ?? latest.current.back(), { force: true });
  };
  /** Stores the page and leads back, or on to `then`. */
  const save = async (then?: Route) => {
    if (saving) {
      return;
    }
    setSaving(true);
    const session = draftSession();
    await settlePage();
    if (draftSession() !== session) {
      // The page was left while Save waited for a file: nothing to store.
      return;
    }
    const now = latest.current;
    if (now.fields?.problem) {
      toast.error(now.fields.problem);
      setSaving(false);
      return;
    }
    if (now.changes === 0) {
      setSaving(false);
      leave(then);
      return;
    }
    const stored = await run(async () => {
      await saveDraft(now.fields?.write);
      return true;
    });
    setSaving(false);
    if (stored) {
      void announceSaved();
      leave(then);
    }
  };
  const confirmLeave = async (to: Route | null): Promise<boolean> => {
    if (leaving.current || (to && latest.current.stays?.(to))) {
      return true;
    }
    await settleFields();
    return latest.current.changes === 0 || (await confirmLeaving(to, save));
  };
  const cancel = async () => {
    if (await confirmLeave(null)) {
      leave();
    }
  };
  useEditGuards({
    active,
    confirmLeave,
    dirty: changes > 0,
    onCancel: () => {
      void cancel();
    },
    onSave: () => {
      void save();
    },
    stays,
  });
  return [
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
      disabled: saving,
      icon: CheckIcon,
      id: "save",
      label: t("common:actions.save"),
      priority: "primary",
      run: () => {
        void save();
      },
    },
  ];
};
