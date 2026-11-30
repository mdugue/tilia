import { Dialog, DialogBackdrop, DialogContent } from "@ui-sdk/react/dialog";

import type { CitationDefaults } from "./citation-draft";
import { CitationForm } from "./citation-form";

export interface CitationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this citation; without it a new one is created. */
  citationId?: string;
  /** Source and linked records of a new citation. */
  defaults?: CitationDefaults;
}

/**
 * Creates or edits one finding in a source — page, quality, transcription —
 * and the records it is evidence for.
 */
export const CitationDialog = ({
  open,
  onOpenChange,
  citationId,
  defaults,
}: CitationDialogProps) => (
  <Dialog onOpenChange={onOpenChange} open={open}>
    <DialogBackdrop />
    <DialogContent data-size="wide">
      {open ? (
        <CitationForm
          citationId={citationId}
          defaults={defaults}
          key={citationId ?? "new"}
          onDone={() => {
            onOpenChange(false);
          }}
        />
      ) : null}
    </DialogContent>
  </Dialog>
);
