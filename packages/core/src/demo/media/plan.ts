import type { TranscriptionStatus } from "../../schema";
import { ageAt, exactDay, yearOfJdn, yearsToDays } from "../kit/dates";
import type { Rng } from "../kit/prng";
import { placeLabelOf } from "../large/places";
import type { DemoCatalog, FamilyInfo, PersonInfo } from "../model";
import type { PortraitAsset } from "../options";
import type { CitedRecord } from "../sources";
import {
  certificateOf,
  documentSlug,
  letterOf,
  passengerListOf,
  registerCardPng,
  registerFacsimile,
  transcriptPdf,
} from "./documents";
import type { DocumentSubject } from "./documents";
import { createPortraitPicker } from "./photos";
import {
  gravestoneOf,
  groupPhotoOf,
  portraitOf,
  weddingPhotoOf,
} from "./pictures";
import { placePictureOf } from "./scenery";
import type { SceneKind } from "./scenery";
import type { MediaDraft } from "./types";

/*
 * Decides which media a demo tree gets: who has a portrait, which couples a
 * wedding photo, which register entries a facsimile. Every decision is
 * drawn from a stream forked by the record's id, so the result does not
 * depend on the order of the catalogue.
 */

export interface MediaShares {
  /** Share of non-showcase persons with a portrait. */
  portrait: number;
  wedding: number;
  group: number;
  gravestone: number;
  /** Share of transcribed citations with a facsimile. */
  document: number;
  /** Share of showcase persons with a gravestone. */
  showcaseGravestone: number;
}

export interface PlacePicture {
  id: string;
  label: string;
  scene: SceneKind;
}

export interface MediaPlanInput {
  catalog: DemoCatalog;
  cited: readonly CitedRecord[];
  rng: Rng;
  places: readonly PlacePicture[];
  shares: MediaShares;
  /** Real portrait pictures to hand out; without it all are generated. */
  portraits?: readonly PortraitAsset[];
  /** Give everyone a picture of their own as far as the pool lasts. */
  distinctPortraits?: boolean;
}

const MIN_PORTRAIT_YEARS = 3;
const WEDDING_PHOTOS_FROM = 1850;
const GROUP_PHOTOS_FROM = 1862;
const GROUP_PHOTOS_UNTIL = 2025;
const GROUP_YEARS_AFTER_WEDDING = 14;
const GRAVESTONES_FROM = 1780;

const planPortraits = (input: MediaPlanInput): MediaDraft[] => {
  const drafts: MediaDraft[] = [];
  const picker =
    input.portraits && input.portraits.length > 0
      ? createPortraitPicker(input.portraits, input.distinctPortraits)
      : undefined;
  for (const person of input.catalog.persons.values()) {
    const rng = input.rng.fork(`portrait:${person.id}`);
    const lived =
      person.birth !== null &&
      (person.death === null ||
        person.death - person.birth > yearsToDays(MIN_PORTRAIT_YEARS));
    const wanted =
      person.label !== "" &&
      (person.showcase || (lived && rng.chance(input.shares.portrait)));
    const draft = wanted ? portraitOf(person, rng, picker) : null;
    if (draft) {
      drafts.push(draft);
    }
  }
  return drafts;
};

const partnersOf = (catalog: DemoCatalog, family: FamilyInfo): PersonInfo[] =>
  family.partnerIds
    .map((id) => catalog.persons.get(id))
    .filter((person) => person !== undefined);

const isShowcaseFamily = (partners: readonly PersonInfo[]): boolean =>
  partners.length > 0 && partners.every((person) => person.showcase);

const planFamilyPhotos = (input: MediaPlanInput): MediaDraft[] => {
  const { catalog, shares } = input;
  const drafts: MediaDraft[] = [];
  for (const family of catalog.families) {
    const rng = input.rng.fork(`family:${family.id}`);
    const partners = partnersOf(catalog, family);
    const showcase = isShowcaseFamily(partners);
    const year = family.marriage === null ? 0 : yearOfJdn(family.marriage);
    if (
      year >= WEDDING_PHOTOS_FROM &&
      (showcase || rng.chance(shares.wedding))
    ) {
      const wedding = weddingPhotoOf(family, partners, rng);
      if (wedding) {
        drafts.push(wedding);
      }
    }
    const groupYear = year + GROUP_YEARS_AFTER_WEDDING;
    const inRange =
      groupYear >= GROUP_PHOTOS_FROM && groupYear <= GROUP_PHOTOS_UNTIL;
    if (inRange && (showcase || rng.chance(shares.group))) {
      const children = family.childIds
        .map((id) => catalog.persons.get(id))
        .filter((person) => person !== undefined);
      const group = groupPhotoOf(
        family,
        [...partners, ...children],
        groupYear,
        rng
      );
      if (group) {
        drafts.push(group);
      }
    }
  }
  return drafts;
};

