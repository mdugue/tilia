import { setTaskStatus, TASK_STATUSES } from "@tilia/core";
import type { ResearchTask, TaskPriority, TaskStatus } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ui-sdk/react/menu";
import {
  ChevronsDownIcon,
  ChevronsUpIcon,
  CircleCheckIcon,
  CircleDashedIcon,
  CircleDotIcon,
  CircleSlashIcon,
  Trash2Icon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { useLocale, useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { mutate } from "../../state/app";
import { excerpt } from "../sources/grouping";
import { RecordLink } from "../sources/record-link";

const EXCERPT_LENGTH = 160;

const STATUS_ICON: Record<TaskStatus, LucideIcon> = {
  dismissed: CircleSlashIcon,
  done: CircleCheckIcon,
  in_progress: CircleDotIcon,
  open: CircleDashedIcon,
};

const STATUS_CLASS: Record<TaskStatus, string> = {
  dismissed: "text-muted-foreground",
  done: "text-primary",
  in_progress: "text-info",
  open: "text-foreground",
};

const isStatus = (value: string): value is TaskStatus =>
  TASK_STATUSES.some((status) => status === value);

const changeStatus = async (taskId: string, status: TaskStatus) => {
  await run(async () => {
    await mutate((tx) => {
      setTaskStatus(tx, taskId, status);
    });
  });
};

const StatusMenu = ({ task }: { task: ResearchTask }) => {
  const { t } = useTranslation("tasks");
  const Icon = STATUS_ICON[task.status];
  return (
    <Menu
      onAction={async (value: string) => {
        if (isStatus(value) && value !== task.status) {
          await changeStatus(task.id, value);
        }
      }}
    >
      <MenuTrigger
        aria-label={t("row.status", {
          status: t(`domain:taskStatus.${task.status}`),
        })}
        className="size-11 shrink-0 md:size-8"
        data-variant="ghost"
      >
        <Icon
          aria-hidden="true"
          className={`size-4.5 ${STATUS_CLASS[task.status]}`}
        />
      </MenuTrigger>
      <MenuContent>
        {TASK_STATUSES.map((status) => {
          const ItemIcon = STATUS_ICON[status];
          return (
            <MenuItem key={status} value={status}>
              <ItemIcon aria-hidden="true" className={STATUS_CLASS[status]} />
              {t(`domain:taskStatus.${status}`)}
            </MenuItem>
          );
        })}
      </MenuContent>
    </Menu>
  );
};

const PRIORITY_MARK: Record<
  TaskPriority,
  { icon: LucideIcon; className: string } | null
> = {
  high: { className: "text-destructive", icon: ChevronsUpIcon },
  low: { className: "text-muted-foreground", icon: ChevronsDownIcon },
  normal: null,
};

const PriorityMark = ({ priority }: { priority: TaskPriority }) => {
  const { t } = useTranslation("tasks");
  const mark = PRIORITY_MARK[priority];
  const label = t("row.priority", {
    priority: t(`domain:taskPriority.${priority}`),
  });
  if (!mark) {
    return <span className="sr-only">{label}</span>;
  }
  const Icon = mark.icon;
  return (
    <span className={`shrink-0 ${mark.className}`} title={label}>
      <Icon aria-hidden="true" className="size-4" />
      <span className="sr-only">{label}</span>
    </span>
  );
};

interface TaskRowProps {
  task: ResearchTask;
  onEdit: (task: ResearchTask) => void;
  onDelete: (task: ResearchTask) => void;
}

/** One research task: status menu, priority, text, attached record, date. */
export const TaskRow = ({ task, onEdit, onDelete }: TaskRowProps) => {
  const { t } = useTranslation("tasks");
  const locale = useLocale();
  const closed = task.status === "done" || task.status === "dismissed";
  const preview = excerpt(task.description, EXCERPT_LENGTH);
  const updated = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
  }).format(task.updatedAt);
  return (
    <div className="border-border flex h-full items-center gap-1 border-b ps-2 pe-2 md:gap-2 md:ps-4 md:pe-3">
      <StatusMenu task={task} />
      <PriorityMark priority={task.priority} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <button
          className="hover:bg-muted -mx-1.5 flex min-w-0 flex-col rounded-md px-1.5 py-0.5 text-start"
          onClick={() => {
            onEdit(task);
          }}
          type="button"
        >
          <span
            className={`w-full truncate font-medium ${closed ? "text-muted-foreground line-through" : ""}`}
          >
            {task.title}
          </span>
          {preview ? (
            <span className="text-muted-foreground w-full truncate text-xs">
              {preview}
            </span>
          ) : null}
        </button>
        <span className="flex min-w-0 items-center gap-3">
          {task.targetKind && task.targetId ? (
            <RecordLink target={{ id: task.targetId, kind: task.targetKind }} />
          ) : null}
          <span className="text-muted-foreground shrink-0 text-xs tabular-nums md:hidden">
            {updated}
          </span>
        </span>
      </div>
      <span
        className="text-muted-foreground hidden shrink-0 text-xs tabular-nums md:inline"
        title={t("row.updated")}
      >
        {updated}
      </span>
      <Button
        aria-label={t("row.delete", { title: task.title })}
        className="shrink-0"
        data-variant="ghost"
        onClick={() => {
          onDelete(task);
        }}
      >
        <Trash2Icon aria-hidden="true" />
      </Button>
    </div>
  );
};
