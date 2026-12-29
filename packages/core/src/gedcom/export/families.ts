import type { GedcomExtensionNode, ParentRelation } from "../../schema";
import type { Family, FamilyChild, LifeEvent } from "../../snapshot/types";
import { partnerTags } from "../shared/partners.ts";
import type { PartnerTag } from "../shared/partners.ts";
import {
  decodeFamilyStatus,
  encodeFamilyStatus,
  encodePedigree,
  encodeRelation,
} from "../shared/vocabulary.ts";
import { node, pointerNode } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";
import {
  hasExtension,
  inSortOrder,
  isHeldBack,
  isModern,
  markWritten,
  present,
  takeExtensions,
  withExtensions,
  xrefOf,
} from "./context.ts";
import type { ExportContext } from "./context.ts";
import { attachmentNodes } from "./details.ts";
import { eventNodes } from "./events.ts";
import { stampNodes, uidNode } from "./stamps.ts";

const PARTNER_TAGS: ReadonlySet<string> = new Set(["HUSB", "WIFE"]);

const partnerNodes = (
  ctx: ExportContext,
  family: Family,
  shells: readonly GedcomExtensionNode[]
): GedcomNode[] => {
  const tags = partnerTags(ctx.snapshot, family.id);
  const nodes: GedcomNode[] = [];
  for (const partner of ctx.snapshot.partnersByFamily.get(family.id) ?? []) {
    const xref = xrefOf(ctx, "person", partner.personId);
    const tag = tags[partner.slot - 1];
    if (xref && tag) {
      markWritten(ctx, partner.id);
      const own = shells.filter((shell) => shell.pointer === xref);
      nodes.push(
        pointerNode(
          tag,
          xref,
          withExtensions(
            ctx,
            [],
            own.flatMap((shell) => shell.children ?? [])
          )
        )
      );
    }
  }
  return nodes.toSorted((left, right) => left.tag.localeCompare(right.tag));
};

const relationNode = (tag: string, relation: ParentRelation): GedcomNode =>
  node(tag, encodeRelation(relation));

/** CHIL, with `_FREL` / `_MREL` where one PEDI value cannot say it. */
const childNode = (
  ctx: ExportContext,
  link: FamilyChild,
  tags: readonly [PartnerTag, PartnerTag]
): GedcomNode | undefined => {
  const xref = xrefOf(ctx, "person", link.childId);
  if (!xref) {
    return undefined;
  }
  markWritten(ctx, link.id);
  const kept = takeExtensions(
    link.extensions,
    (extension) => extension.tag === "CHIL"
  ).taken.flatMap((shell) => shell.children ?? []);
  const toFather =
    tags[0] === "HUSB" ? link.relationToPartner1 : link.relationToPartner2;
  const toMother =
    tags[0] === "HUSB" ? link.relationToPartner2 : link.relationToPartner1;
  const isShared = toFather === toMother;
  const isPlain = isShared && toFather === "biological";
  const hasDetails = hasExtension(kept, "_FREL") || hasExtension(kept, "_MREL");
  const needsPair =
    hasDetails || (!isPlain && !(isShared && encodePedigree(toFather)));
  const relations = needsPair
    ? [relationNode("_FREL", toFather), relationNode("_MREL", toMother)]
    : [];
  return pointerNode("CHIL", xref, withExtensions(ctx, relations, kept));
};

/**
 * The type of the union, only when it does not follow from the events and
 * hints: GEDCOM 7 says "never married" with `NO MARR`, everything else is
 * the `_STAT` other programs write too.
 */
const statusNode = (
  ctx: ExportContext,
  family: Family,
  marriages: readonly LifeEvent[]
): GedcomNode | undefined => {
  const hint = family.extensions?.find(
    (extension) => extension.tag === "_STAT"
  );
  const isMarried = marriages.some((event) => !event.isNegated);
  const derived = marriages.length > 0 ? "unmarried" : "unknown";
  const implied =
    decodeFamilyStatus(hint?.value) ?? (isMarried ? "marriage" : derived);
  if (implied === family.type) {
    return undefined;
  }
  const isDenial =
    isModern(ctx) && family.type === "unmarried" && !hint && !isMarried;
  return isDenial
    ? node("NO", "MARR")
    : node("_STAT", encodeFamilyStatus(family.type));
};

/**
 * Whether both partners stay out of a file without the living. The record
 * then only joins the children that are in it: the wedding, its notes and
 * pictures are the couple's.
 */
const isCoupleLeftOut = (ctx: ExportContext, familyId: string): boolean => {
  const partners = ctx.snapshot.partnersByFamily.get(familyId) ?? [];
  return (
    Boolean(ctx.options.excludeLiving) &&
    partners.length > 0 &&
    partners.every((partner) => !xrefOf(ctx, "person", partner.personId))
  );
};

export const familyRecord = (
  ctx: ExportContext,
  family: Family
): GedcomNode => {
  const { id } = family;
  const xref = xrefOf(ctx, "family", id);
  const partnerXrefs = new Set(
    (ctx.snapshot.partnersByFamily.get(id) ?? []).map((partner) =>
      xrefOf(ctx, "person", partner.personId)
    )
  );
  const { rest, taken } = takeExtensions(
    family.extensions,
    (extension) =>
      PARTNER_TAGS.has(extension.tag) &&
      extension.value === undefined &&
      extension.pointer !== undefined &&
      partnerXrefs.has(extension.pointer)
  );
  const tags = partnerTags(ctx.snapshot, id);
  const childNodes = (ctx.snapshot.childrenByFamily.get(id) ?? []).map((link) =>
    childNode(ctx, link, tags)
  );
  if (isCoupleLeftOut(ctx, id)) {
    const children = present([
      ...childNodes,
      uidNode(family),
      ...stampNodes(ctx, family),
    ]);
    return { ...node("FAM", undefined, children), xref };
  }
  const events = inSortOrder(ctx.snapshot.eventsByFamily.get(id));
  // Also one that is held back: `_STAT` must not tell of it instead.
  const marriages = events.filter((event) => event.type === "marriage");
  const children = present([
    ...partnerNodes(ctx, family, taken),
    ...childNodes,
    statusNode(ctx, family, marriages),
    uidNode(family),
    ...eventNodes(
      ctx,
      events
        .filter((event) => !isHeldBack(ctx.options, event))
        .map((event) => ({ event })),
      true
    ),
    ...attachmentNodes(ctx, "family", id),
    ...stampNodes(ctx, family),
  ]);
  return {
    ...node("FAM", undefined, withExtensions(ctx, children, rest)),
    xref,
  };
};
