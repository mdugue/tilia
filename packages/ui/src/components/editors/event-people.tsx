import { Button } from "@ui-sdk/react/button";
import { Input } from "@ui-sdk/react/input";
import { addParticipant, addPerson, eventParticipants } from "@urahn/core";
import type { EventParticipant, EventType, ParticipantRole } from "@urahn/core";
import { PlusIcon } from "lucide-react";
import { useState } from "react";

import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { change } from "../../lib/run";
import { useSnapshot } from "../../state/app";
import { useSteppedChange } from "../../state/draft-steps";
import { principalsOf } from "../../views/person/circle";
import { roleWord } from "../../views/person/record/tie-rows";
import { PersonChip } from "../person-chip";
import { nameFromText } from "../person-picker/create";
import { PersonPickerDialog } from "../person-picker/dialog";
import { GoneRow, RemoveButton, useGone, useRowState } from "../record-field";
import { companionRolesFor, defaultRoleFor } from "./event-draft";
import { OptionSelect } from "./form-parts";
import { PersonLine } from "./person-line";

/** Everyone at an event besides the one it is about. */
export const companionsOf = (
  participants: readonly EventParticipant[] | undefined
): EventParticipant[] =>
  (participants ?? [])
    .filter((participant) => participant.role !== "principal")
    .toSorted((left, right) => left.sortOrder - right.sortOrder);

const isWeddingType = (type: EventType): boolean => type === "marriage";

/**
 * The kinds of event at which people stand as a rule: godparents at a
 * baptism, witnesses at a wedding, mourners and informants at a burial.
 * The way to add them is in sight there and not among the rarer facts.
 */
const GATHERINGS = new Set<EventType>([
  "baptism",
  "confirmation",
  "marriage",
  "burial",
]);

export const hasCompanions = (type: EventType): boolean => GATHERINGS.has(type);

/** The way to add someone, named by the likely role: "Pate/Patin hinzufügen". */
export const useAddWord = (): ((type: EventType) => string) => {
  const { t } = useTranslation("persons");
  return (type) =>
    t("edit.events.addRole", {
      role: roleWord(t, defaultRoleFor(type), { wedding: isWeddingType(type) }),
    });
};

/** The plural heading of a role: "Paten", "Trauzeugen". */
const useGroupWord = () => {
  const { t } = useTranslation("persons");
  return (role: ParticipantRole, wedding: boolean): string => {
    if (role === "witness" && wedding) {
      return t("circle.groups.witnessWedding");
    }
    return role === "principal"
      ? t("circle.groups.other")
      : t(`circle.groups.${role}`);
  };
};

/**
 * Who stood at an event, for reading, a line per role: "Paten" with Carl
 * Friedrich and Anna Dorothea, "Zeugen" with Georg Heinrich. Names without
 * a person stand as the entry wrote them.
 */
export const EventPeopleLine = ({
  eventId,
  type,
  className = "",
}: {
  eventId: string;
  type: EventType;
  className?: string;
}) => {
  const snapshot = useSnapshot();
  const groupWord = useGroupWord();
  const companions = companionsOf(snapshot.participantsByEvent.get(eventId));
  if (companions.length === 0) {
    return null;
  }
  const groups = new Map<ParticipantRole, EventParticipant[]>();
  for (const companion of companions) {
    groups.set(companion.role, [
      ...(groups.get(companion.role) ?? []),
      companion,
    ]);
  }
  return (
    <dl
      className={`text-muted-foreground m-0 flex flex-col gap-0.5 text-sm ${className}`}
    >
      {[...groups].map(([role, members]) => (
        <div className="flex flex-wrap items-center gap-x-1" key={role}>
          <dt className="me-1">{groupWord(role, isWeddingType(type))}</dt>
          {members.map((member) => {
            const words = member.roleDetail?.trim();
            return (
              <dd className="m-0 inline-flex items-center" key={member.id}>
                {member.personId ? (
                  <PersonChip
                    morphSlot={`event-${eventId}`}
                    personId={member.personId}
                  />
                ) : (
                  <span className="text-foreground px-2">
                    „{member.personPhrase}“
                  </span>
                )}
                {words ? <span className="pe-2">({words})</span> : null}
              </dd>
            );
          })}
        </div>
      ))}
    </dl>
  );
};

/** Words for the role beyond its kind, handed to the draft when left. */
const RoleWords = ({
  participant,
  label,
  wedding,
}: {
  participant: EventParticipant;
  label: string;
  /** At a wedding the words say whose witness ("des Bräutigams"). */
  wedding: boolean;
}) => {
  const { t } = useTranslation("persons");
  const stored = participant.roleDetail ?? "";
  const [text, setText] = useState(stored);
  // Typing is a step of the page's draft, so Cmd/Ctrl+Z takes it back.
  const type = useSteppedChange(text, setText);
  const [synced, setSynced] = useState(stored);
  if (stored !== synced) {
    setSynced(stored);
    setText(stored);
  }
  return (
    <Input
      aria-label={label}
      autoComplete="off"
      className="min-w-0 flex-1"
      data-changed={text.trim() === stored.trim() ? undefined : ""}
      onBlur={() => {
        if (text.trim() !== stored.trim()) {
          void change((tx) => {
            tx.update(eventParticipants, participant.id, {
              roleDetail: text.trim() || null,
            });
          });
        }
      }}
      onValueChange={(next: string) => {
        type("roleDetail", () => next);
      }}
      placeholder={t(
        wedding
          ? "eventEditor.participants.detailPlaceholder"
          : "eventEditor.participants.detailPlaceholderAny"
      )}
      value={text}
    />
  );
};

