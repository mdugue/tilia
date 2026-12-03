import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@ui-sdk/react/alert-dialog";

import { askInPage } from "../lib/confirm";
import type { AskedQuestion } from "../lib/confirm";

/**
 * The question `confirm` asks in the browser. Cancel is the quiet button
 * and the one the dialog starts on; the answer that goes on is filled, in
 * red where it deletes or discards something.
 */
export const ConfirmDialog = () => (
  <AlertDialog controller={askInPage.controller}>
    <AlertDialogBackdrop />
    <AlertDialogContent<AskedQuestion>>
      {({ payload }) => (
        <>
          <AlertDialogTitle>{payload?.title}</AlertDialogTitle>
          {payload?.description ? (
            <AlertDialogDescription>
              {payload.description}
            </AlertDialogDescription>
          ) : null}
          <div className="flex justify-end gap-2" data-slot="form-actions">
            <AlertDialogClose>{payload?.cancelLabel}</AlertDialogClose>
            <AlertDialogClose
              data-tone={payload?.destructive ? "destructive" : undefined}
              data-variant="solid"
              value="confirm"
            >
              {payload?.confirmLabel}
            </AlertDialogClose>
          </div>
        </>
      )}
    </AlertDialogContent>
  </AlertDialog>
);
