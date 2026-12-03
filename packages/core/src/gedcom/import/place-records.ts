import { dateToColumns, fromGedcom } from "../../dates";
import type { GedcomExtensionNode, places } from "../../schema";
import { LOCATION_TAG, POLITICAL_LINK } from "../shared/places.ts";
import { decodePlaceTypeHint, encodePlaceType } from "../shared/vocabulary.ts";
import { childValue, findChild, findChildren } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";
import {
  dispatch,
  newId,
  orNull,
  preserve,
  preserveShell,
  readRecordStamp,
  warn,
} from "./context.ts";
import type {
  Handler,
  Handlers,
  ImportContext,
  Row,
  Target,
} from "./context.ts";
import { attachMedia } from "./media.ts";
import { attachNote } from "./notes.ts";
import {
  addPlaceName,
  chainOf,
  parseCoordinate,
  registerPlace,
} from "./places.ts";
import { attachCitation } from "./sources.ts";

type PlaceRow = Row<typeof places>;

interface PlaceState {
  row: PlaceRow;
  target: Target;
  extensions: GedcomExtensionNode[];
  nameCount: number;
  /** The `_LOC` link that names the place this one belongs to. */
  parentLink: GedcomNode | undefined;
}

const UNNAMED_PLACE = "Unbenannter Ort";

interface NameVariant {
  language: string | null;
  dateValue: string | null;
  dateSortMin: number | null;
  dateSortMax: number | null;
}

const NO_DATE = { dateSortMax: null, dateSortMin: null, dateValue: null };

/**
 * Validity and language of a NAME that holds nothing else; undefined when
 * it carries more (abbreviations, citations), so the caller keeps it whole.
 */
const variantOf = (name: GedcomNode): NameVariant | undefined => {
  const variant: NameVariant = { ...NO_DATE, language: null };
  for (const child of name.children) {
    const isLanguage =
      child.tag === "LANG" &&
      Boolean(child.value) &&
      child.children.length === 0 &&
      variant.language === null;
    const isDate =
      child.tag === "DATE" &&
      variant.dateValue === null &&
      child.children.every((inner) => inner.tag === "PHRASE");
    const date = isDate
      ? fromGedcom(child.value ?? "", childValue(child, "PHRASE"))
      : null;
    if (isLanguage) {
      variant.language = child.value ?? null;
    } else if (date) {
      Object.assign(variant, dateToColumns(date));
    } else {
      return undefined;
    }
  }
  return variant;
};

/**
 * The first NAME is the name of the place. Every further one, and a first
 * one with a validity or a language, is one of its other names.
 */
const readName: Handler<PlaceState> = (ctx, state, name) => {
  if (!name.value || name.pointer !== undefined) {
    return false;
  }
  const isFirst = state.nameCount === 0;
  state.nameCount += 1;
  if (isFirst) {
    state.row.name = name.value;
  }
  if (isFirst && name.children.length === 0) {
    return true;
  }
  const variant = variantOf(name);
  if (!variant) {
    return false;
  }
  addPlaceName(ctx, state.row.id, { ...variant, name: name.value });
  return true;
};

const readMap: Handler<PlaceState> = (_ctx, state, map) => {
  const lat = parseCoordinate(childValue(map, "LATI"));
  const lng = parseCoordinate(childValue(map, "LONG"));
  const isPlain = map.children.every(
    (child) =>
      (child.tag === "LATI" || child.tag === "LONG") &&
      child.children.length === 0
  );
  const isFree = state.row.lat === null || state.row.lat === undefined;
  if (lat === null || lng === null || !isPlain || !isFree) {
    return false;
  }
  state.row.lat = lat;
  state.row.lng = lng;
  return true;
};

const textField =
  (key: "govId" | "uid"): Handler<PlaceState> =>
  (_ctx, state, field) => {
    if (state.row[key] || !field.value || field.children.length > 0) {
      return false;
    }
    state.row[key] = field.value;
    return true;
  };

const isPoliticalType = (child: GedcomNode): boolean =>
  child.tag === "TYPE" &&
  child.value === POLITICAL_LINK &&
  child.children.length === 0;

const readParent: Handler<PlaceState> = (ctx, state, link) => {
  const parent = ctx.placeRecords.get(link.pointer ?? "");
  if (link !== state.parentLink || !parent || parent === state.row) {
    return false;
  }
  state.row.parentId = parent.id;
  const leftover = link.children.filter((child) => !isPoliticalType(child));
  state.extensions.push(...preserveShell(ctx, link, leftover));
  return true;
};

