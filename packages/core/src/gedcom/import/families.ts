import type { GedcomExtensionNode, ParentRelation } from "../../schema";
import {
  decodeFamilyStatus,
  encodeFamilyStatus,
  decodePedigree,
  decodeRelation,
} from "../shared/vocabulary.ts";
import { childValue, findChild, VOID_POINTER } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";
import {
  dispatch,
  newId,
  orNull,
  preserve,
  preserveShell,
  shellNode,
  readAndKept,
  readRecordStamp,
  takeUid,
  warn,
} from "./context.ts";
import type {
  ChildLink,
  FamilyState,
  Handler,
  Handlers,
  ImportContext,
  MappedEvent,
  PendingFamilyRef,
} from "./context.ts";
import { commitEvents, mapEvent } from "./events.ts";
import type { EventOwner } from "./events.ts";
import { attachMedia } from "./media.ts";
import { attachNote } from "./notes.ts";
import { attachCitation } from "./sources.ts";

interface FamilyMapping {
  family: FamilyState;
  events: MappedEvent[];
}

const ownerOf = (state: FamilyMapping): EventOwner => ({
  events: state.events,
  target: state.family.target,
});

/** Slot for a partner: HUSB prefers 1, WIFE prefers 2; else the free one. */
const freeSlot = (family: FamilyState, preferred: 0 | 1): 0 | 1 | null => {
  const other = preferred === 0 ? 1 : 0;
  if (family.slots[preferred] === null) {
    return preferred;
  }
  return family.slots[other] === null ? other : null;
};

const readPartner =
  (preferred: 0 | 1): Handler<FamilyMapping> =>
  (ctx, state, partner) => {
    const { family } = state;
    const personId = ctx.personIds.get(partner.pointer ?? "");
    if (!personId) {
      if (partner.pointer !== undefined && partner.pointer !== VOID_POINTER) {
        warn(ctx, `Person ${partner.pointer} does not exist; kept as is`);
      }
      return false;
    }
    const slot = freeSlot(family, preferred);
    if (slot === null || family.slots.includes(personId)) {
      warn(ctx, `Surplus partner ${partner.pointer} in a family; kept as is`);
      return false;
    }
    family.slots[slot] = personId;
    family.extensions.push(...preserveShell(ctx, partner, partner.children));
    return true;
  };

const childLink = (family: FamilyState, childId: string): ChildLink => {
  const existing = family.children.get(childId);
  if (existing) {
    return existing;
  }
  const link: ChildLink = {
    childExtensions: [],
    childId,
    familyExtensions: [],
    id: newId(),
  };
  family.children.set(childId, link);
  return link;
};

const readChild: Handler<FamilyMapping> = (ctx, state, child) => {
  const childId = ctx.personIds.get(child.pointer ?? "");
  if (!childId) {
    if (child.pointer !== undefined && child.pointer !== VOID_POINTER) {
      warn(ctx, `Person ${child.pointer} does not exist; kept as is`);
    }
    return false;
  }
  const link = childLink(state.family, childId);
  const kept: GedcomExtensionNode[] = [];
  for (const detail of child.children) {
    const relation = decodeRelation(detail.value);
    if (detail.tag === "_FREL" && relation && !link.fatherRelation) {
      link.fatherRelation = relation;
      kept.push(...preserveShell(ctx, detail, detail.children));
    } else if (detail.tag === "_MREL" && relation && !link.motherRelation) {
      link.motherRelation = relation;
      kept.push(...preserveShell(ctx, detail, detail.children));
    } else {
      kept.push(...preserve(ctx, [detail]));
    }
  }
  if (kept.length > 0) {
    link.familyExtensions.push(shellNode(child, kept));
  }
  return true;
};

