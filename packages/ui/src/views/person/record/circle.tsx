import { Button } from "@ui-sdk/react/button";
import { addPerson, eventParticipants } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { UserPlusIcon } from "lucide-react";
import type { ReactNode } from "react";

import { nameFromText } from "../../../components/person-picker/create";
import { useEditing } from "../../../components/record-page";
import { useTranslation } from "../../../i18n";
import { yearOfEvent } from "../../../lib/event-year";
import { useLabels } from "../../../lib/labels";
import { change } from "../../../lib/run";
import { useSnapshot } from "../../../state/app";
import type {
  CircleGroup,
  CircleName,
  CircleOccasion,
  CirclePerson,
} from "../circle";
import { isWedding, principalsOf } from "../circle";
import { KinRow } from "./kin";
import { roleWord, tieLabel } from "./tie-rows";

/** The sex the snapshot knows for a person, for the word of their role. */
export const sexOf = (
  snapshot: TreeSnapshot,
  personId: string | null
): string | null =>
  personId ? (snapshot.persons.get(personId)?.sex ?? null) : null;

/** What a group is called: "Paten", "Trauzeugen", "Patenkinder", "Vormund". */
export const useGroupTitle = (personId: string) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  return (group: CircleGroup): string => {
    if (group.words) {
      return group.side === "ours"
        ? t("ties.of", { relation: group.words })
        : group.words;
    }
    if (group.side === "theirs") {
      if (group.wedding) {
        return t("circle.groups.witnessWedding");
      }
      return group.role === "principal"
        ? t("circle.groups.other")
        : t(`circle.groups.${group.role}`);
    }
    if (group.role === "godparent") {
      return t("circle.groups.godchildren");
    }
    const relation = roleWord(t, group.role, {
      sex: sexOf(snapshot, personId),
      wedding: group.wedding,
    });
    return t("ties.of", { relation });
  };
};

/** The words of a role for whoever had it at this entry. */
const occasionWord = (
  t: ReturnType<typeof useTranslation<"persons">>["t"],
  occasion: CircleOccasion,
  sex: string | null
): string => tieLabel(t, occasion, { sex, wedding: isWedding(occasion.event) });

/**
 * Where they met, in order: "Taufe 14.03.1758 · Heirat 17.05.1785
 * (Trauzeuge)". An entry whose role differs from the group's says it.
 */
const OccasionLine = ({
  occasions,
  personId,
  group,
  sex,
}: {
  occasions: readonly CircleOccasion[];
  personId: string;
  group: CircleGroup;
  /** Who had the role at the entries. */
  sex: string | null;
}) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const snapshot = useSnapshot();
  const parts = occasions.map((occasion) => {
    const event = labels.event(occasion.event);
    // The year is enough here, as under the places of a life.
    const date = yearOfEvent(occasion.event)?.toString();
    const principals = principalsOf(snapshot, occasion.event).filter(
      (id) => id !== personId
    );
    let text = date ? t("circle.atDated", { date, event }) : event;
    if (occasion.side === "ours" && principals.length > 0) {
      const name = principals.map((id) => labels.person(id)).join(" & ");
      text = date
        ? t("circle.atOfDated", { date, event, name })
        : t("circle.atOf", { event, name });
    }
    const sameKind =
      occasion.role === group.role &&
      occasion.side === group.side &&
      (occasion.role !== "witness" ||
        isWedding(occasion.event) === group.wedding) &&
      !occasion.roleDetail?.trim();
    if (sameKind) {
      return text;
    }
    // Words of the group's own kind ("Vormund") are its title already.
    if (group.words && occasion.roleDetail?.trim() === group.words) {
      return text;
    }
    return t("circle.asRole", {
      occasion: text,
      role: occasionWord(
        t,
        occasion,
        occasion.side === "ours" ? sexOf(snapshot, personId) : sex
      ),
    });
  });
  return parts.join(" · ");
};

/** Someone the entries name next to the person, who is in the tree. */
export const CirclePersonRow = ({
  entry,
  group,
  personId,
}: {
  entry: CirclePerson;
  group: CircleGroup;
  personId: string;
}) => {
  const snapshot = useSnapshot();
  return (
    <KinRow
      below={
        <OccasionLine
          group={group}
          occasions={entry.occasions}
          personId={personId}
          sex={sexOf(snapshot, entry.personId)}
        />
      }
      morphSlot="circle"
      personId={entry.personId}
    />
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

/**
 * A row in the shape of `KinRow` for someone who is no person of the
 * tree: a name as an entry wrote it, its place for a portrait dashed
 * like an empty place on the tree.
 */
const NameRow = ({
  name,
  end,
  below,
}: {
  name: string;
  end?: ReactNode;
  below: ReactNode;
}) => (
  <li className="flex min-w-0 flex-col">
    <div className="flex min-w-0 items-center gap-1">
      <span className="flex min-w-0 flex-1 items-center gap-2 py-1">
        <span
          aria-hidden="true"
          className="border-input size-6 shrink-0 rounded-full border border-dashed"
        />
        <span className="min-w-0 truncate">{name}</span>
      </span>
      {end}
    </div>
    <div className="text-muted-foreground ps-8 pb-1 text-xs">{below}</div>
  </li>
);

/** A name from the entries that no person stands for yet. */
export const CircleNameRow = ({
  name,
  group,
  personId,
}: {
  name: CircleName;
  group: CircleGroup;
  personId: string;
}) => {
  const { t } = useTranslation("persons");
  const editing = useEditing();
  return (
    <NameRow
      below={
        <OccasionLine
          group={group}
          occasions={name.occasions}
          personId={personId}
          sex={null}
        />
      }
      end={
        editing ? (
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
        ) : null
      }
      name={t("circle.phrase", { name: name.phrase })}
    />
  );
};
