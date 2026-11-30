import type { ReactNode } from "react";

interface PageProps {
  title: string;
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
  subtitle,
  actions,
  toolbar,
  variant = "padded",
  children,
}: PageProps) => (
  <section className="flex h-full min-h-0 flex-col" aria-label={title}>
    <header
      className="border-border flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-3 md:px-6"
      data-drag-region
      data-slot="page-header"
    >
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-base font-semibold tracking-tight">
          {title}
        </h1>
        {subtitle ? (
          <p className="text-muted-foreground truncate text-xs">{subtitle}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      ) : null}
    </header>
    {toolbar ? (
      <div className="border-border flex shrink-0 flex-wrap items-center gap-2 border-b px-4 py-2 md:px-6">
        {toolbar}
      </div>
    ) : null}
    <div
      className={
        variant === "flush"
          ? "relative min-h-0 flex-1"
          : "tilia-scroll min-h-0 flex-1 px-4 py-4 md:px-6 md:py-5"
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
  <div className="mx-auto flex max-w-sm flex-col items-center gap-3 px-4 py-12 text-center">
    {icon ? (
      <div className="text-muted-foreground [&_svg]:size-8" aria-hidden="true">
        {icon}
      </div>
    ) : null}
    <p className="font-medium">{title}</p>
    {description ? (
      <p className="text-muted-foreground text-sm">{description}</p>
    ) : null}
    {action}
  </div>
);

interface SectionProps {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}

/** A titled block inside a page or detail panel. */
export const Section = ({ title, actions, children }: SectionProps) => (
  <section className="flex flex-col gap-2">
    <div className="flex items-center gap-2">
      <h2 className="text-muted-foreground flex-1 text-xs font-semibold tracking-wide uppercase">
        {title}
      </h2>
      {actions}
    </div>
    {children}
  </section>
);
