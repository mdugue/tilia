import type { EventParticipant, LifeEvent } from "../../snapshot/types";
import {
  eventLabelOfType,
  exportTagOf,
  isGenericEventTag,
  isOccurrenceTag,
} from "../shared/events.ts";
import { encodeRoleCode, encodeRoleText } from "../shared/roles.ts";
import { node, pointerNode, VOID_POINTER } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";
import {
  inSortOrder,
  isModern,
  markWritten,
  piece,
  present,
  withExtensions,
  xrefOf,
} from "./context.ts";
import type { ExportContext } from "./context.ts";
import { attachmentNodes, dateNode, placeNode } from "./details.ts";

/** GEDCOM 7: event-level `ASSO` + `ROLE`, `@VOID@` for a bare name. */
const associationNode = (
  ctx: ExportContext,
  participant: EventParticipant,
  xref: string | undefined
): GedcomNode => {
  const role = encodeRoleCode(participant);
  const children = present([
    piece("PHRASE", participant.personPhrase),
    node("ROLE", role.code, [piece("PHRASE", role.phrase)]),
    piece("_AGE", participant.age),
    piece("NOTE", participant.note),
  ]);
  return pointerNode(
    "ASSO",
    xref ?? VOID_POINTER,
    withExtensions(ctx, children, participant.extensions)
  );
};

/** GEDCOM 5.5.1: `_SHAR @I@` / `_SHAN name`, each with `ROLE`. */
const sharedNode = (
  ctx: ExportContext,
  participant: EventParticipant,
  xref: string | undefined
): GedcomNode => {
  const role = encodeRoleText(participant);
  const children = present([
    xref ? piece("PHRASE", participant.personPhrase) : undefined,
    piece("ROLE", role),
    piece("_AGE", participant.age),
    piece("NOTE", participant.note),
  ]);
  const merged = withExtensions(ctx, children, participant.extensions);
  return xref
    ? pointerNode("_SHAR", xref, merged)
    : node("_SHAN", participant.personPhrase ?? undefined, merged);
};

const participantNodes = (
  ctx: ExportContext,
  participants: readonly EventParticipant[]
): GedcomNode[] => {
  const nodes: GedcomNode[] = [];
  for (const participant of participants) {
    const xref = xrefOf(ctx, "person", participant.personId);
    if (xref || participant.personId === null) {
      markWritten(ctx, participant.id);
      nodes.push(
        isModern(ctx)
          ? associationNode(ctx, participant, xref)
          : sharedNode(ctx, participant, xref)
      );
    }
  }
  return nodes;
};

/**
 * A description of one line goes out as the event's own descriptor (`TYPE`)
 * where the event has no label there: GEDCOM's place for "Hausgeburt" or
 * "Dr. phil.". A longer one is a note marked `_DESC`.
 */
const MAX_TYPE_LENGTH = 90;

const typeDescription = (event: LifeEvent, tag: string): string | undefined => {
  const { description } = event;
  // TYPE stands once under an event and not under NO, and 5.5.1 allows
  // 90 characters; anything else stays a note marked `_DESC`.
  const fits =
    !isGenericEventTag(tag) &&
    event.type !== "custom" &&
    !event.isNegated &&
    description !== null &&
    description.length <= MAX_TYPE_LENGTH &&
    !description.includes("\n") &&
    !event.extensions?.some((extension) => extension.tag === "TYPE");
  return fits ? description : undefined;
};

/** TYPE: the label of a generic event, or of a custom tag that has one. */
const typeNode = (event: LifeEvent, tag: string): GedcomNode | undefined => {
  if (isGenericEventTag(tag)) {
    return piece("TYPE", event.customLabel ?? eventLabelOfType(event.type));
  }
  const description = typeDescription(event, tag);
  if (description) {
    return node("TYPE", description);
  }
  const hasLabel = event.type === "custom" && event.customLabel !== tag;
  return hasLabel ? piece("TYPE", event.customLabel) : undefined;
};

const DETAIL_TAGS: ReadonlySet<string> = new Set(["DATE", "PLAC"]);

interface EventScope {
  isFamily: boolean;
  /** The participant row of the person the event is written under. */
  principal?: EventParticipant;
  /** True when `_PRIM Y` is needed to keep this event the primary one. */
  needsPrimaryFlag: boolean;
}

/** One event or attribute structure, `NO <tag>` when it is negated. */
const eventNode = (
  ctx: ExportContext,
  event: LifeEvent,
  scope: EventScope
): GedcomNode => {
  const tag = exportTagOf(event, scope.isFamily);
  const { principal } = scope;
  const others = inSortOrder(
    ctx.snapshot.participantsByEvent.get(event.id)
  ).filter((participant) => participant.id !== principal?.id);
  const extensions = [
    ...(event.extensions ?? []),
    ...(principal?.extensions ?? []),
  ];
  const children = withExtensions(
    ctx,
    present([
      typeNode(event, tag),
      dateNode(ctx, event.dateValue),
      placeNode(ctx, event.placeId, extensions),
      piece("ADDR", event.address),
      piece("AGNC", event.agency),
      piece("CAUS", event.cause),
      piece("AGE", principal?.age),
      piece("UID", event.uid),
      scope.needsPrimaryFlag ? node("_PRIM", "Y") : undefined,
      event.description && !typeDescription(event, tag)
        ? node("NOTE", event.description, [node("_DESC", "Y")])
        : undefined,
      ...participantNodes(ctx, others),
      ...attachmentNodes(ctx, "event", event.id),
    ]),
    extensions
  );
  markWritten(ctx, event.id);
  if (principal) {
    markWritten(ctx, principal.id);
  }
  if (event.isNegated) {
    return node("NO", tag, children);
  }
  const isBare = !children.some((child) => DETAIL_TAGS.has(child.tag));
  const flag = isBare && isOccurrenceTag(tag) ? "Y" : undefined;
  return node(tag, event.value ?? flag, children);
};

/** Events in file order with their scope: `_PRIM Y` only where needed. */
export const eventNodes = (
  ctx: ExportContext,
  entries: readonly { event: LifeEvent; principal?: EventParticipant }[],
  isFamily: boolean
): GedcomNode[] => {
  const firstOfType = new Set<string>();
  return entries.map(({ event, principal }) => {
    const isFirst = !event.isNegated && !firstOfType.has(event.type);
    if (!event.isNegated) {
      firstOfType.add(event.type);
    }
    return eventNode(ctx, event, {
      isFamily,
      needsPrimaryFlag: event.isPrimary && !isFirst,
      principal,
    });
  });
};
