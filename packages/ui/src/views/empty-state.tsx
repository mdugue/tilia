import type { ReactNode } from "react";

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

/** The empty page of a prototype view: an icon, what is missing, a way on. */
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
