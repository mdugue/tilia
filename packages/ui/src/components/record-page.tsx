import type { Tx } from "@tilia/core";
import { useShortcut } from "@ui-sdk/react/shortcuts";
import { toast } from "@ui-sdk/react/toast";
import {
  ArrowLeftIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PencilIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import {
  createContext,
  use,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  ViewTransition,
} from "react";
import type { ReactNode } from "react";

import { useLocale, useTranslation } from "../i18n";
import { run } from "../lib/run";
import {
  beginDraft,
  endDraft,
  saveDraft,
  useDraftDiff,
  useSnapshot,
} from "../state/app";
import {
  defaultOrderOf,
  neighboursOf,
  rememberOrder,
  useLists,
} from "../state/lists";
import { leaveTo, navigate, recordRoute, useRoute } from "../state/router";
import type { ListSection, RecordSectionName } from "../state/router";
import { ActionBar } from "./action-bar";
import type { PageAction } from "./action-bar";
import { useEditGuards } from "./edit-guards";
import { confirmDiscard } from "./edit-page";
import { EmptyState, Page } from "./page";

interface CrumbProps {
  /** The register this page belongs to, e.g. `#/sources`. */
  href: string;
  label: string;
}

/** "Sources ›" before the page title: the way back to the register. */
export const Crumb = ({ href, label }: CrumbProps) => {
  const { t } = useTranslation("registers");
  return (
    <nav
      aria-label={t("record.breadcrumb")}
      className="text-muted-foreground flex shrink-0 items-center gap-1.5 text-base"
    >
      <a
        className="hover:text-foreground hover:bg-muted -mx-1 flex items-center rounded px-1 tracking-tight max-md:-ms-2 max-md:size-10 max-md:justify-center"
        href={href}
      >
        <ArrowLeftIcon aria-hidden="true" className="size-5 md:hidden" />
        <span className="max-md:sr-only">{label}</span>
      </a>
      <ChevronRightIcon
        aria-hidden="true"
        className="size-4 opacity-60 max-md:hidden"
      />
    </nav>
  );
};

/** The crumb of a record in one of the four record sections. */
export const SectionCrumb = ({ section }: { section: RecordSectionName }) => {
  const { t } = useTranslation();
  return <Crumb href={`#/${section}`} label={t(`${section}:title`)} />;
};

/**
 * Controls that use the arrow keys themselves without claiming them: a
 * video or audio player seeks, an open menu ignores left and right.
 */
const ARROW_OWNERS = 'video, audio, [role="menu"]';

/** Whether the arrow keys are free to page, going by where the focus is. */
const canPageWithArrows = (): boolean =>
  !document.activeElement?.closest(ARROW_OWNERS);

interface RecordActionsOptions {
  section: ListSection;
  id: string;
  /** The register's default order, for a record opened from elsewhere. */
  defaultOrder: () => readonly string[];
  onDelete: () => Promise<void>;
  /** The rare actions only this kind of record has, e.g. the tree. */
  extra?: readonly PageAction[];
}

/**
 * The actions every record page offers for reading, in the same places:
 * previous and next record, then the rare actions (the page's own, delete
 * last), then Edit as the one filled button. Also registers their
 * shortcuts: `E` (Cmd/Ctrl+E while typing) edits, the arrow keys page,
 * Cmd/Ctrl+Backspace deletes after asking.
 */
const useRecordActions = ({
  section,
  id,
  defaultOrder,
  onDelete,
  extra = [],
}: RecordActionsOptions): PageAction[] => {
  const { t } = useTranslation("registers");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const remembered = useLists((state) => state.order[section]);
  const fallback = () =>
    defaultOrderOf(snapshot, `${section}/${locale}`, defaultOrder);
  const { previous, next } = neighboursOf(id, remembered, fallback);
  const edit = () => {
    navigate(recordRoute(section, id, true));
  };
  const open = (target: string | null) => {
    if (target) {
      if (!remembered?.includes(id)) {
        // Opened from elsewhere: keep paging in the default order, also on
        // records that an earlier search in the register happened to show.
        rememberOrder(section, fallback());
      }
      // Paging replaces the page, so Back still leads to the register.
      navigate(recordRoute(section, target), { replace: true });
    }
  };
  const remove = () => {
    void onDelete();
  };
  useShortcut("e", edit, { description: t("record.edit") });
  useShortcut("mod+e", edit);
  useShortcut("mod+backspace", remove, { description: t("record.delete") });
  useShortcut(
    previous ? "arrowleft" : null,
    () => {
      open(previous);
    },
    { description: t("record.previous"), when: canPageWithArrows }
  );
  useShortcut(
    next ? "arrowright" : null,
    () => {
      open(next);
    },
    { description: t("record.next"), when: canPageWithArrows }
  );
  return [
    {
      disabled: previous === null,
      icon: ChevronLeftIcon,
      id: "previous",
      label: t("record.previous"),
      priority: "pager",
      run: () => {
        open(previous);
      },
      shortcut: "ArrowLeft",
    },
    {
      disabled: next === null,
      icon: ChevronRightIcon,
      id: "next",
      label: t("record.next"),
      priority: "pager",
      run: () => {
        open(next);
      },
      shortcut: "ArrowRight",
    },
    ...extra,
    {
      destructive: true,
      icon: Trash2Icon,
      id: "delete",
      label: t("record.delete"),
      priority: "rare",
      run: remove,
    },
    {
      icon: PencilIcon,
      id: "edit",
      label: t("record.edit"),
      priority: "primary",
      run: edit,
      shortcut: "E",
    },
  ];
};

/** The record a section's route names, and whether its edit page is open. */
export const useRecordRoute = (
  section: RecordSectionName
): { id: string; edit: boolean } | null => {
  const route = useRoute();
  return route.view === section && route.id
    ? { edit: route.edit === true, id: route.id }
    : null;
};

interface RecordMissingProps {
  section: RecordSectionName;
  icon: ReactNode;
}

/** Shown when a link names a record that no longer exists. */
export const RecordMissing = ({ section, icon }: RecordMissingProps) => {
  const { t } = useTranslation("registers");
  return (
    <Page
      breadcrumb={<SectionCrumb section={section} />}
      title={t("record.missing")}
    >
      <EmptyState icon={icon} title={t("record.missing")} />
    </Page>
  );
};

const EditingContext = createContext(false);

/** Whether the record page around a component is in its edit state. */
export const useEditing = (): boolean => use(EditingContext);

/**
 * The part of an edit page that lives in fields: typed text, choices. It
 * is written together with the page's draft (`mutate` on an edit page).
 */
export interface FieldDraft {
  /** How many fields differ from what is stored. */
  changes: number;
  /** Why the page cannot be saved as it is, in the user's words. */
  problem?: string | null;
  write: (tx: Tx) => void;
}

/** Several parts of a page's fields as one, e.g. its form and its rows. */
export const mergeFields = (
  ...parts: readonly Omit<FieldDraft, "problem">[]
): Omit<FieldDraft, "problem"> => ({
  changes: parts.reduce((sum, part) => sum + part.changes, 0),
  write: (tx) => {
    for (const part of parts) {
      part.write(tx);
    }
  },
});

/**
 * Lets a field that stores when it is left (a note) hand over what is
 * still in it, before the page counts its changes or saves them.
 */
const settleFields = async (): Promise<void> => {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
  const { promise, resolve } = Promise.withResolvers<null>();
  setTimeout(resolve, 0, null);
  await promise;
};

interface ReadActionsProps extends RecordActionsOptions {
  label: string;
}

const ReadActions = ({ label, ...options }: ReadActionsProps) => (
  <ActionBar actions={useRecordActions(options)} label={label} />
);

interface EditActionsProps {
  label: string;
  section: ListSection;
  id: string;
  /** Rows the draft adds, changes or removes, plus changed fields. */
  changes: number;
  fields: FieldDraft | undefined;
}

/**
 * The edit state of a record page. While it is mounted, everything the
 * page writes is a draft (`beginDraft`): Save (Cmd/Ctrl+S) stores it in
 * one undoable step, Cancel (Escape) drops it, and leaving with changes
 * asks first. Save is never disabled: without changes it just leads back.
 */
const EditActions = ({
  label,
  section,
  id,
  changes,
  fields,
}: EditActionsProps) => {
  const { t } = useTranslation("registers");
  const [saving, setSaving] = useState(false);
  // Set once the draft is stored or dropped, so the guard lets the page go.
  const leaving = useRef(false);
  // Before the first paint and before any child can write: what follows
  // is a draft. The stored tree is untouched until `saveDraft`.
  useLayoutEffect(() => {
    beginDraft();
    return endDraft;
  }, []);
  const latest = useRef({ changes, fields });
  useLayoutEffect(() => {
    latest.current = { changes, fields };
  });
  const leave = () => {
    leaving.current = true;
    leaveTo(recordRoute(section, id), { force: true });
  };
  const save = async () => {
    if (saving) {
      return;
    }
    await settleFields();
    const now = latest.current;
    if (now.fields?.problem) {
      toast.error(now.fields.problem);
      return;
    }
    if (now.changes === 0) {
      leave();
      return;
    }
    setSaving(true);
    const stored = await run(async () => {
      await saveDraft(now.fields?.write);
      return true;
    });
    setSaving(false);
    if (stored) {
      toast.success(t("common:feedback.saved"));
      leave();
    }
  };
  const confirmLeave = async (): Promise<boolean> => {
    if (leaving.current) {
      return true;
    }
    await settleFields();
    return latest.current.changes === 0 || (await confirmDiscard());
  };
  const cancel = async () => {
    if (await confirmLeave()) {
      leave();
    }
  };
  useEditGuards({
    confirmLeave,
    dirty: changes > 0,
    onCancel: () => {
      void cancel();
    },
    onSave: () => {
      void save();
    },
  });
  const actions: PageAction[] = [
    {
      icon: XIcon,
      id: "cancel",
      label: t("common:actions.cancel"),
      priority: "plain",
      run: () => {
        void cancel();
      },
    },
    {
      disabled: saving,
      icon: CheckIcon,
      id: "save",
      label: t("common:actions.save"),
      priority: "primary",
      run: () => {
        void save();
      },
    },
  ];
  return <ActionBar actions={actions} label={label} />;
};

interface RecordPageProps extends RecordActionsOptions {
  /** The record's name, as the header shows it. */
  title: string;
  crumb: ReactNode;
  /** A quiet fact after the title, while reading. */
  subtitle?: ReactNode;
  /** Whether the page is in its edit state (`…/edit`). */
  editing: boolean;
  /** The fields of the edit state, see `FieldDraft`. */
  fields?: FieldDraft;
  /**
   * `head`: one column, what the record is known by leads it. `side`: what
   * the record is known by (`core`: a scan, a picture) is tall and stays
   * beside the column while that scrolls.
   */
  layout?: "head" | "side";
  core?: ReactNode;
  children: ReactNode;
}

/**
 * The page of one record, for reading and for editing: one place in two
 * states. Both share the frame, the order and the columns; in the edit
 * state values become fields and the header trades paging and Edit for
 * Cancel and Save. Whether the page is being edited is known to everything
 * inside through `useEditing`.
 */
export const RecordPage = ({
  title,
  crumb,
  subtitle,
  editing,
  fields,
  layout = "head",
  core,
  children,
  ...read
}: RecordPageProps) => {
  const { t } = useTranslation("registers");
  const diff = useDraftDiff();
  const changes = diff.size + (fields?.changes ?? 0);
  const status =
    changes === 0
      ? t("record.noChanges")
      : t("record.changes", { count: changes });
  return (
    <EditingContext value={editing}>
      <Page
        actions={
          editing ? (
            <EditActions
              changes={changes}
              fields={fields}
              id={read.id}
              label={title}
              section={read.section}
            />
          ) : (
            <ReadActions {...read} label={title} />
          )
        }
        breadcrumb={crumb}
        subtitle={editing ? status : subtitle}
        title={title}
        variant="flush"
      >
        <div
          className={`tilia-scroll absolute inset-0 ${layout === "side" ? "xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(24rem,36rem)] xl:overflow-hidden" : ""}`}
          data-layout={layout}
          data-mode={editing ? "edit" : "read"}
          data-slot="record-body"
        >
          {layout === "side" ? (
            <div
              className="relative max-xl:h-[min(62vh,100vw)] max-xl:min-h-72 xl:min-h-0"
              data-slot="record-core"
            >
              {core}
            </div>
          ) : null}
          <div
            className={
              layout === "side"
                ? "tilia-scroll xl:min-h-0"
                : "mx-auto w-full max-w-5xl"
            }
          >
            <div
              className="@container flex flex-col px-4 py-8 md:px-8 md:py-10"
              data-slot="record-column"
            >
              {children}
            </div>
          </div>
        </div>
      </Page>
    </EditingContext>
  );
};

/*
 * Between reading and editing a page stays where it is, but its blocks
 * change their height. Each block is one piece of the transition: it
 * glides to its new place while its content cross-fades, a block that only
 * one state has fades in or out (docs/adr/009). Other updates of the page,
 * a keystroke or a save, carry no navigation type and do not animate.
 */
const BLOCK_MOVES = {
  default: "none",
  "nav-back": "record-block",
  "nav-forward": "record-block",
} as const;

/**
 * A block of a record page that is the same thing in both states, e.g.
 * the head with the portrait. The child is the block's own element, and
 * the block stands directly among the page's other blocks.
 */
export const RecordBlock = ({ children }: { children: ReactNode }) => (
  <ViewTransition
    default="none"
    enter={BLOCK_MOVES}
    exit={BLOCK_MOVES}
    update={BLOCK_MOVES}
  >
    {children}
  </ViewTransition>
);

interface RecordSectionProps {
  title: string;
  /** How many entries the section lists, as a quiet number after the title. */
  count?: number;
  /** One quiet line under the title, e.g. where the entries come from. */
  origin?: ReactNode;
  /**
   * The section shows what belongs to other records. It stays visible in
   * the edit state, steps back and says with `note` where it is changed.
   */
  foreign?: boolean;
  note?: ReactNode;
  children: ReactNode;
}

/**
 * A titled block of a record page, the same in both states: the heading
 * in a rail on the left (above, where the column is narrow), the content
 * beside it. The heading stays in sight while its block scrolls by.
 */
export const RecordSection = ({
  title,
  count,
  origin,
  foreign = false,
  note,
  children,
}: RecordSectionProps) => {
  const id = useId();
  const editing = useEditing();
  return (
    <RecordBlock>
      <section
        aria-labelledby={id}
        className="grid gap-x-8 gap-y-3 py-6 @3xl:grid-cols-[9.5rem_minmax(0,1fr)]"
        data-foreign={foreign ? "" : undefined}
        data-slot="record-section"
      >
        <div className="flex min-w-0 flex-col gap-0.5 self-start @3xl:sticky @3xl:top-5">
          <h2 className="font-display text-lg leading-7 font-semibold tracking-tight">
            <span id={id}>{title}</span>
            {count === undefined ? null : (
              <>
                {" "}
                <span className="text-muted-foreground ms-0.5 text-sm font-normal tabular-nums">
                  {count}
                </span>
              </>
            )}
          </h2>
          {origin ? (
            <p className="text-muted-foreground m-0 text-xs">{origin}</p>
          ) : null}
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <div
            className="flex min-w-0 flex-col gap-3"
            data-slot="record-content"
          >
            {children}
          </div>
          {foreign && editing && note ? (
            <p className="text-muted-foreground m-0 text-xs">{note}</p>
          ) : null}
        </div>
      </section>
    </RecordBlock>
  );
};
