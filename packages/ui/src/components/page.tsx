import type { ReactNode } from "react";

import { HistoryButtons } from "./history-buttons";

interface PageProps {
  title: string;
  /** Trail before the title, e.g. a link back to the list this came from. */
  breadcrumb?: ReactNode;
  /** Short line under the title, e.g. a count. */
  subtitle?: ReactNode;
  /** Buttons on the right of the header. */
  actions?: ReactNode;
  /** Filters / search row under the header. */
  toolbar?: ReactNode;
  /** `flush` removes the padding, for canvases and full-height tables. */
  variant?: "padded" | "flush";
  children: ReactNode;
}

/** Standard frame of a view: sticky header, optional toolbar, scroll body. */
export const Page = ({
  title,
  breadcrumb,
  subtitle,
  actions,
  toolbar,
  variant = "padded",
  children,
}: PageProps) => (
  <section className="flex h-full min-h-0 flex-col" aria-label={title}>
    <header
      className="border-border flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b px-3 py-3 md:px-5"
      data-drag-region
      data-slot="page-header"
    >
      <HistoryButtons />
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-1.5">
          {breadcrumb}
          <h1 className="min-w-0 truncate text-xl leading-tight font-semibold text-nowrap!">
            {title}
          </h1>
        </div>
        {subtitle ? (
          <p className="text-muted-foreground truncate text-xs">{subtitle}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      ) : null}
    </header>
    {toolbar ? (
      <div className="border-border flex shrink-0 flex-wrap items-center gap-2 border-b px-4 py-2.5 md:px-8">
        {toolbar}
      </div>
    ) : null}
    <div
      className={
        variant === "flush"
          ? "relative min-h-0 flex-1"
          : "tilia-scroll min-h-0 flex-1 px-4 py-5 md:px-8 md:py-8"
      }
    >
      {children}
    </div>
  </section>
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
        className="bg-muted text-muted-foreground mb-1 flex size-16 items-center justify-center rounded-full [&_svg]:size-7"
      >
        {icon}
      </div>
    ) : null}
    <p className="font-display text-lg font-semibold">{title}</p>
    {description ? (
      <p className="text-muted-foreground text-sm leading-relaxed">
        {description}
      </p>
    ) : null}
    {action ? <div className="mt-2">{action}</div> : null}
  </div>
);

interface SectionProps {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}

/** A titled block inside a page or detail panel. */
export const Section = ({ title, actions, children }: SectionProps) => (
  <section className="flex flex-col gap-3">
    <div className="flex items-center gap-2">
      <h2 className="flex-1 text-base font-semibold">{title}</h2>
      {actions}
    </div>
    {children}
  </section>
);
