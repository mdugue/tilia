import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { shortcuts, useShortcut } from "@ui-sdk/react/shortcuts";
import { create } from "zustand";

import { useTranslation } from "../i18n";

interface ShortcutRow {
  hint: string;
  description: string;
}

/** `null` while closed; the rows are read once, when the overview opens. */
const useShortcutHelp = create<{ rows: ShortcutRow[] | null }>(() => ({
  rows: null,
}));

/**
 * What can be pressed right now. Read before the dialog opens: under a
 * modal, ui-sdk lists only the shortcuts of that modal.
 */
const availableShortcuts = (): ShortcutRow[] => {
  const rows = new Map<string, ShortcutRow>();
  for (const { hint, description } of shortcuts.list()) {
    if (description) {
      rows.set(description, { description, hint });
    }
  }
  return [...rows.values()];
};

/** Opens the overview of the shortcuts the current page offers. */
export const openShortcutHelp = (): void => {
  useShortcutHelp.setState({ rows: availableShortcuts() });
};

/** The shortcut overview (`?`): every shortcut of the page it opened on. */
export const ShortcutHelp = () => {
  const { t } = useTranslation("shell");
  const rows = useShortcutHelp((state) => state.rows);
  useShortcut("?", openShortcutHelp, { description: t("shortcuts.title") });
  return (
    <Dialog
      onOpenChange={(open: boolean) => {
        if (!open) {
          useShortcutHelp.setState({ rows: null });
        }
      }}
      open={rows !== null}
    >
      <DialogBackdrop />
      <DialogContent>
        <DialogTitle>{t("shortcuts.title")}</DialogTitle>
        <dl className="m-0 flex flex-col gap-2 text-sm">
          {(rows ?? []).map((row) => (
            <div
              className="flex items-center justify-between gap-6"
              key={row.description}
            >
              <dt>{row.description}</dt>
              <dd className="m-0">
                <kbd className="text-xs">{row.hint}</kbd>
              </dd>
            </div>
          ))}
        </dl>
        <div className="flex justify-end">
          <DialogClose>{t("common:actions.close")}</DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
};