const planGravestones = (input: MediaPlanInput): MediaDraft[] => {
  const { catalog, shares } = input;
  const drafts: MediaDraft[] = [];
  for (const [personId, eventIds] of catalog.deathEvents) {
    const person = catalog.persons.get(personId);
    const rng = input.rng.fork(`grave:${personId}`);
    const share = person?.showcase
      ? shares.showcaseGravestone
      : shares.gravestone;
    const isRecent =
      person?.death !== null &&
      person?.death !== undefined &&
      yearOfJdn(person.death) >= GRAVESTONES_FROM;
    if (person && person.label !== "" && isRecent && rng.chance(share)) {
      const draft = gravestoneOf(person, eventIds, rng);
      if (draft) {
        drafts.push(draft);
      }
    }
  }
  return drafts;
};

const STATUSES: readonly TranscriptionStatus[] = [
  "manual",
  "verified",
  "ai_draft",
];
const PNG_EVERY = 9;
const PDF_EVERY = 31;
const LETTER_CHANCE = 0.5;
const LETTER_DELAY_DAYS = 80;

const subjectOf = (cited: CitedRecord, rng: Rng): DocumentSubject => ({
  date: exactDay(cited.record.jdn),
  heading: cited.sourceTitle,
  page: cited.page,
  slug: documentSlug(cited.sourceTitle, cited.page),
  status: rng.pick(STATUSES),
  targets: [
    { id: cited.citationId, kind: "citation" },
    ...cited.record.eventIds.map((id) => ({ id, kind: "event" as const })),
    { id: cited.sourceId, kind: "source" },
  ],
  text: cited.transcription,
  title: `${cited.sourceTitle}, ${cited.page}`,
});

const LETTER_TEXT =
  "Liebe Eltern und Geschwister! Nach langer Fahrt sind wir, Gott sei Dank, gesund in der neuen Heimat angekommen. Das Land ist gut und der Boden schwarz, aber die Arbeit ist hart und der Winter streng. Wir haben vierzig Acker gekauft und ein Blockhaus gebaut. Grüßt alle im Dorf und schreibt bald, wie es um die Ernte steht.";

const signatureOf = (person: PersonInfo): string =>
  person.sex === "F"
    ? `Eure treue Tochter ${person.given}.`
    : `Euer treuer Sohn ${person.given}.`;

const passageDrafts = (
  input: MediaPlanInput,
  cited: CitedRecord,
  rng: Rng
): MediaDraft[] => {
  const person = input.catalog.persons.get(cited.record.personIds[0] ?? "");
  if (!person) {
    return [];
  }
  const subject = subjectOf(cited, rng);
  const age =
    person.birth === null ? "" : String(ageAt(person.birth, cited.record.jdn));
  const drafts = [
    passengerListOf(
      { ...subject, slug: `${subject.slug}-${person.id.slice(-6)}` },
      {
        age,
        destination: "Amerika",
        name: `${person.surname}, ${person.given}`,
        origin: placeLabelOf(person.home),
      },
      rng
    ),
  ];
  if (age !== "" && Number(age) >= 20 && rng.chance(LETTER_CHANCE)) {
    const day = cited.record.jdn + LETTER_DELAY_DAYS;
    drafts.push(
      letterOf({
        date: exactDay(day),
        heading: "Auswandererbrief",
        page: `im ${yearOfJdn(day)}`,
        slug: `${person.id.slice(-8)}-${yearOfJdn(day)}`,
        status: "manual",
        targets: [{ id: person.id, kind: "person" }],
        text: `${LETTER_TEXT} ${signatureOf(person)}`,
        title: `Brief von ${person.label} an die Familie, ${yearOfJdn(day)}`,
      })
    );
  }
  return drafts;
};

const documentOf = (
  cited: CitedRecord,
  index: number,
  rng: Rng
): MediaDraft => {
  const subject = subjectOf(cited, rng);
  if (index % PDF_EVERY === PDF_EVERY - 1) {
    return transcriptPdf(subject);
  }
  if (index % PNG_EVERY === PNG_EVERY - 1) {
    return registerCardPng(subject, rng);
  }
  return cited.sourceType === "civil_register"
    ? certificateOf(subject, rng)
    : registerFacsimile(subject, rng);
};

const planDocuments = (input: MediaPlanInput): MediaDraft[] => {
  const drafts: MediaDraft[] = [];
  let index = 0;
  for (const cited of input.cited) {
    const rng = input.rng.fork(`document:${cited.citationId}`);
    if (cited.record.kind === "passage") {
      drafts.push(...passageDrafts(input, cited, rng));
    } else if (
      cited.transcription !== null &&
      rng.chance(input.shares.document)
    ) {
      drafts.push(documentOf(cited, index, rng));
      index += 1;
    }
  }
  return drafts;
};

const planPlaces = (input: MediaPlanInput): MediaDraft[] =>
  input.places.map((place) =>
    placePictureOf(place, place.scene, input.rng.fork(`place:${place.id}`))
  );

/** All media drafts of a demo tree, in a stable order. */
export const planMedia = (input: MediaPlanInput): MediaDraft[] => [
  ...planPlaces(input),
  ...planPortraits(input),
  ...planFamilyPhotos(input),
  ...planGravestones(input),
  ...planDocuments(input),
];
