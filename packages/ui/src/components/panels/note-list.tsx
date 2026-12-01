import { addNote, researchNotes, targetKey } from "@tilia/core";
import type { ResearchNote, Tx } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { Textarea } from "@ui-sdk/react/textarea";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { useEffect, useEffectEvent, useMemo, useState } from "react";

import { useLocale, useTranslation } from "../../i18n";
import { confirm } from "../../lib/confirm";
import { formatDay } from "../../lib/format-day";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";
import { createNoteSaver } from "./note-saver";
import type { Target } from "./target-label";

/** Writes one change; resolves to true once it is stored. */
const store = async (change: (tx: Tx) => void): Promise<boolean> =>
  (await run(async () => {
    await mutate(change);
    return true;
  })) === true;

/**
 * Hands over what is still in a field when it goes away (Done, Escape, a
 * link), so text is never lost on a page that says it stores at once.
 */
const useSaveOnLeave = (save: () => Promise<void>) => {
  const leave = useEffectEvent(() => {
    void save();
  });
  useEffect(
    () => () => {
      leave();
    },
    []
  );
};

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
  const saver = useMemo(
    () =>
      createNoteSaver(
        async (next) =>
          await store((tx) => {
            tx.update(researchNotes, note.id, { body: next });
          })
      ),
    [note.id]
  );

  const save = async () => {
    if (body.trim() === "") {
      setBody(note.body);
      return;
    }
    if (dirty) {
      await saver.save(body);
    }
  };
  useSaveOnLeave(save);

  const remove = async () => {
    const agreed = await confirm({
      destructive: true,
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
          saver.edited();
          setBody(next);
        }}
        rows={2}
        value={body}
      />
      <div className="flex items-center gap-2 py-0.5 ps-3 pe-1">
        <span className="text-muted-foreground flex-1 text-xs">
          {dirty
            ? t("panels.notes.unsaved")
            : formatDay(note.updatedAt, locale)}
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
        {formatDay(note.updatedAt, locale)}
      </span>
    </li>
  );
};

const AddNote = ({ target }: { target: Target }) => {
  const { t } = useTranslation("persons");
  const [body, setBody] = useState("");
  const saver = useMemo(
    () =>
      createNoteSaver(
        async (next) =>
          await store((tx) => {
            addNote(tx, { id: target.id, kind: target.kind }, next);
          })
      ),
    [target.id, target.kind]
  );
  const submit = async () => {
    const stored = body.trim();
    if (await saver.save(body)) {
      // Leave alone what was typed while the note was being stored.
      setBody((current) => (current.trim() === stored ? "" : current));
    }
  };
  useSaveOnLeave(submit);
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
        onBlur={() => {
          void submit();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            void submit();
          }
        }}
        onValueChange={(next: string) => {
          saver.edited();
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

/**
 * Research notes on one record: edited in place and stored as soon as a
 * field is left, the field for a new note included.
 */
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
      <AddNote key={targetKey(target.kind, target.id)} target={target} />
    </div>
  );
};