const FAMILY_HANDLERS: Handlers<FamilyMapping> = new Map([
  ["HUSB", readPartner(0)],
  ["WIFE", readPartner(1)],
  ["CHIL", readChild],
  ["UID", (ctx, state, uid) => takeUid(ctx, state.family.row, uid)],
  ["CHAN", (ctx, state, at) => readRecordStamp(ctx, state.family.row.id, at)],
  ["CREA", (ctx, state, at) => readRecordStamp(ctx, state.family.row.id, at)],
  ["NO", (ctx, state, node) => mapEvent(ctx, ownerOf(state), node, true)],
  ["NOTE", (ctx, state, note) => attachNote(ctx, state.family.target, note)],
  ["SNOTE", (ctx, state, note) => attachNote(ctx, state.family.target, note)],
  [
    "SOUR",
    (ctx, state, source) => attachCitation(ctx, state.family.target, source),
  ],
  [
    "OBJE",
    (ctx, state, object) => attachMedia(ctx, state.family.target, object),
  ],
]);

const isBareMarriageDenial = (child: GedcomNode): boolean =>
  child.tag === "NO" &&
  child.value?.trim().toUpperCase() === "MARR" &&
  child.children.length === 0;

/** Maps one FAM record; `INDI.FAMC` / `FAMS` are reconciled afterwards. */
export const mapFamily = (
  ctx: ImportContext,
  record: GedcomNode,
  id: string
): void => {
  const family: FamilyState = {
    children: new Map(),
    extensions: [],
    row: { gedcomXref: record.xref ?? null, id, type: "unknown" },
    slots: [null, null],
    target: { id, kind: "family" },
  };
  const state: FamilyMapping = { events: [], family };
  const hint = findChild(record, "_STAT");
  const hinted = decodeFamilyStatus(hint?.value);
  // A hint in Urahn's own spelling is the type itself, not vendor data.
  const isOwnHint =
    hinted !== undefined &&
    hint?.value === encodeFamilyStatus(hinted) &&
    hint.children.length === 0;
  // A bare `NO MARR` is how GEDCOM 7 says "never married": the type, not
  // an event. With details, or next to a status, it stays an event.
  const denial =
    hinted === undefined && !findChild(record, "MARR")
      ? record.children.find(isBareMarriageDenial)
      : undefined;
  const leftover = dispatch(
    ctx,
    state,
    record.children.filter(
      (child) => !(isOwnHint && child === hint) && child !== denial
    ),
    FAMILY_HANDLERS,
    (_ctx, mapping, node) => mapEvent(ctx, ownerOf(mapping), node)
  );
  const marriages = state.events.filter(
    (event) => event.row.type === "marriage"
  );
  const isMarried = marriages.some((event) => !event.row.isNegated);
  const isDenied = denial !== undefined || marriages.length > 0;
  const derived = isDenied ? "unmarried" : "unknown";
  family.row.type = hinted ?? (isMarried ? "marriage" : derived);
  // Another program's spelling ("Partners") gives the type and is kept so
  // export writes it back as it was: read, not unknown.
  if (hinted !== undefined && hint && hint.children.length === 0) {
    readAndKept(ctx, [hint]);
  }
  family.extensions.push(...preserve(ctx, leftover));
  commitEvents(ctx, ownerOf(state));
  ctx.families.set(id, family);
};

// --- Reconciling INDI.FAMC / FAMS with FAM.CHIL / HUSB / WIFE ---------------

/**
 * Citations of a parentage: Urahn's `_SOUR`, and the `SOUR` some programs
 * write there although GEDCOM has none under FAMC.
 */
const PARENTAGE_CITATION_TAGS: ReadonlySet<string> = new Set(["SOUR", "_SOUR"]);

const familyOf = (
  ctx: ImportContext,
  ref: PendingFamilyRef
): FamilyState | undefined => {
  const familyId = ctx.familyIds.get(ref.node.pointer ?? "");
  const family = familyId ? ctx.families.get(familyId) : undefined;
  if (!family && ref.node.pointer !== VOID_POINTER) {
    warn(ctx, `Family ${ref.node.pointer} does not exist; kept as is`);
  }
  return family;
};

