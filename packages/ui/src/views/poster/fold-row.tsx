import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import { ChevronRightIcon } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Choices of a tab that few need, folded under a line that names them and
 * says what is chosen there.
 */
export const Fold = ({
  title,
  summary,
  defaultOpen,
  open,
  onOpen,
  children,
}: {
  title: string;
  /** What is chosen in it, in words or as dots. */
  summary?: ReactNode;
  /** Open to begin with. */
  defaultOpen?: boolean;
  /** Only where something else opens it too. */
  open?: boolean;
  onOpen?: (open: boolean) => void;
  children: ReactNode;
}) => (
  <Collapsible
    defaultOpen={defaultOpen}
    onOpenChange={(next: boolean) => {
      onOpen?.(next);
    }}
    open={open}
  >
    <CollapsibleTrigger className="hover:bg-muted text-foreground -mx-1.5 flex min-h-9 w-[calc(100%+0.75rem)] items-center gap-2 rounded-md px-1.5 text-start text-sm font-medium">
      <ChevronRightIcon
        aria-hidden="true"
        className="urahn-disclosure text-muted-foreground size-4 shrink-0"
      />
      <span className="shrink-0">{title}</span>
      <span className="text-muted-foreground flex min-w-0 flex-1 justify-end font-normal">
        {typeof summary === "string" ? (
          <span className="min-w-0 truncate">{summary}</span>
        ) : (
          summary
        )}
      </span>
    </CollapsibleTrigger>
    <CollapsiblePanel>
      <div className="flex flex-col gap-3 pt-2 pb-1">{children}</div>
    </CollapsiblePanel>
  </Collapsible>
);