const PeopleRow = ({
  participant,
  type,
  wedding,
}: {
  participant: EventParticipant;
  type: EventType;
  wedding: boolean;
}) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const state = useRowState(participant.id);
  const name = participant.personId
    ? labels.person(participant.personId)
    : `„${participant.personPhrase ?? ""}“`;
  // The roles of this kind of event; one from an import stays offered.
  const roles = [
    ...new Set([...companionRolesFor(type), participant.role]),
  ].map((role) => ({ label: roleWord(t, role, { wedding }), value: role }));
  return (
    <li
      className="flex min-w-0 flex-col gap-x-2 sm:flex-row sm:items-center"
      data-row={state}
    >
      <span className="flex min-h-(--urahn-control-height) min-w-0 flex-1 items-center gap-2">
        {participant.personId ? (
          <PersonLine personId={participant.personId} />
        ) : (
          <>
            <span
              aria-hidden="true"
              className="border-input size-6 shrink-0 rounded-full border border-dashed"
            />
            <span className="min-w-0 truncate">{name}</span>
          </>
        )}
      </span>
      <span className="flex min-w-0 flex-1 items-center gap-1">
        <OptionSelect
          className="shrink-0"
          compact
          label={t("ties.role", { name })}
          onChange={(role) => {
            void change((tx) => {
              tx.update(eventParticipants, participant.id, { role });
            });
          }}
          options={roles}
          value={participant.role}
        />
        <RoleWords
          label={t("ties.words", { name })}
          participant={participant}
          wedding={wedding}
        />
        <RemoveButton
          label={t("eventEditor.participants.removeNamed", { name })}
          onClick={() => {
            void change((tx) => {
              tx.remove(eventParticipants, participant.id);
            });
          }}
        />
      </span>
    </li>
  );
};

/**
 * Godparents, witnesses and the others at an event, edited where the event
 * stands: each with their role and own words, and a way to add the next,
 * which names the role the event most likely has ("Pate/Patin hinzufügen").
 * Everything goes into the page's draft.
 */
export const EventPeopleEdit = ({
  eventId,
  type,
  picking: pickingFromOutside,
  onPickingChange,
}: {
  eventId: string;
  /** The kind as the page shows it, which may not be saved yet. */
  type: EventType;
  /**
   * Whether the person search is open, where the way to add someone lies
   * elsewhere (an event row's menu); without it the list has its own.
   */
  picking?: boolean;
  onPickingChange?: (open: boolean) => void;
}) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const snapshot = useSnapshot();
  const [ownPicking, setOwnPicking] = useState(false);
  const outside = onPickingChange !== undefined;
  const picking = outside ? (pickingFromOutside ?? false) : ownPicking;
  const setPicking = onPickingChange ?? setOwnPicking;
  const event = snapshot.events.get(eventId);
  // Whom the event is about is not offered.
  const principalIds = event ? principalsOf(snapshot, event) : [];
  const companions = companionsOf(snapshot.participantsByEvent.get(eventId));
  const gone = useGone(
    "eventParticipants",
    (row) => row.eventId === eventId && row.role !== "principal"
  );
  const wedding = isWeddingType(type);
  const role = defaultRoleFor(type);
  const adding = useAddWord()(type);
  const next =
    Math.max(0, ...companions.map((companion) => companion.sortOrder)) + 1;
  const add = (input: { personId: string | null; personPhrase: string }) => {
    void change((tx) => {
      addParticipant(
        tx,
        eventId,
        {
          personId: input.personId,
          personPhrase: input.personPhrase || null,
          role,
        },
        next
      );
    });
  };
  const listed = companions.length > 0 || gone.length > 0;
  return (
    <div className={outside && !listed ? "contents" : "flex flex-col gap-1"}>
      {listed ? (
        <ul
          aria-label={t("eventEditor.participants.title")}
          className="m-0 flex list-none flex-col gap-1 p-0"
        >
          {companions.map((participant) => (
            <PeopleRow
              key={participant.id}
              participant={participant}
              type={type}
              wedding={wedding}
            />
          ))}
          {gone.map(({ row, restore }) => (
            <GoneRow key={row.id} restore={restore}>
              {row.personId
                ? labels.person(row.personId)
                : `„${row.personPhrase ?? ""}“`}
            </GoneRow>
          ))}
        </ul>
      ) : null}
      {outside ? null : (
        <div>
          <Button
            className="-ms-2"
            data-variant="ghost"
            onClick={() => {
              setPicking(true);
            }}
          >
            <PlusIcon aria-hidden="true" />
            {adding}
          </Button>
        </div>
      )}
      <PersonPickerDialog
        exclude={[
          ...principalIds,
          ...companions.flatMap((companion) =>
            companion.personId ? [companion.personId] : []
          ),
        ]}
        onCreate={(text) => {
          void change((tx) => {
            const personId = addPerson(tx, { name: nameFromText(text) });
            addParticipant(tx, eventId, { personId, role }, next);
          });
        }}
        onName={(personPhrase) => {
          add({ personId: null, personPhrase });
        }}
        onOpenChange={setPicking}
        onPick={(personId) => {
          add({ personId, personPhrase: "" });
        }}
        open={picking}
        title={adding}
      />
    </div>
  );
};
