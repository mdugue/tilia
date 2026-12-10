import { ViewTransition } from "react";
import type { ReactNode } from "react";

import type { GlossaryTerm } from "../lib/glossary";
import { HistoryButtons } from "./history-buttons";
import { PhoneMenuButton, PhoneSearchButton } from "./phone-nav";
import { TermHint } from "./term-hint";

interface PageProps {
  title: string;
  /** Trail before the title, e.g. a link back to the list this came from. */
  breadcrumb?: ReactNode;
  /** Quiet fact after the title, e.g. a count. */
  subtitle?: ReactNode;
  /** A control that belongs to the title, e.g. whose tree this is. */
  lead?: ReactNode;
  /** Buttons on the right of the header. */
  actions?: ReactNode;
  /** Filters / search row under the header. */
  toolbar?: ReactNode;
  /**
   * On a phone, where title and actions do not fit one line, the actions
   * move to a line of their own instead of squeezing the lead to nothing.
   */
  stack?: boolean;
  /** `flush` removes the padding, for canvases and full-height tables. */
  variant?: "padded" | "flush";
  children: ReactNode;
}

/*
 * A page that stays while its route changes (a record between reading and
 * editing) trades the content of its header the way two pages do.
 */
const HEADER_UPDATES = {
  default: "none",
  "nav-back": "chrome",
  "nav-forward": "chrome",
} as const;

/** Standard frame of a view: one compact header, optional toolbar, body. */
export const Page = ({
  title,
  breadcrumb,
  subtitle,
  lead,
  actions,
  toolbar,
  stack = false,
  variant = "padded",
  children,
}: PageProps) => {
  // A page reached from another one has its back arrow where the menu goes.
  const reachedFromNav = !breadcrumb;
  return (
    <section className="flex h-full min-h-0 flex-col" aria-label={title}>
      <ViewTransition
        default="none"
        name="page-header"
        share="chrome"
        update={HEADER_UPDATES}
      >
        <header
          className="border-border flex min-h-12 shrink-0 flex-wrap items-center gap-x-2 gap-y-1.5 border-b px-2 py-1.5 max-md:pt-[max(0.375rem,env(safe-area-inset-top))] md:px-3 md:py-2"
          data-drag-region
          data-slot="page-header"
        >
          <HistoryButtons />
          {reachedFromNav ? <PhoneMenuButton /> : null}
          <div
            className={`flex min-w-0 items-center gap-2 ps-1 ${stack ? "flex-1 max-md:flex-auto" : "flex-1"}`}
          >
            {breadcrumb}
            <div className="flex min-w-0 flex-col md:flex-row md:items-center md:gap-2">
              <h1
                className={`min-w-0 truncate text-[0.9375rem] leading-tight font-semibold tracking-tight ${lead ? "max-md:sr-only" : ""}`}
              >
                {title}
              </h1>
              {subtitle ? (
                <p className="text-muted-foreground m-0 min-w-0 truncate text-xs tabular-nums md:shrink-[2]">
                  {subtitle}
                </p>
              ) : null}
            </div>
            {lead}
          </div>
          <div
            className="ms-auto flex shrink-0 items-center gap-1.5 empty:hidden"
            data-no-drag
          >
            {reachedFromNav && !lead ? <PhoneSearchButton /> : null}
            {actions}
          </div>
        </header>
      </ViewTransition>
      {toolbar ? (
        <div className="border-border flex shrink-0 flex-wrap items-center gap-1.5 border-b px-3 py-1.5 md:px-4 md:py-2">
          {toolbar}
        </div>
      ) : null}
      <div
        className={
          variant === "flush"
            ? "relative min-h-0 flex-1"
            : "urahn-scroll urahn-page min-h-0 flex-1 px-4 pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:px-8 md:py-8"
        }
        data-slot="page-body"
      >
        {children}
      </div>
    </section>
  );
};

/**
 * The words of a button in the header: on a phone only its icon shows, the
 * words stay for screen readers. The same button elsewhere keeps them.
 */
export const ActionLabel = ({ children }: { children: ReactNode }) => (
  <span className="max-md:in-data-[slot=page-header]:sr-only">{children}</span>
);

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export const EmptyState = ({
  icon,
  title,
  description,
  action,
}: EmptyStateProps) => (
  <div className="mx-auto flex max-w-sm flex-col items-center gap-3 px-4 py-16 text-center">
    {icon ? (
      <div
        aria-hidden="true"
        className="bg-control text-muted-foreground mb-1 flex size-12 items-center justify-center rounded-full [&_svg]:size-5 [&_svg]:stroke-[1.75]"
      >
        {icon}
      </div>
    ) : null}
    <p className="font-display text-xl">{title}</p>
    {description ? (
      <p className="text-muted-foreground leading-relaxed">{description}</p>
    ) : null}
    {action ? <div className="mt-2">{action}</div> : null}
  </div>
);

interface SectionProps {
  title: string;
  /** A word of genealogy the title is: its "i" explains it (`TermHint`). */
  term?: GlossaryTerm;
  actions?: ReactNode;
  children: ReactNode;
}

/** A titled block inside a page or detail panel. */
export const Section = ({ title, term, actions, children }: SectionProps) => (
  <section className="flex flex-col gap-3">
    <div className="flex items-center gap-2">
      <h2 className="text-muted-foreground flex-1 text-xs font-medium tracking-wide uppercase">
        {title}
        {term ? <TermHint term={term} /> : null}
      </h2>
      {actions}
    </div>
    {children}
  </section>
);
