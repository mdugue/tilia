import {
  addTask,
  researchTasks,
  setTaskStatus,
  targetKey,
  TASK_PRIORITIES,
} from "@tilia/core";
import type { ResearchTask, TaskPriority, TaskStatus } from "@tilia/core";
import { confirm } from "@ui-sdk/react/alert-dialog";
import { Button } from "@ui-sdk/react/button";
import { Input } from "@ui-sdk/react/input";
import {
  CircleCheckIcon,
  CircleDotIcon,
  CircleIcon,
  CircleSlashIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import { useMemo, useState } from "react";

import { useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";
import { OptionSelect } from "../editors/form-parts";
import type { Option } from "../editors/form-parts";
import type { Target } from "./target-label";

/** open → in progress → done → open; a dismissed task is reopened. */
export const NEXT_TASK_STATUS: Record<TaskStatus, TaskStatus> = {
  dismissed: "open",
  done: "open",
  in_progress: "done",
  open: "in_progress",
};

const STATUS_ICON = {
  dismissed: CircleSlashIcon,
  done: CircleCheckIcon,
  in_progress: CircleDotIcon,
  open: CircleIcon,
} as const;

const STATUS_TONE: Record<TaskStatus, string> = {
  dismissed: "text-muted-foreground",
  done: "text-primary",
  in_progress: "text-info",
  open: "text-muted-foreground",
};

const usePriorityOptions = (): Option<TaskPriority>[] => {
  const { t } = useTranslation("domain");
  return useMemo(
    () =>
      TASK_PRIORITIES.map((priority) => ({
        label: t(`taskPriority.${priority}`),
        value: priority,
      })),
    [t]
  );
};

interface TaskTitleProps {
  task: ResearchTask;
}

const TaskTitle = ({ task }: TaskTitleProps) => {
  const { t } = useTranslation("persons");
  const [draft, setDraft] = useState<string | null>(null);
  const closed = task.status === "done" || task.status === "dismissed";

  const commit = async () => {
    const title = draft?.trim();
    setDraft(null);
    if (title && title !== task.title) {
      await run(async () => {
        await mutate((tx) => {
          tx.update(researchTasks, task.id, { title });
        });
      });
    }
  };

  if (draft === null) {
    return (
      <button
        aria-label={t("panels.tasks.rename", { title: task.title })}
        className={`hover:bg-muted min-w-0 flex-1 truncate rounded-md px-1.5 py-1 text-start ${closed ? "text-muted-foreground line-through" : ""}`}
        onClick={() => {
          setDraft(task.title);
        }}
        type="button"
      >
        {task.title}
      </button>
    );
  }
  return (
    <Input
      aria-label={t("panels.tasks.title")}
      autoFocus
      className="min-w-0 flex-1"
      onBlur={() => {
        void commit();
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          void commit();
        }
        if (event.key === "Escape") {
          event.stopPropagation();
          setDraft(null);
        }
      }}
      onValueChange={(next: string) => {
        setDraft(next);
      }}
      value={draft}
    />
  );
};

interface StatusButtonProps {
  task: ResearchTask;
}

/** Steps a task to its next status; working a to-do list is not editing. */
const StatusButton = ({ task }: StatusButtonProps) => {
  const { t } = useTranslation("persons");
  const Icon = STATUS_ICON[task.status];
  const status = t(`domain:taskStatus.${task.status}`);
  return (
    <Button
      aria-label={t("panels.tasks.advance", { status })}
      data-variant="ghost"
      onClick={async () => {
        await run(async () => {
          await mutate((tx) => {
            setTaskStatus(tx, task.id, NEXT_TASK_STATUS[task.status]);
          });
        });
      }}
      title={status}
    >
      <Icon aria-hidden="true" className={STATUS_TONE[task.status]} />
    </Button>
  );
};

/** A task for reading: only its status can be ticked off. */
const TaskLine = ({ task }: StatusButtonProps) => {
  const { t } = useTranslation("domain");
  const closed = task.status === "done" || task.status === "dismissed";
  return (
    <li className="-ms-2 flex items-center gap-1">
      <StatusButton task={task} />
      <span
        className={`min-w-0 flex-1 ${closed ? "text-muted-foreground line-through" : ""}`}
      >
        {task.title}
      </span>
      <span className="text-muted-foreground shrink-0 text-xs">
        {t(`taskPriority.${task.priority}`)}
      </span>
    </li>
  );
};

interface TaskItemProps {
  task: ResearchTask;
  priorities: readonly Option<TaskPriority>[];
}

const TaskItem = ({ task, priorities }: TaskItemProps) => {
  const { t } = useTranslation("persons");
  const remove = async () => {
    const agreed = await confirm({
      confirmLabel: t("common:actions.delete"),
      description: t("panels.tasks.deleteDescription"),
      title: t("panels.tasks.deleteTitle", { title: task.title }),
    });
    if (agreed) {
      await run(async () => {
        await mutate((tx) => {
          tx.remove(researchTasks, task.id);
        });
      });
    }
  };

  return (
    <li className="border-border bg-elevated flex flex-wrap items-center gap-x-1 rounded-lg border p-1">
      <StatusButton task={task} />
      <TaskTitle task={task} />
      <OptionSelect
        className="text-muted-foreground h-7 shrink-0 px-1.5 text-xs"
        compact
        label={t("panels.tasks.priority")}
        onChange={(priority) => {
          void run(async () => {
            await mutate((tx) => {
              tx.update(researchTasks, task.id, { priority });
            });
          });
        }}
        options={priorities}
        value={task.priority}
      />
      <Button
        aria-label={t("panels.tasks.delete", { title: task.title })}
        data-variant="ghost"
        onClick={() => {
          void remove();
        }}
      >
        <Trash2Icon aria-hidden="true" />
      </Button>
    </li>
  );
};

interface AddTaskProps {
  target: Target;
  priorities: readonly Option<TaskPriority>[];
}

const AddTask = ({ target, priorities }: AddTaskProps) => {
  const { t } = useTranslation("persons");
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("normal");
  const submit = async () => {
    const next = title.trim();
    if (next === "") {
      return;
    }
    const added = await run(
      async () =>
        await mutate((tx) =>
          addTask(tx, {
            priority,
            target: { id: target.id, kind: target.kind },
            title: next,
          })
        )
    );
    if (added) {
      setTitle("");
      setPriority("normal");
    }
  };
  return (
    <form
      className="flex items-center gap-1"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <Input
        aria-label={t("panels.tasks.new")}
        autoComplete="off"
        className="min-w-0 flex-1"
        onValueChange={(next: string) => {
          setTitle(next);
        }}
        placeholder={t("panels.tasks.placeholder")}
        value={title}
      />
      <OptionSelect
        className="text-muted-foreground shrink-0 px-1.5 text-xs"
        compact
        label={t("panels.tasks.priority")}
        onChange={setPriority}
        options={priorities}
        value={priority}
      />
      <Button
        aria-label={t("panels.tasks.add")}
        disabled={title.trim() === ""}
        type="submit"
      >
        <PlusIcon aria-hidden="true" />
      </Button>
    </form>
  );
};

interface TaskListProps {
  target: Target;
  /** Only the status can change; no adding, renaming or deleting. */
  readOnly?: boolean;
}

/** Research tasks on one record: add, advance the status, rename, delete. */
export const TaskList = ({ target, readOnly = false }: TaskListProps) => {
  const snapshot = useSnapshot();
  const priorities = usePriorityOptions();
  const tasks =
    snapshot.tasksByTarget.get(targetKey(target.kind, target.id)) ?? [];
  if (readOnly) {
    return tasks.length === 0 ? null : (
      <ul className="flex flex-col">
        {tasks.map((task) => (
          <TaskLine key={task.id} task={task} />
        ))}
      </ul>
    );
  }
  return (
    <div className="flex flex-col gap-1.5">
      {tasks.length > 0 ? (
        <ul className="flex flex-col gap-1.5">
          {tasks.map((task) => (
            <TaskItem key={task.id} priorities={priorities} task={task} />
          ))}
        </ul>
      ) : null}
      <AddTask priorities={priorities} target={target} />
    </div>
  );
};
