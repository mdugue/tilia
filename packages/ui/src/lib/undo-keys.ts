import { toast } from "@ui-sdk/react/toast";

import { i18n } from "../i18n";
import { describeChange } from "../shell/change-labels";
import { stepRecent, undo, useApp } from "../state/app";
import type { Stepped } from "../state/app";
import { delay } from "./delay";
import { run } from "./run";

type Direction = "undo" | "redo";

const OTHER: Record<Direction, Direction> = { redo: "undo", undo: "redo" };

/** Where a step was asked for. */
type Source = "keys" | "menu" | "button";

/**
 * In the desktop app the menu bar and the page may both hear the same
 * keys: closer than this, a call from the one after a call from the other
 * is the same press.
 */
const ONE_PRESS_MS = 120;
let lastPress = { at: 0, source: "button" as Source };

/** The text of the field that has focus; `null` when no text field has it. */
const focusedText = (): string | null => {
  const field = document.activeElement;
  if (
    field instanceof HTMLTextAreaElement ||
    // Text inputs only: a checkbox or a button has no selection.
    (field instanceof HTMLInputElement && field.selectionStart !== null)
  ) {
    return field.value;
  }
  if (field instanceof HTMLElement && field.isContentEditable) {
    return field.textContent;
  }
  return null;
};

/**
 * Undoes or redoes typing in the text field that has focus, as the system
 * does. False when no text field has focus or it has nothing left to undo
 * or redo: then the keys go on to the page, as in a native app, so focus
 * left in a field does not hide the steps before.
 */
const fieldTook = (direction: Direction): boolean => {
  const before = focusedText();
  if (before === null) {
    return false;
  }
  // The only way to drive a field's own undo; no replacement exists.
  // oxlint-disable-next-line typescript/no-deprecated -- see above
  document.execCommand(direction);
  return focusedText() !== before;
};

/**
 * The text field of an edit page that has focus. Its typing is already
 * part of the draft's steps, step for step in the order it happened, so
 * the keys go there and not to the browser: the browser's own undo is
 * one list for the whole page and would take back typing in another
 * field out of turn. A field in a dialog keeps the browser's undo.
 */
const draftField = (): HTMLElement | null => {
  const field = document.activeElement;
  if (
    !useApp.getState().draft ||
    focusedText() === null ||
    !(field instanceof HTMLElement) ||
    field.closest("[role=dialog], [role=alertdialog]")
  ) {
    return null;
  }
  return field;
};

/**
 * Lets the field hand over what it keeps to itself (a date still being
 * typed), so that becomes the newest step, and gives focus back after.
 */
const settleThen = async <Result>(
  field: HTMLElement,
  work: () => Promise<Result>
): Promise<Result> => {
  field.blur();
  await delay(0);
  try {
    return await work();
  } finally {
    if (field.isConnected) {
      field.focus({ preventScroll: true });
    }
  }
};

/** What a stored change was, in the words of the change history. */
const labelOf = (stepped: Stepped): string | undefined => {
  const { snapshot } = useApp.getState();
  if (stepped.kind !== "stored" || !stepped.entry || !snapshot) {
    return undefined;
  }
  return (
    describeChange(stepped.entry, snapshot, (key, values) =>
      i18n.t(key, values ?? {})
    ) || undefined
  );
};

/**
 * Cmd/Ctrl+Z and Shift+Cmd/Ctrl+Z, from the keys, the menu bar or the
 * palette. On an edit page they step through the draft, typing included,
 * which the page shows by itself. Elsewhere a text field undoes its typing
 * first, and the keys go on to stored changes once it has none left: a
 * note says which change they took back or brought back, with a button
 * for the other way, or, when they may not go further back, where older
 * changes are.
 */
export const stepWithKeys = async (
  direction: Direction,
  source: Source
): Promise<void> => {
  const now = Date.now();
  const echo =
    source !== "button" &&
    lastPress.source !== "button" &&
    lastPress.source !== source &&
    now - lastPress.at < ONE_PRESS_MS;
  lastPress = { at: now, source };
  if (echo) {
    return;
  }
  const field = source === "button" ? null : draftField();
  if (!field && source !== "button" && fieldTook(direction)) {
    return;
  }
  const step = async () => await run(async () => await stepRecent(direction));
  const stepped = field ? await settleThen(field, step) : await step();
  if (stepped === undefined || stepped?.kind === "draft") {
    return;
  }
  if (stepped === null) {
    if (useApp.getState().draft) {
      return;
    }
    const older =
      direction === "undo" && useApp.getState().undoDepth > 0
        ? { description: i18n.t("shell:undo.older") }
        : undefined;
    toast(i18n.t(`shell:${direction}.nothing`), older);
    return;
  }
  toast.success(
    i18n.t(
      direction === "undo" ? "common:feedback.undone" : "changes:toast.redone"
    ),
    {
      action: {
        label: i18n.t(direction === "undo" ? "changes:redo" : "changes:undo"),
        onAction: async () => {
          await stepWithKeys(OTHER[direction], "button");
        },
      },
      description: labelOf(stepped),
    }
  );
};

/**
 * Says that a record was deleted, with a button that takes it back as long
 * as nothing else was changed since.
 */
export const announceDeleted = (description?: string): void => {
  const { revision } = useApp.getState();
  toast.success(i18n.t("common:feedback.deleted"), {
    action: {
      label: i18n.t("common:actions.undo"),
      onAction: async () => {
        if (useApp.getState().revision !== revision) {
          toast(i18n.t("shell:undo.changedSince"), {
            description: i18n.t("shell:undo.older"),
          });
          return;
        }
        await run(undo, { success: i18n.t("common:feedback.undone") });
      },
    },
    description,
  });
};
