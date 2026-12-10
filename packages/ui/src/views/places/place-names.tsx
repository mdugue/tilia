import {
  addPlaceName,
  dateToColumns,
  fromCanonical,
  placeNames,
} from "@urahn/core";
import type { PlaceName } from "@urahn/core";
import { useState } from "react";

import { countChanges } from "../../components/edit-page";
import {
  Add,
  DateValue,
  GoneRow,
  RemoveButton,
  TextValue,
  useGone,
  useRowState,
} from "../../components/record-field";
import { RecordSection, useEditing } from "../../components/record-page";
import type { RowEdits, RowKind } from "../../components/row-edits";
import { useTranslation } from "../../i18n";
import { change } from "../../lib/run";
import { useSnapshot } from "../../state/app";

/** What a further name of a place holds, as the fields of its row. */
export interface NameFields {
  name: string;
  language: string;
  /** The time the name was in use, in canonical notation; `""` for none. */
  date: string;
}

export const nameFieldsOf = (entry: PlaceName): NameFields => ({
  date: entry.dateValue ?? "",
  language: entry.language ?? "",
  name: entry.name,
});

/** The further names of one place as rows that are edited in place. */
export const nameRows = (placeId: string): RowKind<NameFields> => ({
  storedOf: (snapshot, id) => {
    const entry = snapshot.placeNamesByPlace
      .get(placeId)
      ?.find((name) => name.id === id);
    return entry ? nameFieldsOf(entry) : null;
  },
  write: (tx, _snapshot, id, fields) => {
    tx.update(placeNames, id, {
      language: fields.language.trim() || null,
      name: fields.name.trim(),
      ...dateToColumns(fields.date ? fromCanonical(fields.date) : null),
    });
  },
});

interface NameRowProps {
  entry: PlaceName;
  edits: RowEdits<NameFields>;
  /** The row was just added: the cursor starts in its first field. */
  fresh: boolean;
}

const NameRow = ({ entry, edits, fresh }: NameRowProps) => {
  const { t } = useTranslation("places");
  const editing = useEditing();
  const stored = nameFieldsOf(entry);
  const fields = edits.of(entry.id, stored);
  const state = useRowState(entry.id);
  const edited = editing && countChanges(fields, stored) > 0;
  const patch = (changes: Partial<NameFields>) => {
    edits.patch(entry.id, stored, changes);
  };
  const name = fields.name.trim() || t("names.name");
  return (
    <li
      aria-label={name}
      className="grid grid-cols-[minmax(0,1fr)_5rem_auto] items-start gap-x-2 sm:grid-cols-[minmax(0,3fr)_5rem_minmax(0,2fr)_auto]"
      data-row={state ?? (edited ? "changed" : undefined)}
    >
      <TextValue
        autoFocus={fresh}
        label={t("names.name")}
        onChange={(value) => {
          patch({ name: value });
        }}
        saved={stored.name}
        value={fields.name}
      />
      <TextValue
        label={t("names.language")}
        onChange={(language) => {
          patch({ language });
        }}
        placeholder={t("names.languageShort")}
        saved={stored.language}
        value={fields.language}
      />
      {/* On a phone the time a name was used goes under it. */}
      <div className="min-w-0 max-sm:col-span-2 max-sm:col-start-1 max-sm:row-start-2 sm:col-start-3">
        <DateValue
          label={t("names.period")}
          onChange={(date) => {
            patch({ date });
          }}
          saved={stored.date}
          value={fields.date}
        />
      </div>
      {editing ? (
        <RemoveButton
          label={t("names.removeNamed", { name })}
          onClick={() => {
            void change((tx) => {
              tx.remove(placeNames, entry.id);
            });
          }}
        />
      ) : (
        <span />
      )}
    </li>
  );
};

interface PlaceNamesProps {
  placeId: string;
  edits: RowEdits<NameFields>;
}

/**
 * Historical and foreign-language names of a place, with the time they
 * were in use. Reading: left out when there are none. Editing: each name
 * is a row of fields.
 */
export const PlaceNames = ({ placeId, edits }: PlaceNamesProps) => {
  const { t } = useTranslation("places");
  const editing = useEditing();
  const snapshot = useSnapshot();
  const [fresh, setFresh] = useState<string | null>(null);
  const names = snapshot.placeNamesByPlace.get(placeId) ?? [];
  const gone = useGone("placeNames", (row) => row.placeId === placeId);
  if (!editing && names.length === 0) {
    return null;
  }
  const add = async () => {
    const id = await change((tx) => addPlaceName(tx, placeId, { name: "" }));
    if (id) {
      setFresh(id);
    }
  };
  return (
    <RecordSection
      origin={editing ? t("names.description") : undefined}
      title={t("names.title")}
    >
      {names.length > 0 || gone.length > 0 ? (
        <ul
          className="m-0 flex list-none flex-col gap-0.5 p-0"
          data-quiet-labels=""
        >
          {names.map((entry) => (
            <NameRow
              edits={edits}
              entry={entry}
              fresh={editing && fresh === entry.id}
              key={entry.id}
            />
          ))}
          {gone.map(({ row, restore }) => (
            <GoneRow key={row.id} restore={restore}>
              {row.name}
            </GoneRow>
          ))}
        </ul>
      ) : null}
      {editing ? (
        <Add
          label={t("names.add")}
          onAdd={() => {
            void add();
          }}
        />
      ) : null}
    </RecordSection>
  );
};
