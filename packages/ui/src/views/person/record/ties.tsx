import { addAssociation, addPerson, personAssociations } from "@urahn/core";
import type {
  ParticipantRole,
  PersonAssociation,
  TreeSnapshot,
} from "@urahn/core";
import { useMemo, useState } from "react";

import { countChanges } from "../../../components/edit-page";
import { OptionSelect } from "../../../components/editors/form-parts";
import type { Option } from "../../../components/editors/form-parts";
import { LinkPersonDialog } from "../../../components/editors/link-person-dialog";
import { namesFromText } from "../../../components/person-picker/create";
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
import { sexOf, tieLabel } from "../../../lib/roles";
import { change } from "../../../lib/run";
import { useSnapshot } from "../../../state/app";
import { circleGroups } from "../circle";
import type { CircleGroup, CircleMember } from "../circle";
import { CircleNameRow, CirclePersonRow, useGroupTitle } from "./circle";
import { BLOCK, KinGroup, KinList, KinRow } from "./kin";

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
  "friend",
  "neighbor",
  "other",
];

interface HeldTieProps {
  tie: PersonAssociation;
  edits: RowEdits<TieFields>;
  fresh: boolean;
  /** Whether the group already says what the words would. */
  titled: boolean;
}

/**
 * A tie the person holds: "Paten: Karl Vogt". While editing, its role
 * and its words stand beside the person, and it can be taken off.
 */
const HeldTie = ({ tie, edits, fresh, titled }: HeldTieProps) => {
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
  const words = fields.roleDetail.trim();
  if (!editing) {
    return (
      <KinRow
        below={titled || !words ? undefined : words}
        morphSlot={`ties:${tie.id}`}
        personId={tie.associateId}
      />
    );
  }
  return (
    <KinRow
      end={
        <RemoveButton
          label={t("ties.remove", { name })}
          onClick={() => {
            void change((tx) => {
              tx.remove(personAssociations, tie.id);
            });
          }}
        />
      }
      morphSlot={`ties:${tie.id}`}
      personId={tie.associateId}
      state={state ?? (edited ? "changed" : undefined)}
    >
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
    </KinRow>
  );
};

/** A tie another person holds to this one: under "Patenkinder". */
const NamedTie = ({
  tie,
  titled,
}: {
  tie: PersonAssociation;
  titled: boolean;
}) => {
  const words = tie.roleDetail?.trim();
  return (
    <KinRow
      below={titled || !words ? undefined : words}
      morphSlot={`ties-of:${tie.id}`}
      personId={tie.personId}
    />
  );
};

interface GroupRowsProps {
  group: CircleGroup;
  personId: string;
  edits: RowEdits<TieFields>;
  fresh: string | null;
}

/** One member of a group, as the row of its kind. */
const MemberRow = ({
  member,
  group,
  personId,
  edits,
  fresh,
}: GroupRowsProps & { member: CircleMember }) => {
  const editing = useEditing();
  const titled = group.words !== null;
  if (member.kind === "held") {
    return (
      <HeldTie
        edits={edits}
        fresh={editing && fresh === member.tie.id}
        tie={member.tie}
        titled={titled}
      />
    );
  }
  if (member.kind === "named") {
    return <NamedTie tie={member.tie} titled={titled} />;
  }
  if (member.kind === "person") {
    return (
      <CirclePersonRow entry={member.entry} group={group} personId={personId} />
    );
  }
  return <CircleNameRow group={group} name={member.name} personId={personId} />;
};

/** The members of one group, each as its kind of row. */
const GroupRows = ({ group, personId, edits, fresh }: GroupRowsProps) => {
  const editing = useEditing();
  // A row with fields needs the whole width.
  const stacked =
    editing && group.members.some((member) => member.kind === "held");
  return (
    <KinList stacked={stacked}>
      {group.members.map((member) => (
        <MemberRow
          edits={edits}
          fresh={fresh}
          group={group}
          key={member.key}
          member={member}
          personId={personId}
        />
      ))}
    </KinList>
  );
};

interface PersonTiesProps {
  personId: string;
  edits: RowEdits<TieFields>;
}

/**
 * The person's circle outside the family ("Umfeld"), in groups like the
 * family above it: "Paten", "Trauzeugen", "Nachbarn", "Patenkinder". A
 * group holds the ties entered by hand (GEDCOM `ASSO`; those the person
 * holds are edited here, those another person holds to them on that
 * person's page) and everyone the entries name next to the person, also
 * names no person stands for yet.
 */
export const PersonTies = ({ personId, edits }: PersonTiesProps) => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  const snapshot = useSnapshot();
  const labels = useLabels();
  const titleOf = useGroupTitle(personId);
  const [picking, setPicking] = useState(false);
  const [fresh, setFresh] = useState<string | null>(null);
  const held = snapshot.associationsByPerson.get(personId) ?? [];
  const gone = useGone("associations", (row) => row.personId === personId);
  const groups = useMemo(
    () => circleGroups(snapshot, personId),
    [snapshot, personId]
  );
  if (!editing && groups.length === 0) {
    return null;
  }
  const add = async (associateId: string | null, name?: string) => {
    const id = await change((tx) => {
      const other =
        associateId ?? addPerson(tx, { names: namesFromText(name ?? "") });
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
  return (
    <RecordSection
      origin={editing ? t("ties.description") : undefined}
      term="fanClub"
      title={t("ties.title")}
    >
      {groups.length > 0 ? (
        <div className="flex min-w-0 flex-col gap-3">
          {groups.map((group) => (
            <div className={BLOCK} key={group.key}>
              <KinGroup title={titleOf(group)}>
                <GroupRows
                  edits={edits}
                  fresh={fresh}
                  group={group}
                  personId={personId}
                />
              </KinGroup>
            </div>
          ))}
        </div>
      ) : null}
      {gone.length > 0 ? (
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {gone.map(({ row, restore }) => (
            <GoneRow key={row.id} restore={restore}>
              {t("ties.row", {
                name: labels.person(row.associateId),
                relation: tieLabel(t, row, {
                  sex: sexOf(snapshot, row.associateId),
                }),
              })}
            </GoneRow>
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
