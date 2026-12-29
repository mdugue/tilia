import { pushTo } from "../../collections";
import { dateToColumns } from "../../dates";
import { mimeTypeOf } from "../../media/service";
import type { CropRect } from "../../ports";
import type { GedcomExtensionNode, mediaItems } from "../../schema";
import type { PatchValues } from "../../store/tx";
import { cropToFractions, mediumOfMimeType } from "../shared/media.ts";
import { decodeTranscriptionStatus } from "../shared/vocabulary.ts";
import { childValue, findChild, findChildren } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";
import {
  dispatch,
  newId,
  orNull,
  plainDateOf,
  preserve,
  preserveShell,
  shellNode,
  takeUid,
  warn,
} from "./context.ts";
import type {
  Handlers,
  ImportContext,
  MissingMedia,
  ResolvedMedia,
  Target,
} from "./context.ts";
import {
  baseName,
  decodeUri,
  isRemotePath,
  mediaPathKey,
} from "./media-files.ts";
import { attachNote, markedNote, plainNoteText } from "./notes.ts";

type ItemPatch = PatchValues<typeof mediaItems>;

interface ItemState {
  patch: ItemPatch;
  target: Target;
}

const AREA =
  /^\{?\s*(?<left>\d+)\s*,\s*(?<top>\d+)\s*,\s*(?<right>\d+)\s*,\s*(?<bottom>\d+)\s*\}?$/u;

/** Takes a title the item does not have yet; the same one says nothing new. */
const takeTitle = (patch: ItemPatch, titl: GedcomNode): boolean => {
  if (!titl.value || (patch.title && patch.title !== titl.value)) {
    return false;
  }
  patch.title = titl.value;
  return true;
};

const OBJECT_HANDLERS: Handlers<ItemState> = new Map([
  [
    "TITL",
    (_ctx, state, titl) =>
      titl.children.length === 0 && takeTitle(state.patch, titl),
  ],
  ["FORM", (_ctx, _state, form) => form.children.length === 0],
  ["UID", (ctx, state, uid) => takeUid(ctx, state.patch, uid)],
  [
    "_DATE",
    (_ctx, state, date) => {
      const parsed = plainDateOf(date);
      if (state.patch.dateValue || !parsed) {
        return false;
      }
      Object.assign(state.patch, dateToColumns(parsed));
      return true;
    },
  ],
  [
    "NOTE",
    (ctx, state, note) => {
      const text = plainNoteText(note);
      const transcript = markedNote(note, "_TRANSCRIPT");
      const status = decodeTranscriptionStatus(transcript?.flag);
      if (transcript && status && !state.patch.transcription) {
        state.patch.transcription = transcript.text;
        state.patch.transcriptionStatus = status;
        return true;
      }
      const { description } = state.patch;
      if (text !== undefined && (!description || description === text)) {
        state.patch.description = text;
        return true;
      }
      return attachNote(ctx, state.target, note);
    },
  ],
  ["SNOTE", (ctx, state, note) => attachNote(ctx, state.target, note)],
]);

/** FORM is derived from the file name; only unexpected details are kept. */
const formShell = (
  ctx: ImportContext,
  form: GedcomNode,
  path: string
): GedcomExtensionNode[] => {
  const medium = mediumOfMimeType(mimeTypeOf(path));
  const leftover = form.children.filter(
    (child) =>
      !(
        child.tag === "MEDI" &&
        child.value === medium &&
        child.children.length === 0
      )
  );
  return preserveShell(ctx, form, leftover);
};

/** What a FILE says that Urahn has no field for. */
const readFile = (
  ctx: ImportContext,
  file: GedcomNode,
  patch: ItemPatch
): GedcomExtensionNode[] => {
  const inner: GedcomExtensionNode[] = [];
  for (const child of file.children) {
    if (child.tag === "TITL" && takeTitle(patch, child)) {
      inner.push(...preserveShell(ctx, child, child.children));
    } else if (child.tag === "_ONAME" && child.value) {
      patch.originalName = child.value;
      inner.push(...preserveShell(ctx, child, child.children));
    } else if (child.tag === "FORM") {
      inner.push(...formShell(ctx, child, file.value ?? ""));
    } else {
      inner.push(...preserve(ctx, [child]));
    }
  }
  return inner;
};

/** Kept structures with those of `more` that are not among them already. */
const addNew = (
  kept: readonly GedcomExtensionNode[],
  more: readonly GedcomExtensionNode[]
): GedcomExtensionNode[] => {
  const known = new Set(kept.map((extension) => JSON.stringify(extension)));
  return [
    ...kept,
    ...more.filter((extension) => !known.has(JSON.stringify(extension))),
  ];
};

