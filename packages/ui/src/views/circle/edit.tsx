import {
  addAssociation,
  addEvent,
  addParticipant,
  addPerson,
  principalEvent,
} from "@urahn/core";
import type { ParticipantRole, TreeSnapshot } from "@urahn/core";
import { PlusIcon } from "lucide-react";
import { useEffect, useMemo } from "react";
import type { CSSProperties } from "react";
import { create } from "zustand";

import { CanvasItem } from "../../components/canvas/canvas-parts";
import { nameFromText } from "../../components/person-picker/create";
import { PersonPickerDialog } from "../../components/person-picker/dialog";
import { useTranslation } from "../../i18n";
import { yearOfEvent } from "../../lib/event-year";
import { useLabels } from "../../lib/labels";
import { change } from "../../lib/run";
import { useSnapshot } from "../../state/app";
import { marriageOf } from "../person/relatives";
import { useTreeEditing } from "../tree/root";

/*
 * The Umfeld while the tree is edited: four kinds of empty places stand in
 * the gaps of its ring, and each adds someone where they belong (ADR 014):
 * godparents to the baptism (or the birth), witnesses to each marriage,
 * friends and neighbours as ties. All of it joins the tree's draft.
 */

export type CircleSlotKind = Extract<
  ParticipantRole,
  "godparent" | "witness" | "friend" | "neighbor"
>;

/** Friends and neighbours are ties of the person, not people at an event. */
const isTie = (kind: CircleSlotKind): kind is "friend" | "neighbor" =>
  kind === "friend" || kind === "neighbor";

export interface CircleSlot {
  key: string;
  kind: CircleSlotKind;
  /** The event they are added to; none yet for godparents without one. */
  eventId: string | null;
  /** The year of the marriage, for witnesses. */
  year: number | null;
  /** Whom the marriage was with, for witnesses. */
  partnerId: string | null;
}

/** The empty places of a person's Umfeld, in the order they are offered. */
export const circleSlots = (
  snapshot: TreeSnapshot,
  personId: string
): CircleSlot[] => {
  const christened =
    principalEvent(snapshot, personId, ["baptism"]) ??
    principalEvent(snapshot, personId, ["birth"]);
  const slots: CircleSlot[] = [
    {
      eventId: christened?.id ?? null,
      key: "slot:godparent",
      kind: "godparent",
      partnerId: null,
      year: null,
    },
  ];
  for (const familyId of snapshot.familiesByPartner.get(personId) ?? []) {
    const marriage = marriageOf(snapshot, familyId);
    if (marriage) {
      slots.push({
        eventId: marriage.id,
        key: `slot:witness:${familyId}`,
        kind: "witness",
        partnerId:
          snapshot.partnersByFamily
            .get(familyId)
            ?.find((partner) => partner.personId !== personId)?.personId ??
          null,
        year: yearOfEvent(marriage),
      });
    }
  }
  for (const kind of ["friend", "neighbor"] as const) {
    slots.push({
      eventId: null,
      key: `slot:${kind}`,
      kind,
      partnerId: null,
      year: null,
    });
  }
  return slots;
};

interface Who {
  personId: string | null;
  personPhrase: string | null;
}

/** Writes who was chosen for a place, into the draft. */
const fill = (
  snapshot: TreeSnapshot,
  rootId: string,
  slot: CircleSlot,
  who: Who | { create: string }
): void => {
  void change((tx) => {
    const chosen: Who =
      "create" in who
        ? {
            personId: addPerson(tx, { name: nameFromText(who.create) }),
            personPhrase: null,
          }
        : who;
    if (isTie(slot.kind)) {
      if (chosen.personId) {
        addAssociation(tx, rootId, {
          associateId: chosen.personId,
          role: slot.kind,
        });
      }
      return;
    }
    // Godparents without a baptism or birth: a baptism is begun for them.
    const eventId =
      slot.eventId ?? addEvent(tx, { principalId: rootId, type: "baptism" });
    const next =
      Math.max(
        0,
        ...(snapshot.participantsByEvent.get(eventId) ?? []).map(
          (participant) => participant.sortOrder
        )
      ) + 1;
    addParticipant(tx, eventId, { ...chosen, role: slot.kind }, next);
  });
};

/**
 * Who already stands at a place and is not offered again: the people at
 * its event, or those tied to the person in the same way.
 */
