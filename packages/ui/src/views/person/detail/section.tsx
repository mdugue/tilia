import type { ReactNode } from "react";

/** A titled block of the person page; the title carries the display face. */
export { RecordSection as DetailSection } from "../../../components/record-page";

/** A friendly placeholder where a section has nothing to show yet. */
export const EmptyNote = ({ children }: { children: ReactNode }) => (
  <p className="text-muted-foreground text-sm text-pretty">{children}</p>
);