const isFileShell = (extension: GedcomExtensionNode): boolean =>
  extension.tag === "FILE" && Boolean(extension.shell);

interface ResolvedFile {
  file: GedcomNode;
  media: ResolvedMedia;
}

/** Two records of one file with identities of their own are two pictures. */
const isSamePicture = (known: MissingMedia, uids: readonly string[]): boolean =>
  uids.length === 0 ||
  known.uids.size === 0 ||
  uids.some((uid) => known.uids.has(uid));

/**
 * The item of a file that is named but did not come along: it is
 * catalogued without its bytes, so its title, its links and the portraits
 * it is are there, and the file can be handed in later. Without the bytes
 * a name says little: a tree has many a "Scan 1.jpg".
 */
const missingItem = (
  ctx: ImportContext,
  path: string,
  object: GedcomNode
): ResolvedMedia => {
  const key = mediaPathKey(path);
  const uids = findChildren(object, "UID").flatMap(({ value }) => value ?? []);
  const known = ctx.missingMedia
    .get(key)
    ?.find((item) => isSamePicture(item, uids));
  if (known) {
    for (const uid of uids) {
      known.uids.add(uid);
    }
    return known;
  }
  const media: MissingMedia = {
    height: null,
    isNew: true,
    mediaId: newId(),
    missingPath: path,
    uids: new Set(uids),
    width: null,
  };
  pushTo(ctx.missingMedia, key, media);
  return media;
};

const resolveFiles = (
  ctx: ImportContext,
  object: GedcomNode
): { resolved: ResolvedFile[]; missing: GedcomNode[] } => {
  const resolved: ResolvedFile[] = [];
  const missing: GedcomNode[] = [];
  for (const file of findChildren(object, "FILE")) {
    const media = ctx.mediaByPath.get(mediaPathKey(file.value ?? ""));
    // A GEDCOM 7 FILE is a URL reference; the path is what it stands for.
    const written = file.value?.trim() ?? "";
    const path = ctx.version === "7.0" ? decodeUri(written) : written;
    if (media) {
      resolved.push({ file, media });
    } else if (path === "" || isRemotePath(written)) {
      missing.push(file);
    } else {
      resolved.push({ file, media: missingItem(ctx, path, object) });
    }
  }
  return { missing, resolved };
};

/**
 * Fills the catalogue row of a file, stored or missing, from its OBJE data.
 * A second record of the same file adds what the first one did not say.
 */
const describeItem = (
  ctx: ImportContext,
  entry: ResolvedFile,
  shared: readonly GedcomNode[],
  xref: string | undefined
): void => {
  const state: ItemState = {
    patch: ctx.mediaUpdates.get(entry.media.mediaId) ?? {
      description: null,
      gedcomXref: xref ?? null,
      originalName: entry.media.missingPath ?? baseName(entry.file.value ?? ""),
      title: null,
      uid: null,
    },
    target: { id: entry.media.mediaId, kind: "media" },
  };
  const kept = state.patch.extensions ?? [];
  const inFile = addNew(
    kept.find(isFileShell)?.children ?? [],
    readFile(ctx, entry.file, state.patch)
  );
  const leftover = dispatch(ctx, state, shared, OBJECT_HANDLERS);
  state.patch.extensions = orNull([
    ...(inFile.length === 0 ? [] : [shellNode(entry.file, inFile)]),
    ...addNew(
      kept.filter((extension) => !isFileShell(extension)),
      preserve(ctx, leftover)
    ),
  ]);
  ctx.mediaUpdates.set(entry.media.mediaId, state.patch);
};

const LINK_ONLY_TAGS: ReadonlySet<string> = new Set(["FILE", "_PRIM"]);

interface MappedObject {
  items: ResolvedMedia[];
  /** Structures of a repeated object that no catalogue row took. */
  unclaimed: GedcomNode[];
}

/**
 * Maps an OBJE record or inline object: one media item per FILE that
 * names a file, with or without its bytes. Returns null when it names none.
 */
const mapMediaObject = (
  ctx: ImportContext,
  object: GedcomNode
): MappedObject | null => {
  const { missing, resolved } = resolveFiles(ctx, object);
  if (resolved.length === 0) {
    return null;
  }
  const shared = object.children.filter(
    (child) => !LINK_ONLY_TAGS.has(child.tag)
  );
  const unclaimed: GedcomNode[] = [];
  for (const [index, entry] of resolved.entries()) {
    const extras = index === 0 ? [...shared, ...missing] : [];
    const known = ctx.mediaUpdates.get(entry.media.mediaId);
    // An inline object of a known item describes this use of it.
    if (entry.media.isNew && (!known || object.xref !== undefined)) {
      describeItem(ctx, entry, extras, index === 0 ? object.xref : undefined);
    } else {
      // A title the item does not have yet belongs to this use of it.
      const titles = index === 0 ? findChildren(entry.file, "TITL") : [];
      unclaimed.push(
        ...[...extras, ...titles].filter(
          (child) =>
            child.tag !== "FORM" &&
            !(child.tag === "TITL" && child.value === known?.title)
        )
      );
    }
  }
  return { items: resolved.map((entry) => entry.media), unclaimed };
};

