import { Button } from "@ui-sdk/react/button";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@ui-sdk/react/command";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import { Toggle } from "@ui-sdk/react/toggle";
import {
  ArrowLeftIcon,
  ListFilterIcon,
  RotateCcwIcon,
  SearchIcon,
  XIcon,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { useLocale, useTranslation } from "../../i18n";
import { IconButton } from "../icon-button";
import { DrillTarget } from "../morph";
import { FieldEditor } from "./editors";
import {
  activePresetId,
  completeFilters,
  countFiltered,
  filterOf,
  knownFilters,
  removeFilter,
  upsertFilter,
} from "./model";
import type {
  ActiveFilter,
  FilterContext,
  FilterField,
  FilterPreset,
} from "./model";
import { useFilterText } from "./text";

/**
 * Open state of a filter editor. A filter left without a value while its
 * editor is open is dropped when the editor goes away: on close, and also
 * when the view is torn down under it (navigation by shortcut).
 */
const useEditorOpen = (
  onChange: (update: (current: ActiveFilter[]) => ActiveFilter[]) => void
): [boolean, (open: boolean) => void] => {
  const [open, setOpen] = useState(false);
  useEffect(
    () =>
      open
        ? () => {
            onChange(completeFilters);
          }
        : undefined,
    [open, onChange]
  );
  return [open, setOpen];
};

const FilterPopoverContent = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <PopoverContent align="start" data-kind="filter">
    <PopoverTitle className="sr-only">{title}</PopoverTitle>
    {children}
  </PopoverContent>
);

interface FieldListProps<Row> {
  context: FilterContext<Row>;
  autoFocus: boolean;
  onPick: (fieldId: string) => void;
}

/** First step of "+ Filter": what to filter by, with typeahead. */
const FieldList = <Row,>({
  context,
  autoFocus,
  onPick,
}: FieldListProps<Row>) => {
  const { t } = useTranslation("registers");
  const text = useFilterText();
  return (
    <Command
      filter="contains"
      onAction={(fieldId: string) => {
        onPick(fieldId);
      }}
    >
      <div>
        <SearchIcon aria-hidden="true" />
        <CommandInput
          aria-label={t("filters.searchFields")}
          autoFocus={autoFocus}
          placeholder={t("filters.searchFields")}
        />
      </div>
      <CommandEmpty>{t("filters.noField")}</CommandEmpty>
      <CommandList className="urahn-scroll max-h-[min(20rem,50dvh)]">
        {context.fields.map((field) => {
          const active = filterOf(context.filters, field.id);
          return (
            <CommandItem key={field.id} label={field.label} value={field.id}>
              <span className="min-w-0 truncate">{field.label}</span>
              {active ? (
                <span className="text-accent ms-auto max-w-[50%] truncate ps-2 text-xs">
                  {text.summary(field, active)}
                </span>
              ) : null}
            </CommandItem>
          );
        })}
      </CommandList>
    </Command>
  );
};

/** "+ Filter": pick a property, then its value(s), all from the keyboard. */
const AddFilterMenu = <Row,>({ context }: { context: FilterContext<Row> }) => {
  const { t } = useTranslation("registers");
  const [open, setOpen] = useEditorOpen(context.onChange);
  const [fieldId, setFieldId] = useState<string | null>(null);
  const [returned, setReturned] = useState(false);
  const field = context.fields.find((entry) => entry.id === fieldId);

  const changeOpen = (next: boolean): void => {
    setOpen(next);
    if (next) {
      setFieldId(null);
      setReturned(false);
    }
  };
  const back = (): void => {
    setFieldId(null);
    setReturned(true);
  };

  return (
    <Popover onOpenChange={changeOpen} open={open}>
      <PopoverTrigger
        aria-label={t("filters.addLabel")}
        className="w-auto shrink-0 gap-1.5 px-2.5"
      >
        <ListFilterIcon aria-hidden="true" />
        <span className="max-md:sr-only">{t("filters.add")}</span>
      </PopoverTrigger>
      <FilterPopoverContent title={t("filters.addLabel")}>
        {field ? (
          <>
            <div className="border-border flex items-center gap-1 border-b p-1.5">
              <IconButton
                label={t("filters.back")}
                className="size-7 shrink-0 border-0 px-0"
                onClick={back}
              >
                <ArrowLeftIcon aria-hidden="true" />
              </IconButton>
              <span className="min-w-0 truncate text-sm font-medium">
                {field.label}
              </span>
            </div>
            <FieldEditor
              autoFocus
              context={context}
              field={field}
              key={field.id}
              onBack={back}
              onDone={() => {
                changeOpen(false);
              }}
            />
          </>
        ) : (
          <FieldList
            autoFocus={returned}
            context={context}
            onPick={setFieldId}
          />
        )}
      </FilterPopoverContent>
    </Popover>
  );
};

// The chip clips its children; `data-ring` on it draws their ring inside.
const SEGMENT_CLASS = "h-full rounded-none border-0 px-2";

interface ChipProps<Row> {
  context: FilterContext<Row>;
  field: FilterField<Row>;
  filter: ActiveFilter;
}

/**
 * One active filter: property, operator, value, remove. The operator flips
 * between "is" and "is not" in place; the value opens its editor.
 */
