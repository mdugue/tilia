import type { ReactNode } from "react";

interface DetailSectionProps {
  title: string;
  children: ReactNode;
}

/** A titled block of the person page; the title carries the display face. */
export const DetailSection = ({ title, children }: DetailSectionProps) => (
  <section className="flex flex-col gap-3">
    <h2 className="font-display text-lg leading-tight font-semibold tracking-tight">
      {title}
    </h2>
    {children}
  </section>
);

/** A friendly placeholder where a section has nothing to show yet. */
export const EmptyNote = ({ children }: { children: ReactNode }) => (
  <p className="text-muted-foreground text-sm text-pretty">{children}</p>
);