/** Maps all OBJE records that name a file. */
export const mapMediaRecords = (ctx: ImportContext): void => {
  for (const [xref, record] of ctx.mediaRecords) {
    const mapped = mapMediaObject(ctx, record);
    if (mapped) {
      ctx.mediaByRecord.set(xref, mapped.items);
      if (mapped.unclaimed.length > 0) {
        warn(
          ctx,
          `Media object ${xref} has the same file content as an item of the tree; its own description was not imported`
        );
      }
    } else {
      ctx.skippedMedia += 1;
    }
  }
};

interface LinkState {
  target: Target;
  media: ResolvedMedia;
  caption: string | null;
  cropRect: CropRect | null;
}

const pixels = (parent: GedcomNode, tag: string): number | undefined => {
  const text = childValue(parent, tag);
  const value = text === undefined ? Number.NaN : Number(text);
  return Number.isFinite(value) ? value : undefined;
};

const readCrop = (crop: GedcomNode, media: ResolvedMedia): CropRect | null => {
  const { height, width } = media;
  if (!(width && height)) {
    return null;
  }
  const top = pixels(crop, "TOP") ?? 0;
  const left = pixels(crop, "LEFT") ?? 0;
  return cropToFractions(
    {
      height: pixels(crop, "HEIGHT") ?? height - top,
      left,
      top,
      width: pixels(crop, "WIDTH") ?? width - left,
    },
    { height, width }
  );
};

const CROP_TAGS: ReadonlySet<string> = new Set([
  "TOP",
  "LEFT",
  "HEIGHT",
  "WIDTH",
]);

/** Family Historian `_AREA {left,top,right,bottom}` in pixels. */
const readArea = (area: GedcomNode, media: ResolvedMedia): CropRect | null => {
  const groups = AREA.exec(area.value ?? "")?.groups;
  const { height, width } = media;
  if (!(groups && width && height)) {
    return null;
  }
  const left = Number(groups.left);
  const top = Number(groups.top);
  return cropToFractions(
    {
      height: Number(groups.bottom) - top,
      left,
      top,
      width: Number(groups.right) - left,
    },
    { height, width }
  );
};

const markPrimary = (ctx: ImportContext, state: LinkState): void => {
  if (
    state.target.kind === "person" &&
    !ctx.primaryMedia.has(state.target.id)
  ) {
    ctx.primaryMedia.set(state.target.id, state.media.mediaId);
  }
};

const isYes = (flag: GedcomNode): boolean =>
  flag.value?.trim().toUpperCase() === "Y" && flag.children.length === 0;

const LINK_HANDLERS: Handlers<LinkState> = new Map([
  [
    "TITL",
    (_ctx, state, titl) => {
      if (state.caption || !titl.value || titl.children.length > 0) {
        return false;
      }
      state.caption = titl.value;
      return true;
    },
  ],
  [
    "CROP",
    (_ctx, state, crop) => {
      const rect = readCrop(crop, state.media);
      const isPlain = crop.children.every((child) => CROP_TAGS.has(child.tag));
      if (!(rect && isPlain) || state.cropRect) {
        return false;
      }
      state.cropRect = rect;
      return true;
    },
  ],
  [
    "_PRIM",
    (ctx, state, flag) => {
      ctx.marksPortraits = true;
      if (!isYes(flag) || state.target.kind !== "person") {
        return false;
      }
      markPrimary(ctx, state);
      return true;
    },
  ],
]);

const nextSortOrder = (ctx: ImportContext, target: Target): number => {
  const key = `${target.kind}:${target.id}`;
  const order = ctx.mediaSortOrders.get(key) ?? 0;
  ctx.mediaSortOrders.set(key, order + 1);
  return order;
};

