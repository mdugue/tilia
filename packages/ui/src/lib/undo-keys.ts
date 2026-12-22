import { toast } from "@ui-sdk/react/toast";

import { i18n } from "../i18n";
import { describeChange } from "../shell/change-labels";
import {
  holdsDraftWork,
  isDrafting,
  stepRecent,
  undo,
  useApp,
} from "../state/app";
import type { Stepped } from "../state/app";
import { isGone } from "../state/history";
import { currentRoute, leaveTo, sectionOf } from "../state/router";
import type { Route } from "../state/router";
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
 * Whether focus is in a dialog. The keys belong to its fields there and
 * never reach what lies under it; the page's shortcuts pause, and this
 * keeps the menu bar from stepping under it as well.
 */
const inDialog = (): boolean =>
  Boolean(document.activeElement?.closest("[role=dialog], [role=alertdialog]"));

/**
 * A mark of the change history as it is now; a button that steps through
 * it acts only while the mark is the same, so it never takes back
 * something other than what its note named.
 */
const historyMark = (): string => {
  const { redoDepth, undoDepth } = useApp.getState();
  return `${holdsDraftWork()}:${undoDepth}:${redoDepth}`;
};

/** False, and says so, when the change history moved on since `mark`. */
const unchangedSince = (mark: string): boolean => {
  if (historyMark() === mark) {
    return true;
  }
  toast(i18n.t("shell:undo.changedSince"), {
    description: i18n.t("shell:undo.older"),
  });
  return false;
};

/** What a stored change was, in the words of the change history. */
const labelOf = (stepped: Stepped): string | undefined => {
  const { designs, snapshot } = useApp.getState();
  if (stepped.kind !== "stored" || !stepped.entry || !snapshot) {
    return undefined;
  }
  return (
    describeChange(
      stepped.entry,
      snapshot,
      (key, values) => i18n.t(key, values ?? {}),
      designs
    ) || undefined
  );
};

/**
 * A step through the change history can take the record away whose page
 * is on screen (the page that added it was saved on the way here): then
 * the app leads to `from`, or to the record's register.
 */
const leaveWhatIsGone = (from?: Route): void => {
  const route = currentRoute();
  const { snapshot } = useApp.getState();
  if (snapshot && isGone(snapshot, route)) {
    leaveTo(from ?? { view: sectionOf(route) }, { force: true });
  }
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
  if (source !== "button" && inDialog()) {
    fieldTook(direction);
    return;
  }
  // On an edit page typing is a step of the draft like any other, so the
  // browser is not asked: its undo is one list for the whole page and
  // would take back typing in another field out of turn. A page nothing
  // was done on has no such steps: there a field (a search) comes first.
  if (source !== "button" && !holdsDraftWork() && fieldTook(direction)) {
    return;
  }
  const stepped = await run(async () => await stepRecent(direction));
  if (stepped === undefined || stepped?.kind === "draft") {
    return;
  }
  if (stepped === null) {
    if (isDrafting()) {
      return;
    }
    const older =
      direction === "undo" && useApp.getState().undoDepth > 0
        ? { description: i18n.t("shell:undo.older") }
        : undefined;
    toast(i18n.t(`shell:${direction}.nothing`), older);
    return;
  }
  leaveWhatIsGone();
  const mark = historyMark();
  toast.success(
    i18n.t(
      direction === "undo" ? "common:feedback.undone" : "changes:toast.redone"
    ),
    {
      action: {
        label: i18n.t(direction === "undo" ? "changes:redo" : "changes:undo"),
        onAction: async () => {
          if (unchangedSince(mark)) {
            await stepWithKeys(OTHER[direction], "button");
          }
        },
      },
      description: labelOf(stepped),
    }
  );
};

/**
 * Says what was just stored in one step, with a button that takes it back
 * as long as nothing else was changed since.
 */
export const announceUndoable = (title: string, description?: string): void => {
  const mark = historyMark();
  toast.success(title, {
    action: {
      label: i18n.t("common:actions.undo"),
      onAction: async () => {
        if (!unchangedSince(mark)) {
          return;
        }
        await run(undo, { success: i18n.t("common:feedback.undone") });
      },
    },
    description,
  });
};

/** Says that a record was deleted, with the way to take it back. */
export const announceDeleted = (description?: string): void => {
  announceUndoable(i18n.t("common:feedback.deleted"), description);
};

/**
 * Says that a page was saved on the way to another place, with a button
 * that takes the step back as long as nothing else was changed since:
 * neither what is stored nor the page that was arrived at. `from` is the
 * page that was saved: where the step added the record that is on screen
 * now, taking it back leads there.
 */
export const announceStored = (name: string | undefined, from: Route): void => {
  const mark = historyMark();
  toast.success(i18n.t("common:feedback.saved"), {
    action: {
      label: i18n.t("common:actions.undo"),
      onAction: async () => {
        // `run` keeps quiet about success while a page is edited; this
        // step was stored, though.
        if (unchangedSince(mark) && (await run(undo))) {
          leaveWhatIsGone(from);
          toast.success(i18n.t("common:feedback.undone"));
        }
      },
    },
    description: name,
  });
};
