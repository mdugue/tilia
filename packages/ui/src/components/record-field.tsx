import { Button } from "@ui-sdk/react/button";
import { Input } from "@ui-sdk/react/input";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { Textarea } from "@ui-sdk/react/textarea";
import { fromCanonical, toCanonical } from "@urahn/core";
import type { TreeRows } from "@urahn/core";
import { PlusIcon, Undo2Icon, XIcon } from "lucide-react";
import {
  createContext,
  use,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";

import { useTranslation } from "../i18n";
import { useLabels } from "../lib/labels";
import { takeBack, useDraftDiff } from "../state/app";
import { DateField } from "./date-field";
import { IconButton } from "./icon-button";
import { useEditing } from "./record-page";

/*
 * What a record page is made of below its sections. Every part looks the
 * same in both states of the page and sits in the same box: while reading
 * it is text, while editing a field with an edge. So nothing moves when
 * the page changes its state (styles.css, "Record pages").
 */

/** How a value is set: as a fact, as the record's name, as running text. */
type Look = "text" | "title" | "prose" | "quote";

/** Whether the name of a value stands beside it, so a field need not repeat it. */
export const LabelledContext = createContext(false);

interface TextValueProps {
  /**
   * Names the field; also its placeholder unless one is given or the name
   * stands beside it already (`Fact`).
   */
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** The stored value. A field that differs from it carries the change mark. */
  saved?: string;
  placeholder?: string;
  /** Several lines; the field grows with its text. */
  multiline?: boolean;
  look?: Look;
  required?: boolean;
  /** The cursor starts here, e.g. in the first field of a new row. */
  autoFocus?: boolean;
  /** A width that hints at the expected length, e.g. `w-28` for a year. */
  className?: string;
}

/** A line break with the blanks around it, as pasted text can bring one. */
const LINE_BREAKS = /\s*[\n\r]+\s*/gu;

const isChanged = (value: string, saved: string | undefined): boolean =>
  saved !== undefined && value.trim() !== saved.trim();

/**
 * A text of the record. Reading: the text, or nothing when it is empty.
 * Editing: a field in the same place, the same face and the same size.
 */
export const TextValue = ({
  label,
  value,
  onChange,
  saved,
  placeholder,
  multiline = false,
  look = "text",
  required = false,
  autoFocus = false,
  className = "",
}: TextValueProps) => {
  const editing = useEditing();
  const labelled = use(LabelledContext);
  const field = useRef<HTMLElement | null>(null);
  // A row can be asked to take the cursor after it is on the page (it is
  // there as soon as the draft has it), so this is not left to `autoFocus`.
  useEffect(() => {
    if (editing && autoFocus) {
      field.current?.focus();
    }
  }, [editing, autoFocus]);
  if (!editing) {
    return value.trim() === "" ? null : (
      <span className={`record-value ${className}`} data-look={look}>
        {value}
      </span>
    );
  }
  const shared = {
    "aria-label": label,
    className: `record-value ${className}`,
    "data-changed": isChanged(value, saved) ? "" : undefined,
    "data-look": look,
    onValueChange: (next: string) => {
      onChange(next);
    },
    placeholder: placeholder ?? (labelled ? undefined : label),
    ref: (node: HTMLElement | null) => {
      field.current = node;
    },
    required,
    value,
  };
  if (multiline) {
    return <Textarea {...shared} autoResize rows={1} />;
  }
  if (look !== "title") {
    return <Input {...shared} autoComplete="off" />;
  }
  // A title wraps like the heading it is read as, so it is a text area;
  // it is one line all the same, and takes no line break.
  return (
    <Textarea
      {...shared}
      autoResize
      onKeyDown={(event) => {
        if (event.key === "Enter" && !event.nativeEvent.isComposing) {
          event.preventDefault();
        }
      }}
      onValueChange={(next: string) => {
        onChange(next.replaceAll(LINE_BREAKS, " "));
      }}
      rows={1}
    />
  );
};

export interface Choice<Value extends string> {
  value: Value;
  label: string;
}

interface ChoiceValueProps<Value extends string> {
  label: string;
  value: Value;
  options: readonly Choice<Value>[];
  onChange: (value: Value) => void;
  saved?: Value;
  /** A value that says nothing ("unknown"): left out while reading. */
  silent?: Value;
  /** The choices are records (archives, places): a list at any number. */
  open?: boolean;
}

/** Up to this many choices stand side by side; more become a list. */
const SIDE_BY_SIDE = 4;

/**
 * One of a few. Reading: the choice as text. Editing: all choices side by
 * side when there are up to four and they fit on the line, a list to pick
 * from otherwise (`ChoiceControl`). There is no third way to choose one of
 * several on a record page.
 */
export const ChoiceValue = <Value extends string>({
  label,
  value,
  options,
  onChange,
  saved,
  silent,
  open = false,
}: ChoiceValueProps<Value>) => {
  const editing = useEditing();
  const chosen = options.find((option) => option.value === value);
  if (!editing) {
    return value === silent || !chosen ? null : (
      <span className="record-value" data-look="text">
        {chosen.label}
      </span>
    );
  }
  return (
    <ChoiceControl
      changed={saved !== undefined && saved !== value}
      label={label}
      list={open}
      onChange={onChange}
      options={options}
      value={value}
    />
  );
};

interface ChoiceControlProps<Value extends string> {
  label: string;
  value: Value;
  options: readonly Choice<Value>[];
  onChange: (value: Value) => void;
  /** The value differs from what is stored. */
  changed?: boolean;
  /** Always a list to pick from, as for records. */
  list?: boolean;
}

/**
 * The control that picks one of a few: the choices side by side where all
 * of them fit on the line, whole; a list to pick from where they do not, on
 * a phone or in a narrow column, and beyond four choices. It measures the
 * line it stands on, so a choice is never cut off or squeezed.
 */
export const ChoiceControl = <Value extends string>({
  label,
  value,
  options,
  onChange,
  changed = false,
  list = false,
}: ChoiceControlProps<Value>) => {
  const box = useRef<HTMLSpanElement>(null);
  // The width the choices need side by side, once they were shown, and
  // whether they fit, for the words they were measured with.
  const needed = useRef(0);
  const sideBySide = !list && options.length <= SIDE_BY_SIDE;
  const words = options.map((option) => option.label).join("\n");
  const [fit, setFit] = useState({ fits: true, words });
  // New words are shown side by side first, to be measured.
  const fits = fit.words !== words || fit.fits;
  useLayoutEffect(() => {
    const element = box.current;
    const line = element?.parentElement;
    const measure = () => {
      if (!(element && line)) {
        return;
      }
      const track = element.querySelector('[data-slot="segmented-control"]');
      if (track instanceof HTMLElement && track.scrollWidth > 0) {
        needed.current = track.scrollWidth;
      }
      const room =
        line.getBoundingClientRect().right -
        Number(getComputedStyle(line).paddingRight.replace("px", "")) -
        element.getBoundingClientRect().left;
      setFit({ fits: needed.current <= Math.ceil(room), words });
    };
    const observer = new ResizeObserver(measure);
    if (sideBySide && line) {
      observer.observe(line);
    }
    return () => {
      observer.disconnect();
    };
  }, [sideBySide, words]);
  const chosen = options.find((option) => option.value === value);
  const choose = (next: unknown) => {
    const match = options.find((option) => option.value === next);
    if (match) {
      onChange(match.value);
    }
  };
  return (
    <span
      className="record-control"
      data-changed={changed ? "" : undefined}
      ref={box}
    >
      {sideBySide && fits ? (
        <SegmentedControl
          aria-label={label}
          onValueChange={choose}
          value={value}
        >
          <SegmentedControlIndicator />
          {options.map((option) => (
            <SegmentedControlItem key={option.value} value={option.value}>
              {option.label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      ) : (
        <Select onValueChange={choose} value={value}>
          <SelectTrigger aria-label={label}>
            <SelectValue>{chosen?.label}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
                <SelectItemIndicator />
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </span>
  );
};

interface ControlProps {
  /** The control's value differs from what is stored. */
  changed?: boolean;
  children: ReactNode;
}

/**
 * Puts an editor of its own kind (a date field, a picker) where a value
 * stands, with the same edge and the same change mark as the other fields.
 */
export const Control = ({ changed = false, children }: ControlProps) => (
  <span className="record-control" data-changed={changed ? "" : undefined}>
    {children}
  </span>
);

/** A value that is not a field: text in the box every value sits in. */
export const Value = ({
  children,
  look = "text",
}: {
  children: ReactNode;
  look?: Look;
}) => (
  <span className="record-value" data-look={look}>
    {children}
  </span>
);

interface DateValueProps {
  label: string;
  /** The date in canonical notation, `""` for none. */
  value: string;
  saved?: string;
  onChange: (value: string) => void;
  /** Width of the field, full by default. */
  className?: string;
}

/** A date that becomes a date field while the page is edited. */
export const DateValue = ({
  label,
  value,
  saved,
  onChange,
  className = "w-full",
}: DateValueProps) => {
  const editing = useEditing();
  const labels = useLabels();
  if (!editing) {
    return (
      <Value>
        <span className="text-muted-foreground tabular-nums">
          {labels.date(value || null)}
        </span>
      </Value>
    );
  }
  return (
    <Control changed={saved !== undefined && value !== saved}>
      <DateField
        className={className}
        label={label}
        onChange={(date) => {
          onChange(date ? toCanonical(date) : "");
        }}
        value={value ? fromCanonical(value) : null}
        variant="inline"
      />
    </Control>
  );
};

interface LinkButtonProps {
  label: string;
  onClick: () => void;
}

/*
 * A row under a statement while editing (D-102): what it is in the lead
 * column, its fields, the citation column, one button at the end. The
 * columns are those of the page (styles.css, "record-column"), so a row
 * under an event row keeps the event's columns: a short lead under the
 * kind (a role, a label), a long lead under kind and date (a source).
 * Where the page is narrow the lead takes a line of its own.
 */
const EDIT_ROW =
  "grid min-w-0 items-center gap-y-1 [&>:nth-child(-n+2)]:pe-(--row-gap)";

/** A row whose lead stands under an event's kind; narrow, lead and field share the line. */
export const EDIT_ROW_SHORT = `${EDIT_ROW} @max-2xl:[--record-bleed:0px] grid-cols-[auto_minmax(0,1fr)_var(--row-end)] @2xl:grid-cols-[var(--row-short)_minmax(0,1fr)_var(--row-evidence)_var(--row-end)]`;

/** A row whose lead stands under an event's kind and date; narrow, the lead has a line of its own. */
export const EDIT_ROW_LONG = `${EDIT_ROW} grid-cols-[minmax(0,1fr)_minmax(0,1fr)_var(--row-end)] @max-2xl:[&>:first-child]:col-span-3 @2xl:grid-cols-[var(--row-lead)_minmax(0,1fr)_var(--row-evidence)_var(--row-end)]`;

/** The last column of such a row: its one button. */
export const EDIT_END =
  "col-start-3 flex items-center justify-center @2xl:col-start-4";

/** Takes a link off the page; it stays there, struck through, until saved. */
export const RemoveButton = ({ label, onClick }: LinkButtonProps) => (
  <IconButton label={label} className="shrink-0" onClick={onClick}>
    <XIcon aria-hidden="true" />
  </IconButton>
);

/** Brings a link back that was taken off while the page is unsaved. */
export const RestoreButton = ({ label, onClick }: LinkButtonProps) => (
  <IconButton label={label} className="shrink-0" onClick={onClick}>
    <Undo2Icon aria-hidden="true" />
  </IconButton>
);

interface AddProps {
  label: string;
  /** Fewer words where several stand in a row; `label` names the button. */
  short?: string;
  /** Set where the button shows and hides what it adds to. */
  expanded?: boolean;
  onAdd: () => void;
}

export const Add = ({ label, short, expanded, onAdd }: AddProps) => (
  <div>
    <Button
      aria-expanded={expanded}
      className="-ms-2"
      data-variant="ghost"
      onClick={onAdd}
    >
      <PlusIcon aria-hidden="true" />
      {short ? (
        <>
          <span aria-hidden="true">{short}</span>
          <span className="sr-only">{label}</span>
        </>
      ) : (
        label
      )}
    </Button>
  </div>
);

/**
 * The facts of a record, label and value in two columns (one on a phone).
 * `paired` sets two facts side by side where the page is wide enough.
 */
export const Facts = ({
  paired = false,
  children,
}: {
  paired?: boolean;
  children: ReactNode;
}) => (
  <dl
    className={`m-0 flex flex-col gap-0.5 ${paired ? "@5xl:grid @5xl:grid-cols-2 @5xl:gap-x-10" : ""}`}
    data-slot="record-facts"
  >
    {children}
  </dl>
);

/**
 * The columns of a fact, label and value; one column on a narrow page.
 * Something that belongs to the facts but is no fact of its own (a way to
 * add one) takes them too, to start where the values start.
 */
export const FACT_COLUMNS =
  "grid grid-cols-[minmax(4.5rem,7.5rem)_minmax(0,1fr)] gap-x-3 @max-md:grid-cols-[minmax(0,1fr)]";

interface FactProps {
  label: string;
  /** There is nothing to show: the row is left out while reading. */
  empty?: boolean;
  children: ReactNode;
}

/**
 * One fact with its label. The row has the height of a control in both
 * states, so a value that becomes a field stays on its line. On a narrow
 * page (a phone) the label stands small above its value, which then has
 * the whole width, in both states.
 */
export const Fact = ({ label, empty = false, children }: FactProps) => {
  const editing = useEditing();
  if (empty && !editing) {
    return null;
  }
  return (
    <div className={FACT_COLUMNS}>
      <dt className="record-label text-muted-foreground @max-md:min-h-0 @max-md:pt-2 @max-md:pb-0.5 @max-md:text-xs">
        {label}
      </dt>
      <dd className="m-0 min-w-0">
        <LabelledContext value>{children}</LabelledContext>
      </dd>
    </div>
  );
};

/** How a row of the open draft differs from what is stored, if it does. */
export type RowState = "new" | "changed" | undefined;

const NO_PARTS: readonly string[] = [];

/**
 * Whether the open draft added or changed a row or one of its `parts` (the
 * rows that hang on it). For `data-row` on the row that shows them.
 */
export const useRowState = (
  id: string,
  parts: readonly string[] = NO_PARTS
): RowState => {
  const diff = useDraftDiff();
  if (diff.added.has(id)) {
    return "new";
  }
  const touched =
    diff.changed.has(id) ||
    parts.some((part) => diff.added.has(part) || diff.changed.has(part));
  return touched ? "changed" : undefined;
};

type RowsKey = Exclude<keyof TreeRows, "meta">;

/** A stored row the open draft removes, and the way to bring it back. */
export interface Gone<Row> {
  row: Row;
  restore: () => void;
}

/**
 * The rows of one kind that the open draft removes, e.g. the events taken
 * off this page. They stay visible, struck through, until the page saves.
 */
export const useGone = <Key extends RowsKey>(
  rows: Key,
  belongs: (row: TreeRows[Key][number]) => boolean
): Gone<TreeRows[Key][number]>[] => {
  const diff = useDraftDiff();
  const gone: Gone<TreeRows[Key][number]>[] = [];
  for (const removed of diff.removed.values()) {
    if (removed.rows !== rows) {
      continue;
    }
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- `rows` names the table the row came from
    const row = removed.row as TreeRows[Key][number];
    const { actionId } = removed;
    if (actionId && belongs(row)) {
      gone.push({
        restore: () => {
          takeBack(actionId);
        },
        row,
      });
    }
  }
  return gone;
};

interface GoneRowProps {
  /** What was removed, in a few words. */
  children: ReactNode;
  restore: () => void;
  /** Rendered as a list item unless the list is not a `ul`. */
  as?: "li" | "div";
}

/** A removed entry: struck through until the page saves, with a way back. */
export const GoneRow = ({
  children,
  restore,
  as: Tag = "li",
}: GoneRowProps) => {
  const { t } = useTranslation("registers");
  return (
    <Tag className="flex min-w-0 items-center gap-2" data-row="gone">
      <span className="text-muted-foreground min-w-0 flex-1 truncate line-through">
        {children}
      </span>
      <Button data-variant="ghost" onClick={restore}>
        <Undo2Icon aria-hidden="true" />
        {t("record.restore")}
      </Button>
    </Tag>
  );
};
