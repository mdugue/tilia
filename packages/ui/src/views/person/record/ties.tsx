import { addAssociation, addPerson, personAssociations } from "@urahn/core";
import type {
  ParticipantRole,
  PersonAssociation,
  TreeSnapshot,
} from "@urahn/core";
import type { TFunction } from "i18next";
import { useState } from "react";

import { countChanges } from "../../../components/edit-page";
import { OptionSelect } from "../../../components/editors/form-parts";
import type { Option } from "../../../components/editors/form-parts";
import { LinkPersonDialog } from "../../../components/editors/link-person-dialog";
import { PersonChip } from "../../../components/person-chip";
import { nameFromText } from "../../../components/person-picker/create";
import {
  Add,
  GoneRow,
  RemoveButton,
  TextValue,
  useGone,
  useRowState,
} from "../../../components/record-field";
import { RecordSection, useEditing } from "../../../components/record-page";
import type { RowEdits, RowKind } from "../../../components/row-edits";
import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { change } from "../../../lib/run";
import { useSnapshot } from "../../../state/app";

/** What can be edited of a tie: its role and the words for it. */
export interface TieFields {
  role: ParticipantRole;
  roleDetail: string;
}

const fieldsOf = (tie: PersonAssociation): TieFields => ({
  role: tie.role,
  roleDetail: tie.roleDetail ?? "",
});

const findTie = (
  snapshot: TreeSnapshot,
  personId: string,
  id: string
): PersonAssociation | undefined =>
  snapshot.associationsByPerson.get(personId)?.find((tie) => tie.id === id);

/** The ties a person holds, as rows edited in place on their page. */
export const tieRows = (personId: string): RowKind<TieFields> => ({
  storedOf: (snapshot, id) => {
    const tie = findTie(snapshot, personId, id);
    return tie ? fieldsOf(tie) : null;
  },
  write: (tx, _snapshot, id, fields) => {
    tx.update(personAssociations, id, {
      role: fields.role,
      roleDetail: fields.roleDetail.trim() || null,
    });
  },
});

/** Roles a tie is given here; an imported one keeps its own as well. */
const TIE_ROLES: readonly ParticipantRole[] = [
  "godparent",
  "witness",
  "officiant",
  "other",
];

/** How a tie reads: the words of the file or the user, else its role. */
export const tieLabel = (
  t: TFunction<"persons">,
  fields: { role: ParticipantRole; roleDetail: string | null }
): string => {
  const words = fields.roleDetail?.trim();
  if (words) {
    return words;
  }
  return fields.role === "other"
    ? t("ties.unnamed")
    : t(`domain:role.${fields.role}`);
};

/**
 * As the rows of the family above: the label in front, the person beside
 * it (with the role and its words while editing), what ends the row last.
 * On a narrow page the label stands above the person.
 */
const ROW =
  "grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-6 @2xl:grid-cols-[8rem_minmax(0,1fr)_auto]";
const ROW_LABEL =
  "record-label text-muted-foreground col-start-1 row-start-1 m-0 min-w-0 font-normal";
const ROW_PERSON =
  "col-span-2 col-start-1 row-start-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 @2xl:col-span-1 @2xl:col-start-2 @2xl:row-start-1";
const ROW_END = "col-start-2 row-start-1 @2xl:col-start-3";

interface HeldTieProps {
  tie: PersonAssociation;
  edits: RowEdits<TieFields>;
  fresh: boolean;
}

