import { useId } from "react";
import type { ReactNode } from "react";

interface FormSectionProps {
  title: string;
  /** Short explanation beside the fields. */
  hint?: ReactNode;
  children: ReactNode;
}

/** One block of the edit page: heading on the left, fields on the right. */
export const FormSection = ({ title, hint, children }: FormSectionProps) => {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className="grid gap-x-8 gap-y-4 py-9 md:grid-cols-[11rem_minmax(0,1fr)]"
    >
      <div className="flex flex-col gap-1">
        <h2
          className="font-display text-lg leading-tight font-semibold tracking-tight"
          id={id}
        >
          {title}
        </h2>
        {hint ? (
          <p className="text-muted-foreground text-xs leading-relaxed text-pretty">
            {hint}
          </p>
        ) : null}
      </div>
      <div className="flex min-w-0 flex-col gap-4">{children}</div>
    </section>
  );
};

/** A small label above a group of rows inside a section. */
export const GroupLabel = ({ children }: { children: ReactNode }) => (
  <h3 className="text-muted-foreground text-xs font-medium">{children}</h3>
);