const FilterChip = <Row,>({ context, field, filter }: ChipProps<Row>) => {
  const { t } = useTranslation("registers");
  const text = useFilterText();
  const [open, setOpen] = useEditorOpen(context.onChange);
  const summary = text.summary(field, filter);

  return (
    <fieldset
      aria-label={`${field.label}: ${summary}`}
      className="border-border bg-background inline-flex h-8 max-w-full min-w-0 items-stretch overflow-hidden rounded-lg border text-sm"
      data-ring="inset"
    >
      <span className="text-muted-foreground flex items-center ps-2.5 pe-1 whitespace-nowrap">
        {field.label}
      </span>
      {filter.kind === "values" ? (
        <Button
          className={`${SEGMENT_CLASS} text-muted-foreground font-normal`}
          data-variant="ghost"
          onClick={() => {
            context.onChange((filters) =>
              upsertFilter(filters, {
                ...filter,
                op: filter.op === "is" ? "isNot" : "is",
              })
            );
          }}
          title={t("filters.flip")}
        >
          {t(`filters.op.${filter.op}`)}
        </Button>
      ) : null}
      <Popover onOpenChange={setOpen} open={open}>
        <PopoverTrigger
          aria-label={t("filters.edit", { label: field.label, value: summary })}
          className={`${SEGMENT_CLASS} min-w-0 shrink justify-start`}
          data-variant="ghost"
        >
          <span className="max-w-56 truncate">{summary}</span>
        </PopoverTrigger>
        <FilterPopoverContent title={field.label}>
          <FieldEditor
            context={context}
            field={field}
            onDone={() => {
              setOpen(false);
            }}
          />
        </FilterPopoverContent>
      </Popover>
      <IconButton
        label={t("filters.remove", { label: field.label })}
        className={`${SEGMENT_CLASS} text-muted-foreground px-1.5`}
        onClick={() => {
          context.onChange((filters) => removeFilter(filters, field.id));
        }}
      >
        <XIcon aria-hidden="true" />
      </IconButton>
    </fieldset>
  );
};

interface FilterBarProps<Row> {
  context: FilterContext<Row>;
  /** Whether there is anything to reset (filters or a search text). */
  canReset: boolean;
  onReset: () => void;
  /** A field whose choice stands elsewhere in the toolbar: no chip here. */
  shownElsewhere?: string;
}

/**
 * The filter controls of a register toolbar: "+ Filter", one chip per
 * active filter and "reset all". Renders siblings, so they wrap with the
 * rest of the toolbar.
 */
export const FilterBar = <Row,>({
  context,
  canReset,
  onReset,
  shownElsewhere,
}: FilterBarProps<Row>) => {
  const { t } = useTranslation("registers");
  const fields = useMemo(
    () => new Map(context.fields.map((field) => [field.id, field])),
    [context.fields]
  );
  return (
    <>
      <AddFilterMenu context={context} />
      {knownFilters(context.fields, context.filters).map((filter) => {
        const field = fields.get(filter.field);
        return field && field.id !== shownElsewhere ? (
          // Where a figure that set this filter arrives (`markDrill`).
          <DrillTarget field={field.id} key={filter.field}>
            <FilterChip context={context} field={field} filter={filter} />
          </DrillTarget>
        ) : null;
      })}
      {canReset ? (
        <Button
          className="border-0"
          data-variant="ghost"
          onClick={() => {
            onReset();
          }}
        >
          <RotateCcwIcon aria-hidden="true" />
          {t("filters.clearAll")}
        </Button>
      ) : null}
    </>
  );
};

interface PresetBarProps<Row> {
  context: FilterContext<Row>;
  presets: readonly FilterPreset[];
}

/**
 * Ready-made views as a row of pills with their record counts. The preset
 * that equals the current filters is pressed; anything else is "custom".
 */
export const PresetBar = <Row,>({ context, presets }: PresetBarProps<Row>) => {
  const { t } = useTranslation("registers");
  const locale = useLocale();
  const { fields, rows } = context;
  const counts = useMemo(
    () =>
      new Map(
        presets.map((preset) => [
          preset.id,
          countFiltered(rows, fields, preset.filters),
        ])
      ),
    [presets, rows, fields]
  );
  const current = completeFilters(knownFilters(fields, context.filters));
  const activeId = activePresetId(presets, current);
  const shown = presets.filter(
    (preset) =>
      // A view that finds nothing is no way in, unless it is chosen.
      preset.filters.length === 0 ||
      preset.id === activeId ||
      (counts.get(preset.id) ?? 0) > 0
  );
  // "Alle" alone is no choice.
  if (shown.length < 2) {
    return null;
  }
  return (
    <fieldset
      aria-label={t("filters.presets")}
      className="urahn-scroll flex w-full min-w-0 items-center gap-1.5 overflow-x-auto px-1 py-1 max-md:-mx-3 max-md:w-[calc(100%+1.5rem)] max-md:max-w-none max-md:scroll-px-3 max-md:[scrollbar-width:none] max-md:px-3 max-md:py-0"
    >
      {shown.map((preset) => (
        <Toggle
          className="shrink-0 rounded-full max-md:h-7 max-md:px-2.5"
          key={preset.id}
          onPressedChange={() => {
            context.onChange(() => [...preset.filters]);
          }}
          pressed={preset.id === activeId}
        >
          {preset.label}
          {/* The title of the page counts them all. */}
          {preset.filters.length === 0 ? null : (
            <span className="text-muted-foreground text-xs font-normal tabular-nums">
              {(counts.get(preset.id) ?? 0).toLocaleString(locale)}
            </span>
          )}
        </Toggle>
      ))}
      {activeId === null ? (
        <span className="bg-accent-soft text-accent inline-flex h-8 shrink-0 items-center rounded-full px-3 text-xs font-medium max-md:h-7">
          {t("filters.custom")}
        </span>
      ) : null}
    </fieldset>
  );
};
