import { researchTasks, TASK_PRIORITIES } from "@tilia/core";
import type { ResearchTask, TaskPriority } from "@tilia/core";
import { confirm } from "@ui-sdk/react/alert-dialog";
import { Button } from "@ui-sdk/react/button";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { ListChecksIcon, PlusIcon } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";

import { FilterSelect, SearchField } from "../../components/data-table/toolbar";
import { VirtualList } from "../../components/data-table/virtual-list";
import { EmptyState, Page } from "../../components/page";
import { i18n, useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { useIsMobile } from "../../lib/use-media-query";
import { mutate, useSnapshot } from "../../state/app";
import {
  DEFAULT_TASK_FILTER,
  filterTasks,
  STATUS_FILTERS,
  statusCounts,
} from "./logic";
import type { StatusFilter, TaskFilter } from "./logic";
import { TaskDialog } from "./task-dialog";
import { TaskRow } from "./task-row";

const ALL = "all";
const PRIORITY_FILTERS: readonly (TaskPriority | typeof ALL)[] = [
  ALL,
  ...TASK_PRIORITIES,
];
const ROW_HEIGHT = 68;
const ROW_HEIGHT_MOBILE = 88;

const isStatusFilter = (value: unknown): value is StatusFilter =>
  STATUS_FILTERS.some((status) => status === value);

const taskKey = (task: ResearchTask): string => task.id;

const deleteTask = async (task: ResearchTask): Promise<void> => {
  const agreed = await confirm({
    cancelLabel: i18n.t("common:actions.cancel"),
    confirmLabel: i18n.t("common:actions.delete"),
    description: i18n.t("tasks:delete.description"),
    title: i18n.t("tasks:delete.title", { title: task.title }),
  });
  if (agreed) {
    await run(
      async () => {
        await mutate((tx) => {
          tx.remove(researchTasks, task.id);
        });
      },
      { success: i18n.t("common:feedback.deleted") }
    );
  }
};

interface FiltersProps {
  filter: TaskFilter;
  counts: Record<StatusFilter, number>;
  onChange: (changes: Partial<TaskFilter>) => void;
}

const TaskFilters = ({ filter, counts, onChange }: FiltersProps) => {
  const { t } = useTranslation("tasks");
  const isMobile = useIsMobile();
  const statusOptions = STATUS_FILTERS.map((status) => ({
    label: `${t(`filter.status.${status}`)} · ${counts[status]}`,
    value: status,
  }));
  return (
    <>
      {isMobile ? (
        <FilterSelect
          label={t("filter.status.label")}
          onChange={(status) => {
            onChange({ status });
          }}
          options={statusOptions}
          value={filter.status}
        />
      ) : (
        <SegmentedControl
          aria-label={t("filter.status.label")}
          onValueChange={(next: string | null) => {
            if (isStatusFilter(next)) {
              onChange({ status: next });
            }
          }}
          value={filter.status}
        >
          <SegmentedControlIndicator />
          {statusOptions.map((option) => (
            <SegmentedControlItem key={option.value} value={option.value}>
              {option.label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      )}
      <FilterSelect
        label={t("filter.priority.label")}
        onChange={(priority) => {
          onChange({ priority });
        }}
        options={PRIORITY_FILTERS.map((priority) => ({
          label:
            priority === ALL
              ? t("filter.priority.all")
              : t(`domain:taskPriority.${priority}`),
          value: priority,
        }))}
        value={filter.priority}
      />
      <SearchField
        label={t("search")}
        onChange={(query) => {
          onChange({ query });
        }}
        value={filter.query}
      />
    </>
  );
};

/** `"new"` creates a task, a row edits it, `null` closes the dialog. */
type Editing = ResearchTask | "new" | null;

/** All research tasks with status, priority and text filters. */
export const TasksView = () => {
  const { t } = useTranslation("tasks");
  const snapshot = useSnapshot();
  const isMobile = useIsMobile();
  const [filter, setFilter] = useState<TaskFilter>(DEFAULT_TASK_FILTER);
  const [editing, setEditing] = useState<Editing>(null);
  const deferredFilter = useDeferredValue(filter);
  const counts = useMemo(
    () => statusCounts(snapshot.tasks.values()),
    [snapshot]
  );
  const tasks = useMemo(
    () => filterTasks(snapshot.tasks.values(), deferredFilter),
    [snapshot, deferredFilter]
  );

  const newTask = (
    <Button
      data-variant="solid"
      onClick={() => {
        setEditing("new");
      }}
    >
      <PlusIcon aria-hidden="true" />
      {t("new.action")}
    </Button>
  );
  const noTasks = snapshot.tasks.size === 0;

  return (
    <Page
      actions={newTask}
      subtitle={t("subtitle", { open: counts.active, total: counts.all })}
      title={t("title")}
      toolbar={
        <TaskFilters
          counts={counts}
          filter={filter}
          onChange={(changes) => {
            setFilter((current) => ({ ...current, ...changes }));
          }}
        />
      }
      variant="flush"
    >
      <div className="absolute inset-0">
        {tasks.length === 0 ? (
          <EmptyState
            action={noTasks ? newTask : null}
            description={
              noTasks ? t("empty.description") : t("noMatch.description")
            }
            icon={<ListChecksIcon />}
            title={noTasks ? t("empty.title") : t("noMatch.title")}
          />
        ) : (
          <VirtualList
            itemHeight={isMobile ? ROW_HEIGHT_MOBILE : ROW_HEIGHT}
            itemKey={taskKey}
            items={tasks}
            label={t("title")}
            renderItem={(task) => (
              <TaskRow
                onDelete={(target) => {
                  void deleteTask(target);
                }}
                onEdit={setEditing}
                task={task}
              />
            )}
          />
        )}
      </div>
      <TaskDialog
        onOpenChange={(open) => {
          if (!open) {
            setEditing(null);
          }
        }}
        open={editing !== null}
        task={editing === "new" ? null : editing}
      />
    </Page>
  );
};