/** A tie the person holds: "Pate: Karl Vogt". */
const HeldTie = ({ tie, edits, fresh }: HeldTieProps) => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  const labels = useLabels();
  const stored = fieldsOf(tie);
  const fields = edits.of(tie.id, stored);
  const state = useRowState(tie.id);
  const edited = editing && countChanges(fields, stored) > 0;
  const roles: Option<ParticipantRole>[] = [
    ...new Set([...TIE_ROLES, stored.role]),
  ].map((role) => ({ label: t(`domain:role.${role}`), value: role }));
  const name = labels.person(tie.associateId);
  const label = tieLabel(t, fields);
  return (
    <li
      aria-label={t("ties.row", { name, relation: label })}
      className={ROW}
      data-row={state ?? (edited ? "changed" : undefined)}
    >
      <span className={ROW_LABEL}>{label}</span>
      <div className={ROW_PERSON}>
        <span className="-ms-2 min-w-0 flex-1 basis-56">
          <PersonChip
            className="w-full"
            morphSlot="ties"
            personId={tie.associateId}
          />
        </span>
        {editing ? (
          <span className="flex min-w-0 flex-1 basis-72 items-center gap-1">
            <OptionSelect
              className="shrink-0"
              compact
              label={t("ties.role", { name })}
              onChange={(role) => {
                edits.patch(tie.id, stored, { role });
              }}
              options={roles}
              value={fields.role}
            />
            <TextValue
              autoFocus={fresh}
              className="min-w-0 flex-1"
              label={t("ties.words", { name })}
              onChange={(roleDetail) => {
                edits.patch(tie.id, stored, { roleDetail });
              }}
              placeholder={t("ties.wordsPlaceholder")}
              saved={stored.roleDetail}
              value={fields.roleDetail}
            />
          </span>
        ) : null}
      </div>
      {editing ? (
        <div className={ROW_END}>
          <RemoveButton
            label={t("ties.remove", { name })}
            onClick={() => {
              void change((tx) => {
                tx.remove(personAssociations, tie.id);
              });
            }}
          />
        </div>
      ) : null}
    </li>
  );
};

/** A tie another person holds to this one: "Pate von Anna Berger". */
const NamedTie = ({ tie }: { tie: PersonAssociation }) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const relation = t("ties.of", { relation: tieLabel(t, fieldsOf(tie)) });
  return (
    <li
      aria-label={t("ties.row", {
        name: labels.person(tie.personId),
        relation,
      })}
      className={ROW}
    >
      <span className={ROW_LABEL}>{relation}</span>
      <div className={ROW_PERSON}>
        <span className="-ms-2 min-w-0 flex-1">
          <PersonChip
            className="w-full"
            morphSlot="ties-of"
            personId={tie.personId}
          />
        </span>
      </div>
    </li>
  );
};

interface PersonTiesProps {
  personId: string;
  edits: RowEdits<TieFields>;
}

/**
 * Ties to persons outside the family (godparents, foster children,
 * guardians, friends; GEDCOM `ASSO`). The ties the person holds are
 * edited here; those another person holds to them are read here and
 * edited on that person's page.
 */
export const PersonTies = ({ personId, edits }: PersonTiesProps) => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  const snapshot = useSnapshot();
  const labels = useLabels();
  const [picking, setPicking] = useState(false);
  const [fresh, setFresh] = useState<string | null>(null);
  const held = snapshot.associationsByPerson.get(personId) ?? [];
  const named = snapshot.associationsByAssociate.get(personId) ?? [];
  const gone = useGone("associations", (row) => row.personId === personId);
  if (!editing && held.length === 0 && named.length === 0) {
    return null;
  }
  const add = async (associateId: string | null, name?: string) => {
    const id = await change((tx) => {
      const other =
        associateId ?? addPerson(tx, { name: nameFromText(name ?? "") });
      return addAssociation(tx, personId, {
        associateId: other,
        sortOrder: held.length,
      });
    });
    setPicking(false);
    if (id) {
      setFresh(id);
    }
  };
  const hasRows = held.length > 0 || named.length > 0 || gone.length > 0;
  return (
    <RecordSection
      origin={editing ? t("ties.description") : undefined}
      title={t("ties.title")}
    >
      {hasRows ? (
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {held.map((tie) => (
            <HeldTie
              edits={edits}
              fresh={editing && fresh === tie.id}
              key={tie.id}
              tie={tie}
            />
          ))}
          {gone.map(({ row, restore }) => (
            <GoneRow key={row.id} restore={restore}>
              {t("ties.row", {
                name: labels.person(row.associateId),
                relation: tieLabel(t, row),
              })}
            </GoneRow>
          ))}
          {named.map((tie) => (
            <NamedTie key={tie.id} tie={tie} />
          ))}
        </ul>
      ) : null}
      {editing ? (
        <Add
          label={t("ties.add")}
          onAdd={() => {
            setPicking(true);
          }}
        />
      ) : null}
      <LinkPersonDialog
        description={t("ties.pickDescription", {
          name: labels.person(personId),
        })}
        exclude={[personId]}
        onCreate={(name) => {
          void add(null, name);
        }}
        onOpenChange={setPicking}
        onPick={(associateId) => {
          void add(associateId);
        }}
        open={picking}
        title={t("ties.pickTitle")}
      />
    </RecordSection>
  );
};
