import {
  createDialogController,
  Dialog,
  DialogBackdrop,
  DialogContent,
} from "@ui-sdk/react/dialog";

import { CitationForm } from "./citation-form";

const sharedCitation = createDialogController<readonly string[]>();

/**
 * One finding as evidence for several persons at once, e.g. everybody named
 * in the same church book entry. Opens the usual citation editor with the
 * persons already linked.
 */
export const openCitationFor = (personIds: readonly string[]): void => {
  void sharedCitation.open({ payload: personIds });
};

/** Mounted once in the project shell. */
export const SharedCitationDialog = () => (
  <Dialog controller={sharedCitation}>
    <DialogBackdrop />
    <DialogContent<readonly string[]> data-size="wide">
      {(state) =>
        state.open && state.payload ? (
          <CitationForm
            defaults={{
              targets: state.payload.map((id) => ({ id, kind: "person" })),
            }}
            onDone={() => {
              void sharedCitation.close();
            }}
          />
        ) : null
      }
    </DialogContent>
  </Dialog>
);
