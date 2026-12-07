import { Button } from "@ui-sdk/react/button";
import { addPerson, eventParticipants } from "@urahn/core";
import { UserPlusIcon } from "lucide-react";

import { PersonChip } from "../../../components/person-chip";
import { nameFromText } from "../../../components/person-picker/create";
import { useEditing } from "../../../components/record-page";
import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { change } from "../../../lib/run";
import { useSnapshot } from "../../../state/app";
import type {
  CircleName,
  CircleOccasion,
  CirclePerson,
  PersonCircle,
} from "../circle";
import { principalsOf } from "../circle";
import { ROW, ROW_LABEL, ROW_PERSON, tieLabel } from "./tie-rows";

/** How the first entry names the tie: "Pate/Patin" or "Pate/Patin von". */
const useOccasionLabel = () => {
  const { t } = useTranslation("persons");
  return (occasion: CircleOccasion): string => {
    const relation = tieLabel(t, occasion);
    return occasion.side === "ours" ? t("ties.of", { relation }) : relation;
  };
};

/** Where they met, in order: "Taufe 1758 · Hochzeit von Anna Wolf, 1785". */
const OccasionLine = ({
  occasions,
  personId,
}: {
  occasions: readonly CircleOccasion[];
  personId: string;
}) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const snapshot = useSnapshot();
  const parts = occasions.map((occasion) => {
    const event = labels.event(occasion.event);
    const date = labels.date(occasion.event.dateValue, "short");
    const principals = principalsOf(snapshot, occasion.event).filter(
      (id) => id !== personId
    );
    if (occasion.side === "ours" && principals.length > 0) {
      const name = principals.map((id) => labels.person(id)).join(" & ");
      return date
        ? t("circle.atOfDated", { date, event, name })
        : t("circle.atOf", { event, name });
    }
    return date ? t("circle.atDated", { date, event }) : event;
  });
  return (
    <span className="text-muted-foreground block w-full min-w-0 text-sm">
      {parts.join(" · ")}
    </span>
  );
};

const CirclePersonRow = ({
  entry,
  personId,
}: {
  entry: CirclePerson;
  personId: string;
}) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const labelOf = useOccasionLabel();
  const label = labelOf(entry.first);
  return (
    <li
      aria-label={t("ties.row", {
        name: labels.person(entry.personId),
        relation: label,
      })}
      className={ROW}
    >
      <span className={ROW_LABEL}>{label}</span>
      <div className={ROW_PERSON}>
        <span className="-ms-2 min-w-0 flex-1 basis-56">
          <PersonChip
            className="w-full"
            morphSlot="circle"
            personId={entry.personId}
          />
        </span>
        <OccasionLine occasions={entry.occasions} personId={personId} />
      </div>
    </li>
  );
};

/** Gives a name from the entries a person of its own, everywhere it stands. */
const createFromName = async (name: CircleName) => {
  await change((tx) => {
    const id = addPerson(tx, { name: nameFromText(name.phrase) });
    for (const occasion of name.occasions) {
      tx.update(eventParticipants, occasion.participantId, {
        personId: id,
        personPhrase: null,
      });
    }
  });
};

const CircleNameRow = ({
  name,
  personId,
}: {
  name: CircleName;
  personId: string;
}) => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  const labelOf = useOccasionLabel();
  const label = labelOf(name.first);
  return (
    <li
      aria-label={t("ties.row", { name: name.phrase, relation: label })}
      className={ROW}
    >
      <span className={ROW_LABEL}>{label}</span>
      <div className={ROW_PERSON}>
        <span className="min-w-0 flex-1 basis-56 py-1">
          {t("circle.phrase", { name: name.phrase })}
        </span>
        {editing ? (
          <Button
            aria-label={t("circle.createNamed", { name: name.phrase })}
            className="-me-2"
            data-variant="ghost"
            onClick={() => {
              void createFromName(name);
            }}
          >
            <UserPlusIcon aria-hidden="true" />
            {t("circle.create")}
          </Button>
        ) : null}
        <OccasionLine occasions={name.occasions} personId={personId} />
      </div>
    </li>
  );
};

/**
 * The rest of the circle: who the entries name next to the person, and
 * names no person stands for yet. Read from events; changed there.
 */
export const CircleRows = ({
  circle,
  personId,
}: {
  circle: PersonCircle;
  personId: string;
}) => (
  <>
    {circle.persons.map((entry) => (
      <CirclePersonRow entry={entry} key={entry.personId} personId={personId} />
    ))}
    {circle.names.map((name) => (
      <CircleNameRow
        key={name.first.participantId}
        name={name}
        personId={personId}
      />
    ))}
  </>
);
