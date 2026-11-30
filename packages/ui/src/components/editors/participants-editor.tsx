import type { EventType } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { PlusIcon, UserRoundPenIcon, XIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { useTranslation } from "../../i18n";
import { PersonPicker } from "../person-picker/field";
import { COMPANION_ROLES, defaultRoleFor, newParticipant } from "./event-draft";
import type { CompanionRole, ParticipantDraft } from "./event-draft";
import { OptionSelect, PickerField } from "./form-parts";
import type { Option } from "./form-parts";
import { PersonLine } from "./person-line";

const useRoleOptions = (): Option<CompanionRole>[] => {
  const { t } = useTranslation("domain");
  return useMemo(
    () =>
      COMPANION_ROLES.map((role) => ({
        label: t(`role.${role}`),
        value: role,
      })),
    [t]
  );
};

interface ParticipantRowProps {
  participant: ParticipantDraft;
  roles: readonly Option<CompanionRole>[];
  onChange: (participant: ParticipantDraft) => void;
  onRemove: () => void;
}

const ParticipantRow = ({
  participant,
  roles,
  onChange,
  onRemove,
}: ParticipantRowProps) => {
  const { t } = useTranslation("persons");
  const name = participant.personId ? null : participant.personPhrase;
  return (
    <li className="border-border bg-elevated flex flex-col gap-x-2 rounded-lg border py-1 ps-3 pe-1 sm:flex-row sm:items-center">
      <div className="flex min-h-8 min-w-0 flex-1 items-center gap-2">
        {participant.personId ? (
          <PersonLine personId={participant.personId} />
        ) : (
          <>
            <UserRoundPenIcon
              aria-hidden="true"
              className="text-muted-foreground size-3.5 shrink-0"
            />
            <span className="min-w-0 truncate font-medium">{name}</span>
            <span className="text-muted-foreground shrink-0 text-xs">
              {t("eventEditor.participants.nameOnly")}
            </span>
          </>
        )}
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-1">
        <OptionSelect
          className="shrink-0"
          compact
          label={t("eventEditor.participants.role")}
          onChange={(role) => {
            onChange({ ...participant, role });
          }}
          options={roles}
          value={participant.role}
        />
        <Input
          aria-label={t("eventEditor.participants.detail")}
          autoComplete="off"
          className="min-w-0 flex-1"
          onValueChange={(roleDetail: string) => {
            onChange({ ...participant, roleDetail });
          }}
          placeholder={t("eventEditor.participants.detailPlaceholder")}
          value={participant.roleDetail}
        />
        <Button
          aria-label={t("eventEditor.participants.remove")}
          data-variant="ghost"
          onClick={onRemove}
          type="button"
        >
          <XIcon aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
};

interface AddParticipantProps {
  eventType: EventType;
  exclude: readonly string[];
  roles: readonly Option<CompanionRole>[];
  onAdd: (participant: ParticipantDraft) => void;
}

const AddParticipant = ({
  eventType,
  exclude,
  roles,
  onAdd,
}: AddParticipantProps) => {
  const { t } = useTranslation("persons");
  const [chosenRole, setChosenRole] = useState<CompanionRole | null>(null);
  const [phrase, setPhrase] = useState("");
  const [pickerKey, setPickerKey] = useState(0);
  const role = chosenRole ?? defaultRoleFor(eventType);

  const addPhrase = () => {
    const personPhrase = phrase.trim();
    if (personPhrase) {
      onAdd(newParticipant({ personId: null, personPhrase, role }));
      setPhrase("");
    }
  };

  return (
    <div className="border-border flex flex-col gap-3 rounded-lg border border-dashed p-3">
      <div className="grid gap-3 sm:grid-cols-[11rem_minmax(0,1fr)]">
        <OptionSelect
          label={t("eventEditor.participants.addAs")}
          onChange={setChosenRole}
          options={roles}
          value={role}
        />
        <PickerField>
          <PersonPicker
            exclude={exclude}
            key={pickerKey}
            label={t("eventEditor.participants.pick")}
            onChange={(personId) => {
              if (personId) {
                onAdd(newParticipant({ personId, personPhrase: "", role }));
                setPickerKey((current) => current + 1);
              }
            }}
            placeholder={t("eventEditor.participants.pickPlaceholder")}
            value={null}
          />
        </PickerField>
      </div>
      <div className="flex items-end gap-2">
        <Field className="min-w-0 flex-1">
          <FieldLabel>{t("eventEditor.participants.phrase")}</FieldLabel>
          <Input
            autoComplete="off"
            className="w-full"
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                addPhrase();
              }
            }}
            onValueChange={(next: string) => {
              setPhrase(next);
            }}
            placeholder={t("eventEditor.participants.phrasePlaceholder")}
            value={phrase}
          />
        </Field>
        <Button
          aria-label={t("eventEditor.participants.addPhrase")}
          disabled={phrase.trim() === ""}
          onClick={addPhrase}
          type="button"
        >
          <PlusIcon aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
};

interface ParticipantsEditorProps {
  eventType: EventType;
  participants: readonly ParticipantDraft[];
  onChange: (participants: ParticipantDraft[]) => void;
  /** People who are already the subject of the event. */
  principalIds: readonly string[];
}

/**
 * Godparents, witnesses, officiants and other people around an event:
 * linked persons from the tree or names as written in the record.
 */
export const ParticipantsEditor = ({
  eventType,
  participants,
  onChange,
  principalIds,
}: ParticipantsEditorProps) => {
  const { t } = useTranslation("persons");
  const roles = useRoleOptions();
  const exclude = useMemo(
    () => [
      ...principalIds,
      ...participants.flatMap((entry) =>
        entry.personId ? [entry.personId] : []
      ),
    ],
    [principalIds, participants]
  );

  return (
    <section className="flex flex-col gap-2">
      <div>
        <h3 className="text-sm font-medium">
          {t("eventEditor.participants.title")}
        </h3>
        <p className="text-muted-foreground text-xs">
          {t("eventEditor.participants.hint")}
        </p>
      </div>
      {participants.length > 0 ? (
        <ul className="flex flex-col gap-1.5">
          {participants.map((participant) => (
            <ParticipantRow
              key={participant.key}
              onChange={(next) => {
                onChange(
                  participants.map((entry) =>
                    entry.key === next.key ? next : entry
                  )
                );
              }}
              onRemove={() => {
                onChange(
                  participants.filter((entry) => entry.key !== participant.key)
                );
              }}
              participant={participant}
              roles={roles}
            />
          ))}
        </ul>
      ) : null}
      <AddParticipant
        eventType={eventType}
        exclude={exclude}
        onAdd={(participant) => {
          onChange([...participants, participant]);
        }}
        roles={roles}
      />
    </section>
  );
};
