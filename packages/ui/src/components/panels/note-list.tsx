import { addNote, researchNotes, targetKey } from "@tilia/core";
import type { ResearchNote, Tx } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { Textarea } from "@ui-sdk/react/textarea";
import { useEffect, useEffectEvent, useMemo, useState } from "react";

import { useLocale, useTranslation } from "../../i18n";
import { formatDay } from "../../lib/format-day";
import { change } from "../../lib/run";
import { useSnapshot } from "../../state/app";
import { GoneRow, useGone, useRowState } from "../record-field";
import { createNoteSaver } from "./note-saver";
import type { Target } from "./target-label";

/** Writes one change; resolves to true once the draft holds it. */
const store = async (build: (tx: Tx) => void): Promise<boolean> =>
  (await change((tx) => {
    build(tx);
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
  const state = useRowState(note.id);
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

  // The removed note stays in sight, struck through, until the page saves.
  const remove = async () => {
    await change((tx) => {
      tx.remove(researchNotes, note.id);
    });
  };

  return (
    <li className="flex flex-col" data-row={state}>
      <Textarea
        aria-label={t("panels.notes.body")}
        autoResize
        className="record-value"
        data-changed={dirty ? "" : undefined}
        data-look="prose"
        onBlur={() => {
          void save();
        }}
        onValueChange={(next: string) => {
          saver.edited();
          setBody(next);
        }}
        rows={1}
        value={body}
      />
      <div className="flex min-h-(--tilia-control-height) items-center gap-2">
        <span className="text-muted-foreground flex-1 text-xs">
          {formatDay(note.updatedAt, locale)}
        </span>
        <Button
          aria-label={t("panels.notes.delete")}
          data-variant="ghost"
          onClick={() => {
            void remove();
          }}
        >
          {t("common:actions.remove")}
        </Button>
      </div>
    </li>
  );
};

/** A note for reading, in the box its field has while editing. */
const NoteText = ({ note }: { note: ResearchNote }) => {
  const locale = useLocale();
  return (
    <li className="flex flex-col">
      <p className="record-value m-0" data-look="prose">
        {note.body}
      </p>
      <span className="text-muted-foreground flex min-h-(--tilia-control-height) items-center text-xs">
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
    <Textarea
      aria-label={t("panels.notes.new")}
      autoResize
      className="record-value"
      data-look="prose"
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
      rows={1}
      value={body}
    />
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
  const gone = useGone(
    "notes",
    (row) => row.targetKind === target.kind && row.targetId === target.id
  );
  if (readOnly) {
    return notes.length === 0 ? null : (
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {notes.map((note) => (
          <NoteText key={note.id} note={note} />
        ))}
      </ul>
    );
  }
  return (
    <div className="flex flex-col gap-1">
      {notes.length > 0 || gone.length > 0 ? (
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {notes.map((note) => (
            <NoteItem key={note.id} note={note} />
          ))}
          {gone.map(({ row, restore }) => (
            <GoneRow key={row.id} restore={restore}>
              {row.body}
            </GoneRow>
          ))}
        </ul>
      ) : null}
      <AddNote key={targetKey(target.kind, target.id)} target={target} />
    </div>
  );
};