const readOwnStamp: Handler<PlaceState> = (ctx, state, holder) =>
  readRecordStamp(ctx, state.row.id, holder);

const PLACE_HANDLERS: Handlers<PlaceState> = new Map([
  ["NAME", readName],
  ["MAP", readMap],
  ["_GOV", textField("govId")],
  ["UID", textField("uid")],
  [LOCATION_TAG, readParent],
  ["CHAN", readOwnStamp],
  ["CREA", readOwnStamp],
  ["NOTE", (ctx, state, note) => attachNote(ctx, state.target, note)],
  ["SNOTE", (ctx, state, note) => attachNote(ctx, state.target, note)],
  ["SOUR", (ctx, state, source) => attachCitation(ctx, state.target, source)],
  ["OBJE", (ctx, state, object) => attachMedia(ctx, state.target, object)],
]);

/** A link without a type counts as the political one. */
const isPolitical = (link: GedcomNode): boolean => {
  const type = findChild(link, "TYPE");
  return !type || type.value === POLITICAL_LINK;
};

/** Of several links the political one says where the place belongs. */
const parentLinkOf = (
  ctx: ImportContext,
  record: GedcomNode
): GedcomNode | undefined => {
  const links = findChildren(record, LOCATION_TAG).filter((link) =>
    ctx.placeRecords.has(link.pointer ?? "")
  );
  return links.find(isPolitical) ?? links[0];
};

const mapPlaceRecord = (
  ctx: ImportContext,
  record: GedcomNode,
  row: PlaceRow
): void => {
  const state: PlaceState = {
    extensions: [],
    nameCount: 0,
    parentLink: parentLinkOf(ctx, record),
    row,
    target: { id: row.id, kind: "place" },
  };
  const hint = findChild(record, "TYPE");
  const hinted = decodePlaceTypeHint(hint?.value);
  // A hint in Urahn's own spelling is the type itself, not vendor data.
  const isOwnHint =
    hinted !== undefined &&
    hint?.value === encodePlaceType(hinted) &&
    hint.children.length === 0;
  const children = record.children.filter(
    (child) => !(isOwnHint && child === hint)
  );
  const leftover = dispatch(ctx, state, children, PLACE_HANDLERS);
  row.name ||= record.xref ?? UNNAMED_PLACE;
  row.type = hinted ?? "other";
  row.extensions = orNull([...state.extensions, ...preserve(ctx, leftover)]);
};

/** A link that closes a circle is dropped, so every chain ends. */
const breakCircles = (ctx: ImportContext, rows: readonly PlaceRow[]): void => {
  for (const row of rows) {
    const chain = chainOf(ctx, row);
    const last = chain.at(-1);
    if (last?.parentId && chain.some((place) => place.id === last.parentId)) {
      warn(
        ctx,
        `Place ${row.gedcomXref ?? row.name} belongs to itself; the link was dropped`
      );
      row.parentId = null;
    }
  }
};

/**
 * Maps the `_LOC` records of the GEDCOM-L addendum to places, before any
 * event is read: a PLAC line with `_LOC @L1@` then finds its place, and
 * one without finds it by its names.
 */
export const mapPlaceRecords = (
  ctx: ImportContext,
  records: readonly GedcomNode[]
): void => {
  const mapped: [GedcomNode, PlaceRow][] = [];
  for (const record of records) {
    const { xref } = record;
    const isRecord = record.tag === LOCATION_TAG && xref !== undefined;
    if (isRecord && ctx.placeRecords.has(xref)) {
      warn(ctx, `Record id ${xref} is used twice; pointers go to the first`);
    } else if (isRecord) {
      const row: PlaceRow = {
        gedcomXref: xref,
        id: newId(),
        lat: null,
        lng: null,
        name: "",
        parentId: null,
      };
      ctx.placeRecords.set(xref, row);
      ctx.placeRecordNodes.add(record);
      ctx.placesById.set(row.id, row);
      mapped.push([record, row]);
    }
  }
  for (const [record, row] of mapped) {
    mapPlaceRecord(ctx, record, row);
    ctx.rows.places.push(row);
  }
  const rows = mapped.map(([, row]) => row);
  breakCircles(ctx, rows);
  for (const row of rows) {
    registerPlace(ctx, row);
  }
};