const takenFor = (
  snapshot: TreeSnapshot,
  rootId: string,
  kind: CircleSlotKind | null,
  eventId: string | null
): string[] => {
  if (kind !== null && isTie(kind)) {
    return [
      ...(snapshot.associationsByPerson.get(rootId) ?? []).flatMap((tie) =>
        tie.role === kind ? [tie.associateId] : []
      ),
      ...(snapshot.associationsByAssociate.get(rootId) ?? []).flatMap((tie) =>
        tie.role === kind ? [tie.personId] : []
      ),
    ];
  }
  return eventId
    ? (snapshot.participantsByEvent.get(eventId) ?? []).flatMap((participant) =>
        participant.personId ? [participant.personId] : []
      )
    : [];
};

const usePicking = create<{ slot: CircleSlot | null }>(() => ({ slot: null }));

const closePicker = (): void => {
  usePicking.setState({ slot: null });
};

/** "Trauzeugen · 1936": what a place is for, and which marriage. */
const useSlotWord = () => {
  const { t } = useTranslation("graph");
  const labels = useLabels();
  return (slot: CircleSlot): string => {
    if (slot.kind === "witness" && slot.year !== null) {
      return t("circle.slot.witnessYear", { year: slot.year });
    }
    if (slot.kind === "witness" && slot.partnerId !== null) {
      return t("circle.slot.witnessWith", {
        partner: labels.person(slot.partnerId, "short"),
      });
    }
    return t(`circle.slot.${slot.kind}`);
  };
};

/** "Trauzeugen von Walter hinzufügen": what pressing a place does. */
const useSlotLabel = (rootId: string) => {
  const { t } = useTranslation("graph");
  const labels = useLabels();
  return (slot: CircleSlot): string => {
    const name = labels.person(rootId);
    return slot.kind === "witness" && slot.partnerId !== null
      ? t("circle.slot.witnessOfWith", {
          name,
          partner: labels.person(slot.partnerId),
        })
      : t(`circle.slot.${slot.kind}Of`, { name });
  };
};

/** A dashed place on the Umfeld's ring: a press opens the person search. */
export const SlotCard = ({
  slot,
  rootId,
  style,
}: {
  slot: CircleSlot;
  rootId: string;
  style: CSSProperties;
}) => {
  const word = useSlotWord()(slot);
  const label = useSlotLabel(rootId)(slot);
  return (
    <CanvasItem
      aria-haspopup="dialog"
      aria-label={label}
      className="border-input text-muted-foreground hover:border-foreground/50 hover:text-foreground absolute flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed bg-transparent px-3 text-sm"
      data-circle-key={slot.key}
      data-orbit="known"
      onClick={() => {
        usePicking.setState({ slot });
      }}
      style={style}
      type="button"
      value={slot.key}
    >
      <PlusIcon aria-hidden="true" className="size-4 shrink-0" />
      <span className="truncate">{word}</span>
    </CanvasItem>
  );
};

/**
 * The person search for a place of the Umfeld: somebody from the project,
 * somebody new under the name typed, or (at an event) only the name.
 */
export const CirclePicker = ({ rootId }: { rootId: string }) => {
  const snapshot = useSnapshot();
  const editing = useTreeEditing();
  const slot = usePicking((state) => state.slot);
  const label = useSlotLabel(rootId);
  useEffect(() => {
    if (!editing) {
      closePicker();
    }
  }, [editing]);
  useEffect(() => closePicker, []);
  const atEvent = slot !== null && !isTie(slot.kind);
  const eventId = slot?.eventId ?? null;
  const kind = slot?.kind ?? null;
  const exclude = useMemo(
    () => [rootId, ...takenFor(snapshot, rootId, kind, eventId)],
    [rootId, kind, eventId, snapshot]
  );
  return (
    <PersonPickerDialog
      exclude={exclude}
      onCreate={(text) => {
        if (slot) {
          fill(snapshot, rootId, slot, { create: text });
        }
      }}
      onName={
        atEvent
          ? (personPhrase) => {
              fill(snapshot, rootId, slot, { personId: null, personPhrase });
            }
          : undefined
      }
      onOpenChange={(open) => {
        if (!open) {
          closePicker();
        }
      }}
      onPick={(personId) => {
        if (slot) {
          fill(snapshot, rootId, slot, { personId, personPhrase: null });
        }
      }}
      open={slot !== null}
      title={slot ? label(slot) : ""}
    />
  );
};
