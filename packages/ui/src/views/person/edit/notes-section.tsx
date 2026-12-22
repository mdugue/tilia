import { Button } from "@ui-sdk/react/button";
import { Textarea } from "@ui-sdk/react/textarea";
import { targetKey, uuidv7 } from "@urahn/core";
import { PlusIcon, Undo2Icon, XIcon } from "lucide-react";

import { FormSection } from "../../../components/form-section";
import { IconButton } from "../../../components/icon-button";
import { useTranslation } from "../../../i18n";
import { useSnapshot } from "../../../state/app";
import type { SectionProps } from "./identity-section";

interface NoteFieldProps {
  body: string;
  removed: boolean;
  autoFocus?: boolean;
  onChange: (body: string) => void;
  onToggle: () => void;
}

const NoteField = ({
  body,
  removed,
  autoFocus,
  onChange,
  onToggle,
}: NoteFieldProps) => {
  const { t } = useTranslation("persons");
  return (
    <li className="flex items-start gap-2">
      {removed ? (
        <p className="text-muted-foreground min-w-0 flex-1 py-1.5 text-sm">
          {t("edit.notes.staged")}
        </p>
      ) : (
        <Textarea
          aria-label={t("panels.notes.body")}
          autoFocus={autoFocus}
          autoResize
          className="min-w-0 flex-1"
          onValueChange={(next: string) => {
            onChange(next);
          }}
          placeholder={t("panels.notes.placeholder")}
          rows={2}
          value={body}
        />
      )}
      <IconButton
        label={t(removed ? "edit.notes.restore" : "edit.notes.remove")}
        className="max-md:size-11"
        onClick={onToggle}
      >
        {removed ? (
          <Undo2Icon aria-hidden="true" />
        ) : (
          <XIcon aria-hidden="true" />
        )}
      </IconButton>
    </li>
  );
};

interface NotesSectionProps extends SectionProps {
  /** `null` while the person is being created. */
  personId: string | null;
}

/** Research notes as plain text fields; all of it is saved with the page. */
export const NotesSection = ({ personId, draft, patch }: NotesSectionProps) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const notes = personId
    ? (snapshot.notesByTarget.get(targetKey("person", personId)) ?? [])
    : [];
  return (
    <FormSection hint={t("edit.notes.hint")} title={t("edit.notes.title")}>
      {notes.length + draft.addedNotes.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {notes.map((note) => (
            <NoteField
              body={draft.noteBodies[note.id] ?? note.body}
              key={note.id}
              onChange={(body) => {
                patch({ noteBodies: { ...draft.noteBodies, [note.id]: body } });
              }}
              onToggle={() => {
                patch({
                  removedNotes: draft.removedNotes.includes(note.id)
                    ? draft.removedNotes.filter((id) => id !== note.id)
                    : [...draft.removedNotes, note.id],
                });
              }}
              removed={draft.removedNotes.includes(note.id)}
            />
          ))}
          {draft.addedNotes.map((entry) => (
            <NoteField
              autoFocus
              body={entry.body}
              key={entry.key}
              onChange={(body) => {
                patch({
                  addedNotes: draft.addedNotes.map((added) =>
                    added.key === entry.key ? { ...added, body } : added
                  ),
                });
              }}
              onToggle={() => {
                patch({
                  addedNotes: draft.addedNotes.filter(
                    (added) => added.key !== entry.key
                  ),
                });
              }}
              removed={false}
            />
          ))}
        </ul>
      ) : null}
      <div className="-ms-2">
        <Button
          data-variant="ghost"
          onClick={() => {
            patch({
              addedNotes: [...draft.addedNotes, { body: "", key: uuidv7() }],
            });
          }}
        >
          <PlusIcon aria-hidden="true" />
          {t("panels.notes.add")}
        </Button>
      </div>
    </FormSection>
  );
};