const addLink = (
  ctx: ImportContext,
  target: Target,
  media: ResolvedMedia,
  details: readonly GedcomNode[]
): void => {
  const state: LinkState = { caption: null, cropRect: null, media, target };
  const leftover = dispatch(ctx, state, details, LINK_HANDLERS);
  const area = leftover.find((child) => child.tag === "_AREA");
  if (area && !state.cropRect) {
    state.cropRect = readArea(area, media);
  }
  const link = {
    caption: state.caption,
    cropRect: state.cropRect,
    extensions: orNull(preserve(ctx, leftover)),
    id: newId(),
    mediaId: media.mediaId,
    sortOrder: nextSortOrder(ctx, target),
    targetId: target.id,
    targetKind: target.kind,
  };
  ctx.rows.mediaLinks.push(link);
  if (target.kind === "person") {
    pushTo(ctx.mediaLinksByPerson, target.id, link);
  }
};

/**
 * Puts a person's portrait first among their pictures, where the export
 * writes it: programs that know no `_PRIM` take the first one (ADR 012).
 */
export const leadWithPortrait = (
  ctx: ImportContext,
  personId: string,
  portraitId: string | null
): void => {
  const links = ctx.mediaLinksByPerson.get(personId) ?? [];
  const portrait = links.find((link) => link.mediaId === portraitId);
  if (!portrait || portrait === links[0]) {
    return;
  }
  const ordered = [portrait, ...links.filter((link) => link !== portrait)];
  for (const [index, link] of ordered.entries()) {
    link.sortOrder = index;
  }
};

const attachRecord = (
  ctx: ImportContext,
  target: Target,
  reference: GedcomNode,
  pointer: string
): boolean => {
  const items = ctx.mediaByRecord.get(pointer);
  if (!items) {
    if (!ctx.mediaRecords.has(pointer)) {
      warn(
        ctx,
        `Media object ${pointer} does not exist; the link was kept as is`
      );
    }
    return false;
  }
  for (const [index, media] of items.entries()) {
    addLink(ctx, target, media, index === 0 ? reference.children : []);
  }
  return true;
};

/**
 * Links an OBJE structure (pointer or inline) to its owner. False when it
 * names no file, so the caller keeps the structure as is.
 */
export const attachMedia = (
  ctx: ImportContext,
  target: Target,
  object: GedcomNode
): boolean => {
  if (object.pointer !== undefined) {
    return attachRecord(ctx, target, object, object.pointer);
  }
  const mapped = mapMediaObject(ctx, object);
  if (!mapped) {
    ctx.skippedMedia += 1;
    return false;
  }
  const flag = findChild(object, "_PRIM");
  for (const [index, media] of mapped.items.entries()) {
    const details =
      index === 0 ? [...(flag ? [flag] : []), ...mapped.unclaimed] : [];
    addLink(ctx, target, media, details);
  }
  return true;
};

/** `_PHOTO @O1@` (FTM, RootsMagic): the preferred picture of a person. */
export const attachPhoto = (
  ctx: ImportContext,
  personId: string,
  photo: GedcomNode
): boolean => {
  ctx.marksPortraits = true;
  const media = ctx.mediaByRecord.get(photo.pointer ?? "")?.[0];
  if (!media || photo.children.length > 0) {
    return false;
  }
  ctx.primaryMedia.set(personId, media.mediaId);
  return true;
};

/** The program whose own export marks every portrait it has. */
const URAHN_SYSTEM = "URAHN";

/** The media items of this import whose stored file is an image. */
const picturesOf = (ctx: ImportContext): Set<string> => {
  const pictures = new Set<string>();
  for (const media of ctx.mediaByPath.values()) {
    if (media.isPicture) {
      pictures.add(media.mediaId);
    }
  }
  return pictures;
};

/**
 * Portraits for a file that marks none: programs that know no `_PRIM`
 * show a person's first picture as their portrait, so the import does
 * too, and prefers a picture that shows the person alone over one shared
 * with others (a couple, a class). A file that says `_PRIM` (Y or N) or
 * `_PHOTO` anywhere says which pictures are portraits, and so does a file
 * from Urahn, whose export marks each one (ADR 012); then nothing is
 * chosen.
 */
export const choosePortraits = (ctx: ImportContext): void => {
  if (ctx.marksPortraits || ctx.sourceSystem === URAHN_SYSTEM) {
    return;
  }
  const pictures = picturesOf(ctx);
  const sharedBy = new Map<string, number>();
  for (const links of ctx.mediaLinksByPerson.values()) {
    for (const mediaId of new Set(links.map((link) => link.mediaId))) {
      sharedBy.set(mediaId, (sharedBy.get(mediaId) ?? 0) + 1);
    }
  }
  for (const [personId, links] of ctx.mediaLinksByPerson) {
    const shown = links.filter((link) => pictures.has(link.mediaId));
    const portrait =
      shown.find((link) => sharedBy.get(link.mediaId) === 1) ?? shown[0];
    if (portrait) {
      ctx.primaryMedia.set(personId, portrait.mediaId);
    }
  }
};
