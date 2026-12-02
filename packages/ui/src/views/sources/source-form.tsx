import { sources } from "@tilia/core";
import type { Source, SourceType, Tx } from "@tilia/core";

import { useDraft } from "../../components/edit-page";
import type { DraftState } from "../../components/edit-page";
import { useSnapshot } from "../../state/app";
import { RepositoryDialog } from "./repository-dialog";

export const NO_REPOSITORY = "";

export type SourceTextKey =
  | "title"
  | "abbreviation"
  | "author"
  | "publication"
  | "callNumber"
  | "text"
  | "note";

export type SourceDraft = Record<SourceTextKey, string> & {
  type: SourceType;
  repositoryId: string;
};

const draftOf = (source: Source): SourceDraft => ({
  abbreviation: source.abbreviation ?? "",
  author: source.author ?? "",
  callNumber: source.callNumber ?? "",
  note: source.note ?? "",
  publication: source.publication ?? "",
  repositoryId: source.repositoryId ?? NO_REPOSITORY,
  text: source.text ?? "",
  title: source.title,
  type: source.type,
});

const valuesOf = (draft: SourceDraft) => ({
  abbreviation: draft.abbreviation.trim() || null,
  author: draft.author.trim() || null,
  callNumber: draft.callNumber.trim() || null,
  note: draft.note.trim() || null,
  publication: draft.publication.trim() || null,
  repositoryId: draft.repositoryId || null,
  text: draft.text.trim() || null,
  title: draft.title.trim(),
  type: draft.type,
});

const SOURCE_DRAFT = {
  draftOf,
  write: (tx: Tx, source: Source, draft: SourceDraft) => {
    tx.update(sources, source.id, valuesOf(draft));
  },
};

/** The fields of a source while its page is being edited. */
export const useSourceDraft = (
  source: Source,
  editing: boolean
): DraftState<SourceDraft> => useDraft(source, SOURCE_DRAFT, editing);

/** `undefined` = closed, `null` = a new archive, otherwise the one to edit. */
export type ArchiveRequest = string | null | undefined;

interface ArchiveDialogProps extends Pick<
  DraftState<SourceDraft>,
  "draft" | "patch"
> {
  archive: ArchiveRequest;
  onClose: () => void;
}

/**
 * The archive dialog of the source page. An archive is a record of its
 * own; what the dialog takes over joins the page's draft, and the source
 * follows it in its own field.
 */
export const SourceArchiveDialog = ({
  archive,
  draft,
  patch,
  onClose,
}: ArchiveDialogProps) => {
  const snapshot = useSnapshot();
  return (
    <RepositoryDialog
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      onDeleted={(repositoryId) => {
        if (draft.repositoryId === repositoryId) {
          patch({ repositoryId: NO_REPOSITORY });
        }
      }}
      onSaved={(repositoryId) => {
        patch({ repositoryId });
      }}
      open={archive !== undefined}
      repository={archive ? (snapshot.repositories.get(archive) ?? null) : null}
    />
  );
};
