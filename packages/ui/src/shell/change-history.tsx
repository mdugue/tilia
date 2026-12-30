import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import type { ChangeEntry } from "@urahn/core";
import { HistoryIcon, Redo2Icon, Undo2Icon } from "lucide-react";
import { useEffect, useState } from "react";

import { IconButton } from "../components/icon-button";
import { useLocale, useTranslation } from "../i18n";
import { KeyTip } from "../keys/key-tip";
import { relativeTime } from "../lib/relative-time";
import { run } from "../lib/run";
import {
  recentHistory,
  redo,
  stepHistory,
  undo,
  useApp,
  useSnapshot,
  useTreeStore,
} from "../state/app";
import { describeChange } from "./change-labels";

interface LoadedHistory {
  entries: ChangeEntry[];
  /** When the list was read; relative times are computed against it. */
  loadedAt: number;
  /** Snapshot revision the list belongs to. */
  revision: number;
}

const EMPTY_HISTORY: LoadedHistory = { entries: [], loadedAt: 0, revision: -1 };

/** The history, reloaded whenever the popover is open and the tree changed. */
const useChangeHistory = (open: boolean): LoadedHistory => {
  const store = useTreeStore();
  const revision = useApp((state) => state.revision);
  const [history, setHistory] = useState(EMPTY_HISTORY);
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!open) {
        return;
      }
      const entries = await recentHistory(store);
      if (!cancelled) {
        setHistory({ entries, loadedAt: Date.now(), revision });
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [open, store, revision]);
  return history;
};

interface RowProps {
  entry: ChangeEntry;
  /** How many steps away from the current state this entry is. */
  steps: number;
  history: LoadedHistory;
}

const ChangeRow = ({ entry, steps, history }: RowProps) => {
  const { t } = useTranslation("changes");
  const locale = useLocale();
  const snapshot = useSnapshot();
  const designs = useApp((state) => state.designs);
  const direction = entry.undone ? "redo" : "undo";
  return (
    <li>
      <button
        className={`hover:bg-muted flex w-full flex-col gap-0.5 rounded-lg px-3 py-2 text-left ${entry.undone ? "text-muted-foreground" : ""}`}
        onClick={() => {
          void run(async () => {
            await stepHistory(direction, steps, history.revision);
          });
        }}
        title={t(entry.undone ? "action.redoTo" : "action.undoTo")}
        type="button"
      >
        <span className={`text-sm ${entry.undone ? "line-through" : ""}`}>
          {describeChange(
            entry,
            snapshot,
            (key, values) => t(key, values ?? {}),
            designs
          )}
        </span>
        <span className="text-muted-foreground text-xs">
          {relativeTime(entry.at, history.loadedAt, locale)}
          {entry.undone ? ` · ${t("undone")}` : ""}
        </span>
      </button>
    </li>
  );
};

const HistoryList = ({ history }: { history: LoadedHistory }) => {
  const { entries } = history;
  const { t } = useTranslation("changes");
  // The list is newest first: undone actions on top, then the current state.
  const undone = entries.filter((entry) => entry.undone);
  const applied = entries.filter((entry) => !entry.undone);
  if (entries.length === 0) {
    return (
      <p className="text-muted-foreground px-3 py-6 text-center text-sm">
        {t("empty")}
      </p>
    );
  }
  return (
    <ol className="urahn-scroll flex max-h-80 flex-col gap-0.5 p-1.5">
      {undone.map((entry, index) => (
        <ChangeRow
          entry={entry}
          history={history}
          key={entry.id}
          steps={undone.length - index}
        />
      ))}
      <li
        aria-hidden="true"
        className="text-accent flex items-center gap-2 px-3 py-1 text-xs font-medium"
      >
        <span className="bg-accent h-px flex-1" />
        {t("now")}
        <span className="bg-accent h-px flex-1" />
      </li>
      {applied.map((entry, index) => (
        <ChangeRow
          entry={entry}
          history={history}
          key={entry.id}
          steps={index + 1}
        />
      ))}
    </ol>
  );
};

/**
 * The change history of the project: what was done, newest first, with
 * undo, redo and "back to here". Opens from the sidebar's footer.
 */
export const ChangeHistory = () => {
  const { t } = useTranslation("changes");
  const [open, setOpen] = useState(false);
  const canUndo = useApp((state) => state.undoDepth > 0);
  const canRedo = useApp((state) => state.redoDepth > 0);
  const history = useChangeHistory(open);
  return (
    <Popover onOpenChange={setOpen} open={open}>
      <KeyTip iconOnly label={t("open")}>
        <PopoverTrigger aria-label={t("open")} data-variant="ghost">
          <HistoryIcon aria-hidden="true" />
        </PopoverTrigger>
      </KeyTip>
      <PopoverContent
        align="start"
        className="flex w-80 flex-col p-0"
        side="top"
        sideOffset={8}
      >
        <div className="border-border flex items-center gap-1 border-b py-2 ps-4 pe-2">
          <PopoverTitle className="font-display flex-1 text-base font-semibold">
            {t("title")}
          </PopoverTitle>
          <IconButton
            command="app.undo"
            label={t("undo")}
            disabled={!canUndo}
            onClick={async () => {
              await run(undo);
            }}
          >
            <Undo2Icon aria-hidden="true" />
          </IconButton>
          <IconButton
            command="app.redo"
            label={t("redo")}
            disabled={!canRedo}
            onClick={async () => {
              await run(redo);
            }}
          >
            <Redo2Icon aria-hidden="true" />
          </IconButton>
        </div>
        <HistoryList history={history} />
      </PopoverContent>
    </Popover>
  );
};
