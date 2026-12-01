import { deleteEvent } from "@tilia/core";
import type { EventType } from "@tilia/core";
import { DialogDescription, DialogTitle } from "@ui-sdk/react/dialog";
import { useMemo, useState } from "react";

import { useTranslation } from "../../i18n";
import { confirm } from "../../lib/confirm";
import { useLabels } from "../../lib/labels";
import { run } from "../../lib/run";
import { mutate, useSnapshot } from "../../state/app";
import { DateField } from "../date-field";
import { PersonPicker } from "../person-picker/field";
import {
  canSaveEvent,
  draftFromDefaults,
  draftFromEvent,
  hasCauseField,
  hasValueField,
  saveEvent,
} from "./event-draft";
import type { EventDefaults, EventDraft } from "./event-draft";
import { EventTypeSelect } from "./event-type-select";
import { partnerSlots, useFamilyLabel } from "./family-label";
import {
  DialogFooter,
  TextAreaField,
  TextField,
  PickerField,
} from "./form-parts";
import { ParticipantsEditor } from "./participants-editor";
import { PlaceField } from "./place-field";

const VALUE_LABELS = new Set<EventType>([
  "occupation",
  "residence",
  "religion",
  "education",
  "title",
  "nationality",
  "military",
]);

interface EventFieldsProps {
  draft: EventDraft;
  patch: (changes: Partial<EventDraft>) => void;
}

const EventFields = ({ draft, patch }: EventFieldsProps) => {
  const { t } = useTranslation("persons");
  const valueKey = VALUE_LABELS.has(draft.type) ? draft.type : "generic";
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <EventTypeSelect
          family={draft.familyId !== null}
          onChange={(type) => {
            patch({ type });
          }}
          value={draft.type}
        />
        <DateField
          onChange={(date) => {
            patch({ date });
          }}
          value={draft.date}
        />
      </div>
      {draft.type === "custom" ? (
        <TextField
          label={t("eventEditor.customLabel")}
          onChange={(customLabel) => {
            patch({ customLabel });
          }}
          placeholder={t("eventEditor.customLabelPlaceholder")}
          value={draft.customLabel}
        />
      ) : null}
      <PlaceField
        newPlace={draft.newPlace}
        onChange={patch}
        placeId={draft.placeId}
      />
      {hasValueField(draft) || hasCauseField(draft) ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {hasValueField(draft) ? (
            <TextField
              label={t(`eventEditor.value.${valueKey}`)}
              onChange={(value) => {
                patch({ value });
              }}
              value={draft.value}
            />
          ) : null}
          {hasCauseField(draft) ? (
            <TextField
              label={t(
                `eventEditor.cause.${draft.type === "death" ? "death" : "generic"}`
              )}
              onChange={(cause) => {
                patch({ cause });
              }}
              value={draft.cause}
            />
          ) : null}
        </div>
      ) : null}
      <TextAreaField
        label={t("eventEditor.description")}
        onChange={(description) => {
          patch({ description });
        }}
        rows={2}
        value={draft.description}
      />
    </>
  );
};

export interface EventFormProps {
  eventId?: string;
  defaults?: EventDefaults;
  onDone: () => void;
}

/** Body of the event dialog; mounted fresh for every opening. */
export const EventForm = ({ eventId, defaults, onDone }: EventFormProps) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const familyLabel = useFamilyLabel();
  const [draft, setDraft] = useState<EventDraft>(
    () =>
      (eventId ? draftFromEvent(snapshot, eventId) : null) ??
      draftFromDefaults(defaults ?? {})
  );
  const patch = (changes: Partial<EventDraft>) => {
    setDraft((current) => ({ ...current, ...changes }));
  };
  const isNew = !eventId;
  const needsSubject = isNew && !defaults?.principalId && !defaults?.familyId;
  const principalIds = useMemo(() => {
    if (draft.familyId) {
      return partnerSlots(snapshot, draft.familyId).filter(
        (id): id is string => id !== null
      );
    }
    return draft.principalId ? [draft.principalId] : [];
  }, [snapshot, draft.familyId, draft.principalId]);

  const subject = draft.familyId
    ? familyLabel(draft.familyId)
    : labels.person(draft.principalId);

  const submit = async () => {
    const saved = await run(
      async () => await mutate((tx) => saveEvent(tx, snapshot, draft, eventId))
    );
    if (saved) {
      onDone();
    }
  };

  const remove = async () => {
    const agreed = await confirm({
      confirmLabel: t("common:actions.delete"),
      description: t("eventEditor.deleteDescription"),
      destructive: true,
      title: t("eventEditor.deleteTitle"),
    });
    if (!(agreed && eventId)) {
      return;
    }
    await run(
      async () => {
        await mutate((tx) => {
          deleteEvent(tx, eventId);
        });
      },
      { success: t("common:feedback.deleted") }
    );
    onDone();
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void submit();
      }}
    >
      <div>
        <DialogTitle>
          {t(isNew ? "eventEditor.newTitle" : "eventEditor.editTitle")}
        </DialogTitle>
        <DialogDescription>
          {needsSubject ? t("eventEditor.subjectHint") : subject}
        </DialogDescription>
      </div>
      {needsSubject ? (
        <PickerField>
          <PersonPicker
            label={t("eventEditor.subject")}
            onChange={(principalId) => {
              patch({ principalId });
            }}
            value={draft.principalId}
          />
        </PickerField>
      ) : null}
      <EventFields draft={draft} patch={patch} />
      <ParticipantsEditor
        eventType={draft.type}
        onChange={(participants) => {
          patch({ participants });
        }}
        participants={draft.participants}
        principalIds={principalIds}
      />
      <DialogFooter
        canSubmit={canSaveEvent(draft, isNew)}
        onDelete={
          isNew
            ? undefined
            : () => {
                void remove();
              }
        }
        submitLabel={t(isNew ? "common:actions.create" : "common:actions.save")}
      />
    </form>
  );
};
