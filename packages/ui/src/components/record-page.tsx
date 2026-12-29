import {
  ArrowLeftIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ListIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";
import { createContext, use, useId, ViewTransition } from "react";
import type { ReactNode } from "react";

import { useLocale, useTranslation } from "../i18n";
import { useCommand } from "../keys/commands";
import { useScrollPlace } from "../lib/scroll-place";
import { useDraftDiff, useSnapshot } from "../state/app";
import {
  defaultOrderOf,
  neighboursOf,
  rememberOrder,
  useLists,
} from "../state/lists";
import {
  formatRoute,
  goUp,
  navigate,
  recordRoute,
  registerRoute,
  useRoute,
} from "../state/router";
import type { ListSection, RecordSectionName } from "../state/router";
import { ActionBar } from "./action-bar";
import type { PageAction } from "./action-bar";
import { useChangesLine, useEditSession } from "./edit-session";
import type { FieldDraft } from "./edit-session";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "./empty";
import { Morph } from "./morph";
import { Page } from "./page";
import { TermHint } from "./term-hint";
import type { Termed } from "./term-hint";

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
  return (
    <Crumb
      href={formatRoute(registerRoute(section))}
      label={t(`${section}:title`)}
    />
  );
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
 * last), then Edit as the one filled button. Their keys come from the
 * catalog (`keys/catalog.ts`): `E` edits, the arrow keys page,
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
      command: "record.previous",
      when: canPageWithArrows,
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
      command: "record.next",
      when: canPageWithArrows,
    },
    ...extra,
    {
      command: "record.delete",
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
      command: "record.edit",
      run: edit,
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
      <Empty>
        <EmptyHeader>
          <EmptyMedia>{icon}</EmptyMedia>
          <EmptyTitle>{t("record.missing")}</EmptyTitle>
        </EmptyHeader>
      </Empty>
    </Page>
  );
};

const EditingContext = createContext(false);

/** Whether the record page around a component is in its edit state. */
export const useEditing = (): boolean => use(EditingContext);

interface ReadActionsProps extends RecordActionsOptions {
  label: string;
}

const ReadActions = ({ label, ...options }: ReadActionsProps) => {
  // Escape leads back to the list, which folds the record into its row.
  useCommand("record.back", goUp, { icon: ListIcon });
  return <ActionBar actions={useRecordActions(options)} label={label} />;
};

interface EditActionsProps {
  label: string;
  section: ListSection;
  id: string;
  /** Rows the draft adds, changes or removes, plus changed fields. */
  changes: number;
  fields: FieldDraft | undefined;
}

/** The edit state of a record page: Cancel and Save of its edit session. */
const EditActions = ({
  label,
  section,
  id,
  changes,
  fields,
}: EditActionsProps) => {
  const actions = useEditSession({
    active: true,
    back: () => recordRoute(section, id),
    changes,
    fields,
    name: label,
  });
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
  const diff = useDraftDiff();
  const changes = diff.size + (fields?.changes ?? 0);
  const status = useChangesLine(changes);
  const bodyRef = useScrollPlace<HTMLDivElement>(read.id);
  const columnRef = useScrollPlace<HTMLDivElement>(read.id, "column");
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
        {/* What the place this record was pressed in grows into. */}
        <Morph
          at={{ hero: true, id: read.id, section: read.section }}
          part="surface"
        >
          <div
            className={`urahn-scroll urahn-page bg-background absolute inset-0 ${layout === "side" ? "xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(24rem,36rem)] xl:overflow-hidden" : ""}`}
            data-layout={layout}
            data-mode={editing ? "edit" : "read"}
            data-slot="record-body"
            ref={bodyRef}
          >
            {layout === "side" ? (
              <div
                className="relative max-xl:h-[min(62svh,100vw)] max-xl:min-h-72 max-md:h-[min(55svh,80vw)] xl:min-h-0"
                data-slot="record-core"
              >
                {core}
              </div>
            ) : null}
            <div
              className={
                layout === "side"
                  ? "urahn-scroll urahn-page xl:min-h-0"
                  : "mx-auto w-full max-w-7xl"
              }
              data-beside=""
              ref={columnRef}
            >
              <div
                className="@container flex flex-col px-4 pt-8 pb-[calc(2rem+env(safe-area-inset-bottom))] md:px-8 md:py-10"
                data-slot="record-column"
              >
                {children}
              </div>
            </div>
          </div>
        </Morph>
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

interface RecordTitleProps {
  section: ListSection;
  id: string;
  children: ReactNode;
}

/**
 * The name that leads a record's page. It is what the name in the small
 * place the page was opened from grows into (`Morph`).
 */
export const RecordTitle = ({ section, id, children }: RecordTitleProps) => (
  <Morph at={{ hero: true, id, section }} part="title">
    <h2 className="m-0 font-[inherit] text-[length:inherit]">{children}</h2>
  </Morph>
);

interface RecordSectionProps extends Termed {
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
  term,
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
        className="grid gap-x-8 gap-y-3 py-6 @3xl:grid-cols-[11rem_minmax(0,1fr)]"
        data-foreign={foreign ? "" : undefined}
        data-slot="record-section"
      >
        <div className="flex min-w-0 flex-col gap-0.5 self-start @3xl:sticky @3xl:top-5">
          <div className="flex items-center">
            <h2 className="font-display text-lg leading-[var(--section-title-line,1.75rem)] font-semibold tracking-tight">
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
            <TermHint term={term} />
          </div>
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
