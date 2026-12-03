import type { GedcomExtensionNode, ParentRelation } from "../../schema";
import type { Family, FamilyChild, LifeEvent } from "../../snapshot/types";
import {
  decodeFamilyStatus,
  encodeFamilyStatus,
  encodePedigree,
  encodeRelation,
} from "../shared/vocabulary.ts";
import { node, pointerNode } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";
import {
  inSortOrder,
  isModern,
  markWritten,
  takeExtensions,
  withExtensions,
  xrefOf,
} from "./context.ts";
import type { ExportContext } from "./context.ts";
import { attachmentNodes } from "./details.ts";
import { eventNodes } from "./events.ts";
import { stampNodes } from "./stamps.ts";

type PartnerTag = "HUSB" | "WIFE";

const PARTNER_TAGS: ReadonlySet<string> = new Set(["HUSB", "WIFE"]);
const TAG_BY_SEX: Readonly<Record<string, PartnerTag | undefined>> = {
  F: "WIFE",
  M: "HUSB",
};

const present = (nodes: readonly (GedcomNode | undefined)[]): GedcomNode[] =>
  nodes.filter((child) => child !== undefined);

const opposite = (tag: PartnerTag): PartnerTag =>
  tag === "HUSB" ? "WIFE" : "HUSB";

/**
 * HUSB / WIFE for slot 1 and slot 2: by sex where that separates the two
 * partners, else by slot.
 */
export const partnerTags = (
  ctx: ExportContext,
  familyId: string
): [PartnerTag, PartnerTag] => {
  const partners = ctx.snapshot.partnersByFamily.get(familyId) ?? [];
  const tagOfSlot = (slot: number): PartnerTag | undefined => {
    const partner = partners.find((candidate) => candidate.slot === slot);
    const sex = partner ? ctx.snapshot.persons.get(partner.personId)?.sex : "";
    return TAG_BY_SEX[sex ?? ""];
  };
  const first = tagOfSlot(1);
  const second = tagOfSlot(2);
  if (first === second) {
    return ["HUSB", "WIFE"];
  }
  const firstTag = first ?? opposite(second ?? "WIFE");
  return [firstTag, opposite(firstTag)];
};

const partnerNodes = (
  ctx: ExportContext,
  family: Family,
  shells: readonly GedcomExtensionNode[]
): GedcomNode[] => {
  const tags = partnerTags(ctx, family.id);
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
  const { taken } = takeExtensions(
    link.extensions,
    (extension) => extension.tag === "CHIL"
  );
  const toFather =
    tags[0] === "HUSB" ? link.relationToPartner1 : link.relationToPartner2;
  const toMother =
    tags[0] === "HUSB" ? link.relationToPartner2 : link.relationToPartner1;
  const isShared = toFather === toMother;
  const isPlain = isShared && toFather === "biological";
  const needsPair = !isPlain && !(isShared && encodePedigree(toFather));
  const relations = needsPair
    ? [relationNode("_FREL", toFather), relationNode("_MREL", toMother)]
    : [];
  return pointerNode(
    "CHIL",
    xref,
    withExtensions(
      ctx,
      relations,
      taken.flatMap((shell) => shell.children ?? [])
    )
  );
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

export const familyRecord = (
  ctx: ExportContext,
  family: Family
): GedcomNode => {
  const { id } = family;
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
  const tags = partnerTags(ctx, id);
  const events = inSortOrder(ctx.snapshot.eventsByFamily.get(id));
  const marriages = events.filter((event) => event.type === "marriage");
  const children = present([
    ...partnerNodes(ctx, family, taken),
    ...inSortOrder(ctx.snapshot.childrenByFamily.get(id)).map((link) =>
      childNode(ctx, link, tags)
    ),
    statusNode(ctx, family, marriages),
    family.uid ? node("UID", family.uid) : undefined,
    ...eventNodes(
      ctx,
      events.map((event) => ({ event })),
      true
    ),
    ...attachmentNodes(ctx, "family", id),
    ...stampNodes(ctx, family),
  ]);
  return {
    ...node("FAM", undefined, withExtensions(ctx, children, rest)),
    xref: xrefOf(ctx, "family", id),
  };
};
