import { Dialog, DialogBackdrop, DialogContent } from "@ui-sdk/react/dialog";

import type { EventDefaults } from "./event-draft";
import { EventForm } from "./event-form";

export interface EventDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this event; without it a new event is created. */
  eventId?: string;
  /** Subject and type of a new event. */
  defaults?: EventDefaults;
}

/**
 * Creates or edits one event with its place, attribute value and the
 * people around it (godparents, witnesses, …). One save is one undo step.
 */
export const EventDialog = ({
  open,
  onOpenChange,
  eventId,
  defaults,
}: EventDialogProps) => (
  <Dialog onOpenChange={onOpenChange} open={open}>
    <DialogBackdrop />
    <DialogContent data-size="wide">
      {open ? (
        <EventForm
          defaults={defaults}
          eventId={eventId}
          key={eventId ?? "new"}
          onDone={() => {
            onOpenChange(false);
          }}
        />
      ) : null}
    </DialogContent>
  </Dialog>
);
