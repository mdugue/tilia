import type { ChangeEntry } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import { HistoryIcon, Redo2Icon, Undo2Icon } from "lucide-react";
import { useEffect, useState } from "react";

import { useLocale, useTranslation } from "../i18n";
import { run } from "../lib/run";
import {
  redo,
  stepHistory,
  undo,
  useApp,
  useSnapshot,
  useTreeStore,
} from "../state/app";
import { describeChange } from "./change-labels";

const HISTORY_LENGTH = 40;
const MINUTE_MS = 60_000;
const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

/** "vor 5 Minuten", "gestern" — good enough for a list of recent edits. */
const relativeTime = (at: number, now: number, locale: string): string => {
  const format = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const elapsed = at - now;
  if (Math.abs(elapsed) < HOUR_MS) {
    return format.format(Math.round(elapsed / MINUTE_MS), "minute");
  }
  if (Math.abs(elapsed) < DAY_MS) {
    return format.format(Math.round(elapsed / HOUR_MS), "hour");
  }
  return format.format(Math.round(elapsed / DAY_MS), "day");
};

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
      const entries = await store.history(HISTORY_LENGTH);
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
  now: number;
}

const ChangeRow = ({ entry, steps, now }: RowProps) => {
  const { t } = useTranslation("changes");
  const locale = useLocale();
  const snapshot = useSnapshot();
  const direction = entry.undone ? "redo" : "undo";
  return (
    <li>
      <button
        className={`hover:bg-muted flex w-full flex-col gap-0.5 rounded-lg px-3 py-2 text-left ${entry.undone ? "text-muted-foreground" : ""}`}
        onClick={() => {
          void run(async () => {
            await stepHistory(direction, steps);
          });
        }}
        title={t(entry.undone ? "action.redoTo" : "action.undoTo")}
        type="button"
      >
        <span className={`text-sm ${entry.undone ? "line-through" : ""}`}>
          {describeChange(entry, snapshot, (key) => t(key))}
        </span>
        <span className="text-muted-foreground text-xs">
          {relativeTime(entry.at, now, locale)}
          {entry.undone ? ` · ${t("undone")}` : ""}
        </span>
      </button>
    </li>
  );
};

const HistoryList = ({ history }: { history: LoadedHistory }) => {
  const { entries, loadedAt: now } = history;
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
    <ol className="tilia-scroll flex max-h-80 flex-col gap-0.5 p-1.5">
      {undone.map((entry, index) => (
        <ChangeRow
          entry={entry}
          key={entry.id}
          now={now}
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
        <ChangeRow entry={entry} key={entry.id} now={now} steps={index + 1} />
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
      <PopoverTrigger aria-label={t("open")} data-variant="ghost">
        <HistoryIcon aria-hidden="true" />
      </PopoverTrigger>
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
          <Button
            aria-label={t("undo")}
            data-variant="ghost"
            disabled={!canUndo}
            onClick={async () => {
              await run(undo);
            }}
          >
            <Undo2Icon aria-hidden="true" />
          </Button>
          <Button
            aria-label={t("redo")}
            data-variant="ghost"
            disabled={!canRedo}
            onClick={async () => {
              await run(redo);
            }}
          >
            <Redo2Icon aria-hidden="true" />
          </Button>
        </div>
        <HistoryList history={history} />
      </PopoverContent>
    </Popover>
  );
};