const resolveChildRef = (ctx: ImportContext, ref: PendingFamilyRef): void => {
  const family = familyOf(ctx, ref);
  const childId = ref.person.target.id;
  if (!family) {
    ref.person.extensions.push(...preserve(ctx, [ref.node]));
    return;
  }
  if (!family.children.has(childId)) {
    warn(
      ctx,
      `${ref.node.pointer} does not list a child that names it; linked`
    );
  }
  const link = childLink(family, childId);
  const pedi = findChild(ref.node, "PEDI");
  const pedigree = decodePedigree(pedi?.value);
  const isMapped = pedigree && !link.pedigree && pedi?.children.length === 0;
  if (isMapped) {
    link.pedigree = pedigree;
  }
  const leftover = ref.node.children.filter((child) => {
    if (isMapped && child === pedi) {
      return false;
    }
    return !(
      PARENTAGE_CITATION_TAGS.has(child.tag) &&
      attachCitation(ctx, { id: link.id, kind: "family_child" }, child)
    );
  });
  link.childExtensions.push(...preserveShell(ctx, ref.node, leftover));
};

const resolvePartnerRef = (ctx: ImportContext, ref: PendingFamilyRef): void => {
  const family = familyOf(ctx, ref);
  const personId = ref.person.target.id;
  if (!family) {
    ref.person.extensions.push(...preserve(ctx, [ref.node]));
    return;
  }
  if (!family.slots.includes(personId)) {
    const slot = freeSlot(family, ref.person.row.sex === "F" ? 1 : 0);
    if (slot === null) {
      warn(ctx, `${ref.node.pointer} has no free partner slot; kept as is`);
      ref.person.extensions.push(...preserve(ctx, [ref.node]));
      return;
    }
    warn(
      ctx,
      `${ref.node.pointer} does not list a partner that names it; linked`
    );
    family.slots[slot] = personId;
  }
  ref.person.extensions.push(
    ...preserveShell(ctx, ref.node, ref.node.children)
  );
};

/** `ADOP.FAMC.ADOP HUSB|WIFE|BOTH` refines who adopted the child. */
const resolveAdoptionRef = (
  ctx: ImportContext,
  ref: PendingFamilyRef
): void => {
  const familyId = ctx.familyIds.get(ref.node.pointer ?? "");
  const family = familyId ? ctx.families.get(familyId) : undefined;
  if (family) {
    const link = childLink(family, ref.person.target.id);
    link.adoptedBy ??= (childValue(ref.node, "ADOP") ?? "BOTH").toUpperCase();
  }
};

const relationTo = (
  link: ChildLink,
  parent: "HUSB" | "WIFE"
): ParentRelation => {
  const explicit =
    parent === "HUSB" ? link.fatherRelation : link.motherRelation;
  if (explicit) {
    return explicit;
  }
  const { adoptedBy, pedigree } = link;
  if (!adoptedBy) {
    return pedigree ?? "biological";
  }
  if (adoptedBy === "BOTH" || adoptedBy === parent) {
    return "adopted";
  }
  return !pedigree || pedigree === "adopted" ? "biological" : pedigree;
};

const commitFamily = (ctx: ImportContext, family: FamilyState): void => {
  const familyId = family.target.id;
  for (const [index, personId] of family.slots.entries()) {
    if (personId) {
      ctx.rows.partners.push({
        familyId,
        id: newId(),
        personId,
        slot: index + 1,
      });
    }
  }
  let sortOrder = 0;
  for (const link of family.children.values()) {
    ctx.rows.children.push({
      childId: link.childId,
      extensions: orNull([...link.familyExtensions, ...link.childExtensions]),
      familyId,
      id: link.id,
      relationToPartner1: relationTo(link, "HUSB"),
      relationToPartner2: relationTo(link, "WIFE"),
      sortOrder,
    });
    sortOrder += 1;
  }
  family.row.extensions = orNull(family.extensions);
  ctx.rows.families.push(family.row);
};

/** Links children and partners once from both sides and writes the rows. */
export const finishFamilies = (ctx: ImportContext): void => {
  for (const ref of ctx.childRefs) {
    resolveChildRef(ctx, ref);
  }
  for (const ref of ctx.partnerRefs) {
    resolvePartnerRef(ctx, ref);
  }
  for (const ref of ctx.adoptionRefs) {
    resolveAdoptionRef(ctx, ref);
  }
  for (const family of ctx.families.values()) {
    commitFamily(ctx, family);
  }
};
