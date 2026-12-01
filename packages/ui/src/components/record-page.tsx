import { useShortcut } from "@ui-sdk/react/shortcuts";
import {
  ArrowLeftIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";
import type { ReactNode } from "react";

import { useLocale, useTranslation } from "../i18n";
import { useSnapshot } from "../state/app";
import {
  defaultOrderOf,
  neighboursOf,
  rememberOrder,
  useLists,
} from "../state/lists";
import { navigate, recordRoute, useRoute } from "../state/router";
import type { ListSection, RecordSectionName } from "../state/router";
import type { PageAction } from "./action-bar";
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
  /** Actions of this kind of record, shown between the pager and the menu. */
  extra?: readonly PageAction[];
}

/**
 * The actions every record page offers, in the same places: previous and
 * next record, the page's own actions, delete last in the overflow menu,
 * Edit as the one filled button. Also registers their shortcuts: `E`
 * (Cmd/Ctrl+E while typing) edits, the arrow keys page, Cmd/Ctrl+Backspace
 * deletes after asking.
 */
export const useRecordActions = ({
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
      compact: true,
      disabled: previous === null,
      icon: ChevronLeftIcon,
      id: "previous",
      label: t("record.previous"),
      priority: "secondary",
      run: () => {
        open(previous);
      },
      shortcut: "ArrowLeft",
    },
    {
      compact: true,
      disabled: next === null,
      icon: ChevronRightIcon,
      id: "next",
      label: t("record.next"),
      priority: "secondary",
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
      priority: "overflow",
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

interface RecordLayoutProps {
  /** The record itself: what it is and what happened. */
  children: ReactNode;
  /** What hangs on it: related records, evidence, notes. */
  aside?: ReactNode;
}

/**
 * The body of a record page, as on the person page: a reading column and,
 * on a wide screen, a second column beside it that scrolls on its own.
 */
export const RecordLayout = ({ children, aside }: RecordLayoutProps) => (
  <div
    className={`absolute inset-0 [scrollbar-width:thin] overflow-auto ${aside ? "xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(20rem,25rem)] xl:overflow-hidden" : ""}`}
    data-slot="page-scroll"
  >
    <div className="[scrollbar-width:thin] px-4 py-8 md:px-8 md:py-10 xl:min-h-0 xl:overflow-auto">
      <div className="mx-auto flex max-w-3xl flex-col gap-9">{children}</div>
    </div>
    {aside ? (
      <aside className="border-border flex [scrollbar-width:thin] flex-col gap-9 border-t px-4 py-8 md:px-8 md:py-10 xl:min-h-0 xl:overflow-auto xl:border-s xl:border-t-0 xl:px-7">
        {aside}
      </aside>
    ) : null}
  </div>
);

interface RecordHeroProps {
  title: string;
  /** One quiet line under the title: kind, where it belongs. */
  subtitle?: ReactNode;
}

/** The record's name in the display face, as on the person page. */
export const RecordHero = ({ title, subtitle }: RecordHeroProps) => (
  <header className="flex flex-col gap-1.5">
    <h2 className="font-display text-3xl leading-tight font-semibold tracking-tight text-balance break-words md:text-4xl">
      {title}
    </h2>
    {subtitle ? (
      <p className="text-muted-foreground text-sm">{subtitle}</p>
    ) : null}
  </header>
);

interface RecordSectionProps {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}

/** A titled block of a record page. */
export const RecordSection = ({
  title,
  actions,
  children,
}: RecordSectionProps) => (
  <section className="flex flex-col gap-3">
    <div className="flex items-center gap-2">
      <h2 className="font-display flex-1 text-lg leading-tight font-semibold tracking-tight">
        {title}
      </h2>
      {actions}
    </div>
    {children}
  </section>
);

interface FactProps {
  label: string;
  children: ReactNode;
  /** One line, cut off with the whole value as its tooltip. */
  truncate?: boolean;
}

/** A fact with its label, for the read-only pages. Empty values are left out. */
export const Fact = ({ label, children, truncate = false }: FactProps) =>
  children === null || children === undefined || children === "" ? null : (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd
        className={`m-0 text-sm ${truncate ? "truncate" : "break-words whitespace-pre-line"}`}
        title={truncate && typeof children === "string" ? children : undefined}
      >
        {children}
      </dd>
    </div>
  );
