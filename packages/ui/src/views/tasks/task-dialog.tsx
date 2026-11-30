import { addTask, researchTasks, TASK_PRIORITIES } from "@tilia/core";
import type { ResearchTask, TaskPriority } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { useState } from "react";

import { TextAreaField, TextField } from "../../components/data-table/toolbar";
import { PersonPicker } from "../../components/person-picker/field";
import { useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { mutate } from "../../state/app";
import { RecordLink } from "../sources/record-link";

interface Draft {
  title: string;
  description: string;
  priority: TaskPriority;
  personId: string | null;
}

const isPriority = (value: unknown): value is TaskPriority =>
  TASK_PRIORITIES.some((priority) => priority === value);

const draftOf = (task: ResearchTask | null): Draft => ({
  description: task?.description ?? "",
  personId: task?.targetKind === "person" ? task.targetId : null,
  priority: task?.priority ?? "normal",
  title: task?.title ?? "",
});

const save = async (task: ResearchTask | null, draft: Draft) => {
  const fields = {
    description: draft.description.trim() || null,
    priority: draft.priority,
    title: draft.title.trim(),
  };
  const person = draft.personId
    ? ({ id: draft.personId, kind: "person" } as const)
    : null;
  await mutate((tx) => {
    if (!task) {
      addTask(tx, { ...fields, target: person });
      return;
    }
    // A task attached to another kind of record keeps that attachment.
    const keepsTarget =
      task.targetKind !== null && task.targetKind !== "person";
    tx.update(researchTasks, task.id, {
      ...fields,
      ...(keepsTarget
        ? {}
        : { targetId: person?.id ?? null, targetKind: person?.kind ?? null }),
    });
  });
  return true;
};

interface TaskFormProps {
  task: ResearchTask | null;
  onDone: () => void;
}

const TaskForm = ({ task, onDone }: TaskFormProps) => {
  const { t } = useTranslation("tasks");
  const [draft, setDraft] = useState(() => draftOf(task));
  const patch = (changes: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...changes }));
  };
  const otherTarget =
    task?.targetKind && task.targetId && task.targetKind !== "person"
      ? { id: task.targetId, kind: task.targetKind }
      : null;

  const submit = async () => {
    if (await run(async () => await save(task, draft))) {
      onDone();
    }
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div>
        <DialogTitle>{task ? t("edit.title") : t("new.title")}</DialogTitle>
        <DialogDescription>{t("new.description")}</DialogDescription>
      </div>
      <TextField
        autoFocus
        label={t("fields.title")}
        onChange={(title) => {
          patch({ title });
        }}
        required
        value={draft.title}
      />
      <TextAreaField
        label={t("fields.description")}
        onChange={(description) => {
          patch({ description });
        }}
        value={draft.description}
      />
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium" id="task-priority-label">
          {t("fields.priority")}
        </span>
        <SegmentedControl
          aria-labelledby="task-priority-label"
          onValueChange={(next: string | null) => {
            if (isPriority(next)) {
              patch({ priority: next });
            }
          }}
          value={draft.priority}
        >
          <SegmentedControlIndicator />
          {TASK_PRIORITIES.map((priority) => (
            <SegmentedControlItem key={priority} value={priority}>
              {t(`domain:taskPriority.${priority}`)}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>
      {otherTarget ? (
        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium">{t("fields.record")}</span>
          <RecordLink className="text-sm" target={otherTarget} />
        </div>
      ) : (
        <PersonPicker
          label={t("fields.person")}
          onChange={(personId) => {
            patch({ personId });
          }}
          placeholder={t("fields.personPlaceholder")}
          value={draft.personId}
        />
      )}
      <div className="flex justify-end gap-2">
        <DialogClose>{t("common:actions.cancel")}</DialogClose>
        <Button
          data-variant="solid"
          disabled={draft.title.trim() === ""}
          type="submit"
        >
          {task ? t("common:actions.save") : t("common:actions.create")}
        </Button>
      </div>
    </form>
  );
};

interface TaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this task; `null` creates one. */
  task: ResearchTask | null;
}

export const TaskDialog = ({ open, onOpenChange, task }: TaskDialogProps) => (
  <Dialog onOpenChange={onOpenChange} open={open}>
    <DialogBackdrop />
    <DialogContent>
      {open ? (
        <TaskForm
          key={task?.id ?? "new"}
          onDone={() => {
            onOpenChange(false);
          }}
          task={task}
        />
      ) : null}
    </DialogContent>
  </Dialog>
);
