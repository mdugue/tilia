import { addNote, researchNotes, targetKey } from "@tilia/core";
import type { ResearchNote } from "@tilia/core";
import { confirm } from "@ui-sdk/react/alert-dialog";
import { Button } from "@ui-sdk/react/button";
import { Textarea } from "@ui-sdk/react/textarea";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

import { useLocale, useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";
import type { Target } from "./target-label";

const NoteItem = ({ note }: { note: ResearchNote }) => {
  const { t } = useTranslation("persons");
  const locale = useLocale();
  const [body, setBody] = useState(note.body);
  const [synced, setSynced] = useState(note.body);
  // Follow outside changes such as undo.
  if (note.body !== synced) {
    setSynced(note.body);
    setBody(note.body);
  }
  const dirty = body.trim() !== note.body.trim();

  const save = async () => {
    const next = body.trim();
    if (next === "") {
      setBody(note.body);
      return;
    }
    if (dirty) {
      await run(async () => {
        await mutate((tx) => {
          tx.update(researchNotes, note.id, { body: next });
        });
      });
    }
  };

  const remove = async () => {
    const agreed = await confirm({
      confirmLabel: t("common:actions.delete"),
      description: t("panels.notes.deleteDescription"),
      title: t("panels.notes.deleteTitle"),
    });
    if (agreed) {
      await run(async () => {
        await mutate((tx) => {
          tx.remove(researchNotes, note.id);
        });
      });
    }
  };

  return (
    <li className="border-border bg-elevated flex flex-col rounded-lg border">
      <Textarea
        aria-label={t("panels.notes.body")}
        autoResize
        className="w-full border-none bg-transparent shadow-none"
        onBlur={() => {
          void save();
        }}
        onValueChange={(next: string) => {
          setBody(next);
        }}
        rows={2}
        value={body}
      />
      <div className="flex items-center gap-2 py-0.5 ps-3 pe-1">
        <span className="text-muted-foreground flex-1 text-xs">
          {dirty
            ? t("panels.notes.unsaved")
            : new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
                note.updatedAt
              )}
        </span>
        {dirty ? (
          <Button
            data-variant="ghost"
            onClick={() => {
              void save();
            }}
          >
            {t("common:actions.save")}
          </Button>
        ) : null}
        <Button
          aria-label={t("panels.notes.delete")}
          data-variant="ghost"
          onClick={() => {
            void remove();
          }}
        >
          <Trash2Icon aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
};

/** A note for reading. */
const NoteText = ({ note }: { note: ResearchNote }) => {
  const locale = useLocale();
  return (
    <li className="flex flex-col gap-1">
      <p className="text-sm whitespace-pre-wrap">{note.body}</p>
      <span className="text-muted-foreground text-xs">
        {new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
          note.updatedAt
        )}
      </span>
    </li>
  );
};

const AddNote = ({ target }: { target: Target }) => {
  const { t } = useTranslation("persons");
  const [body, setBody] = useState("");
  const submit = async () => {
    const next = body.trim();
    if (next === "") {
      return;
    }
    const added = await run(
      async () =>
        await mutate((tx) =>
          addNote(tx, { id: target.id, kind: target.kind }, next)
        )
    );
    if (added) {
      setBody("");
    }
  };
  return (
    <form
      className="flex flex-col gap-1.5"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <Textarea
        aria-label={t("panels.notes.new")}
        autoResize
        className="w-full"
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            void submit();
          }
        }}
        onValueChange={(next: string) => {
          setBody(next);
        }}
        placeholder={t("panels.notes.placeholder")}
        rows={2}
        value={body}
      />
      <div>
        <Button
          data-variant="ghost"
          disabled={body.trim() === ""}
          type="submit"
        >
          <PlusIcon aria-hidden="true" />
          {t("panels.notes.add")}
        </Button>
      </div>
    </form>
  );
};

interface NoteListProps {
  target: Target;
  /** Show the notes as text, without editing. */
  readOnly?: boolean;
}

/** Research notes on one record: edited in place, saved on blur. */
export const NoteList = ({ target, readOnly = false }: NoteListProps) => {
  const snapshot = useSnapshot();
  const notes =
    snapshot.notesByTarget.get(targetKey(target.kind, target.id)) ?? [];
  if (readOnly) {
    return notes.length === 0 ? null : (
      <ul className="flex flex-col gap-4">
        {notes.map((note) => (
          <NoteText key={note.id} note={note} />
        ))}
      </ul>
    );
  }
  return (
    <div className="flex flex-col gap-1.5">
      {notes.length > 0 ? (
        <ul className="flex flex-col gap-1.5">
          {notes.map((note) => (
            <NoteItem key={note.id} note={note} />
          ))}
        </ul>
      ) : null}
      <AddNote target={target} />
    </div>
  );
};
