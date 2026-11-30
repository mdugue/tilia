import type { HistoricalDate } from "../../dates";
import type { CropRect } from "../../ports";
import { aboutYear, jdnOf, yearOfJdn, yearOnly } from "../kit/dates";
import type { Rng } from "../kit/prng";
import type { FamilyInfo, PersonInfo } from "../model";
import { drawFigure, FIGURE_BOX, PALETTES, toneOf } from "./figure";
import type { Tone } from "./figure";
import type { PortraitPicker } from "./photos";
import { escapeXml, slugOf, svgDocument, wrapText } from "./svg";
import type { MediaDraft, MediaLinkDraft } from "./types";

/*
 * Generated pictures: portraits in the style of their time (a cut-paper
 * silhouette before photography, a sepia cabinet card, a black-and-white
 * print, a colour photo), wedding and family group photos with face
 * regions, and gravestones.
 */

/** "Today" for the age of living persons. */
const PICTURE_TODAY = jdnOf(2026, 1, 1);
const DAYS_PER_YEAR = 365.25;
const PHOTOGRAPHY_FROM = 1840;

const PORTRAIT = { height: 300, width: 240 } as const;
const WEDDING = { height: 400, width: 320 } as const;
const GROUP = { height: 340, width: 480 } as const;

const yearDate = (year: number): HistoricalDate => aboutYear(jdnOf(year, 6, 1));

const ageIn = (person: PersonInfo, year: number): number =>
  person.birth === null ? 30 : Math.max(0, year - yearOfJdn(person.birth));

/** Whether the person can be in a picture taken in the middle of `year`. */
const isAliveIn = (person: PersonInfo, year: number): boolean => {
  const day = jdnOf(year, 6, 1);
  const born = person.birth !== null && person.birth < day;
  const end = person.death ?? (person.living ? PICTURE_TODAY : null);
  return born && (end === null || end > day);
};

// --- Portraits -------------------------------------------------------------------

const SILHOUETTES = {
  F: "M42 12C60 8 72 22 71 40L78 54L71 56L72 63L68 66L69 73C67 82 58 84 52 84L53 95C72 99 86 110 90 132H8C11 110 24 100 36 94L35 82C24 76 15 60 18 42C6 44 2 30 12 24C16 14 30 10 42 12Z",
  M: "M40 10C58 8 70 22 70 38L78 52L70 54L72 62L68 64L69 72C68 80 58 82 52 82L52 94C70 98 84 108 88 132H8C10 108 22 98 34 92L34 80C22 72 16 58 18 40C20 22 28 12 40 10Z",
  child:
    "M44 26C60 24 70 36 69 50L74 60L68 62L69 69C67 76 60 78 54 78L54 88C68 92 78 104 80 132H16C18 106 28 94 38 88L38 78C28 72 22 60 24 46C26 34 34 27 44 26Z",
} as const;

const STYLE_LABELS: Record<Tone | "silhouette", string> = {
  colour: "Farbfoto",
  grey: "Schwarzweißfoto",
  sepia: "Kabinettfotografie",
  silhouette: "Scherenschnitt",
};

const BACKDROPS = ["#cfe0e8", "#e4d9c8", "#d5e3d0", "#e6d3d8", "#dcdcec"];

const silhouetteBody = (person: PersonInfo, age: number, rng: Rng): string => {
  let shape: string = person.sex === "F" ? SILHOUETTES.F : SILHOUETTES.M;
  if (age < 12) {
    shape = SILHOUETTES.child;
  }
  const flip = rng.chance(0.5)
    ? "translate(46 62) scale(1.5)"
    : "translate(194 62) scale(-1.5 1.5)";
  return `<rect width="240" height="300" fill="#e9dfc6"/><ellipse cx="120" cy="150" rx="94" ry="120" fill="#f8f2e2" stroke="#b6a57c" stroke-width="2"/><path d="${shape}" transform="${flip}" fill="#18130e"/>`;
};

const photoBody = (
  person: PersonInfo,
  age: number,
  year: number,
  rng: Rng
): string => {
  const tone = toneOf(year);
  const figure = drawFigure(
    { age, rng, sex: person.sex, tone, year },
    120,
    age < 12 ? 150 : 138,
    age < 12 ? 1.05 : 1.3
  );
  if (tone === "sepia") {
    return `<defs><radialGradient id="g"><stop offset="0" stop-color="#dccaa2"/><stop offset="1" stop-color="#94794f"/></radialGradient><clipPath id="c"><ellipse cx="120" cy="146" rx="90" ry="116"/></clipPath></defs><rect width="240" height="300" fill="#eadcbb"/><rect x="8" y="8" width="224" height="284" fill="none" stroke="#a58a5c"/><ellipse cx="120" cy="146" rx="90" ry="116" fill="url(#g)"/><g clip-path="url(#c)">${figure}</g>`;
  }
  if (tone === "grey") {
    return `<defs><linearGradient id="g" x2="0" y2="1"><stop offset="0" stop-color="#a9a9a9"/><stop offset="1" stop-color="#6f6f6f"/></linearGradient><clipPath id="c"><rect x="14" y="14" width="212" height="262"/></clipPath></defs><rect width="240" height="300" fill="#f4f4f1"/><rect x="14" y="14" width="212" height="262" fill="url(#g)"/><g clip-path="url(#c)">${figure}</g>`;
  }
  return `<clipPath id="c"><rect width="240" height="300"/></clipPath><rect width="240" height="300" fill="${rng.pick(BACKDROPS)}"/><g clip-path="url(#c)">${figure}</g>`;
};

const depictedAge = (person: PersonInfo, birth: number, rng: Rng): number => {
  const end = person.death ?? PICTURE_TODAY;
  const lived = Math.floor((end - birth) / DAYS_PER_YEAR);
  if (lived < 3) {
    return Math.max(0, lived);
  }
  return Math.max(1, Math.min(lived - rng.int(0, 3), rng.int(22, 62)));
};

/**
 * A portrait of the person at a seeded age, in the style of that year.
 * With a `picker` the draft also names the real picture to use instead, and
 * the picker may decide that this person has no portrait at all.
 */
export const portraitOf = (
  person: PersonInfo,
  rng: Rng,
  picker?: PortraitPicker
): MediaDraft | null => {
  if (person.birth === null) {
    return null;
  }
  const age = depictedAge(person, person.birth, rng);
  const year = yearOfJdn(person.birth) + age;
  const choice = picker?.({ age, person, rng, year });
  if (choice?.kind === "none") {
    return null;
  }
  const style = year < PHOTOGRAPHY_FROM ? "silhouette" : toneOf(year);
  const title = `${person.label}, um ${year}`;
  const body =
    style === "silhouette"
      ? silhouetteBody(person, age, rng)
      : photoBody(person, age, year, rng);
  return {
    content: {
      format: "svg",
      svg: svgDocument(PORTRAIT.width, PORTRAIT.height, title, body),
    },
    date: yearDate(year),
    description: `${STYLE_LABELS[style]}, generiertes Demobild`,
    height: PORTRAIT.height,
    kind: "portrait",
    links: [{ target: { id: person.id, kind: "person" } }],
    name: `portrait-${slugOf(person.label)}-${year}`,
    photo: choice?.kind === "photo" ? choice.asset : undefined,
    primaryFor: person.id,
    title,
    width: PORTRAIT.width,
  };
};

// --- Group pictures --------------------------------------------------------------

interface Placed {
  person: PersonInfo;
  x: number;
  y: number;
  scale: number;
  veil?: boolean;
}

const clamp = (value: number): number => Math.min(1, Math.max(0, value));

const cropOf = (
  placed: Placed,
  size: { width: number; height: number }
): CropRect => {
  const left = clamp(
    (placed.x - FIGURE_BOX.halfWidth * placed.scale) / size.width
  );
  const top = clamp((placed.y - FIGURE_BOX.top * placed.scale) / size.height);
  const right = clamp(
    (placed.x + FIGURE_BOX.halfWidth * placed.scale) / size.width
  );
  const bottom = clamp(
    (placed.y + FIGURE_BOX.bottom * placed.scale) / size.height
  );
  return { height: bottom - top, width: right - left, x: left, y: top };
};

const FRAMES: Record<Tone, { paper: string; from: string; to: string }> = {
  colour: { from: "#d8e6ee", paper: "#ffffff", to: "#b9cfb4" },
  grey: { from: "#b3b3b3", paper: "#f4f4f1", to: "#7a7a7a" },
  sepia: { from: "#dccaa2", paper: "#eadcbb", to: "#9a7f54" },
};

const sceneOf = (
  placed: readonly Placed[],
  size: { width: number; height: number },
  year: number,
  rng: Rng
): string => {
  const tone = toneOf(year);
  const frame = FRAMES[tone];
  const inset = 12;
  const figures = placed
    .map((entry) =>
      drawFigure(
        {
          age: ageIn(entry.person, year),
          rng,
          sex: entry.person.sex,
          tone,
          veil: entry.veil,
          year,
        },
        entry.x,
        entry.y,
        entry.scale
      )
    )
    .join("");
  const inner = `x="${inset}" y="${inset}" width="${size.width - inset * 2}" height="${size.height - inset * 2}"`;
  return `<defs><linearGradient id="g" x2="0" y2="1"><stop offset="0" stop-color="${frame.from}"/><stop offset="1" stop-color="${frame.to}"/></linearGradient><clipPath id="c"><rect ${inner}/></clipPath></defs><rect width="${size.width}" height="${size.height}" fill="${frame.paper}"/><rect ${inner} fill="url(#g)"/><g clip-path="url(#c)">${figures}</g>`;
};

const personLinks = (
  placed: readonly Placed[],
  size: { width: number; height: number }
): MediaLinkDraft[] =>
  placed.map((entry) => ({
    cropRect: cropOf(entry, size),
    target: { id: entry.person.id, kind: "person" },
  }));

const VEIL_FROM = 1900;

/** A wedding photo of the couple, linked to both and to the marriage. */
export const weddingPhotoOf = (
  family: FamilyInfo,
  partners: readonly PersonInfo[],
  rng: Rng
): MediaDraft | null => {
  const [first, second] = partners;
  if (!first || !second || family.marriage === null) {
    return null;
  }
  const year = yearOfJdn(family.marriage);
  const placed: Placed[] = [
    { person: first, scale: 1.12, x: 104, y: 176 },
    {
      person: second,
      scale: 1.08,
      veil: second.sex === "F" && year >= VEIL_FROM,
      x: 216,
      y: 184,
    },
  ];
  const title = `Hochzeit ${first.label} und ${second.label}, ${year}`;
  const links = personLinks(placed, WEDDING);
  links.push({ target: { id: family.id, kind: "family" } });
  if (family.marriageEventId) {
    links.push({ target: { id: family.marriageEventId, kind: "event" } });
  }
  return {
    content: {
      format: "svg",
      svg: svgDocument(
        WEDDING.width,
        WEDDING.height,
        title,
        sceneOf(placed, WEDDING, year, rng)
      ),
    },
    date: yearOnly(family.marriage),
    description: "Hochzeitsfoto, generiertes Demobild",
    height: WEDDING.height,
    kind: "wedding",
    links,
    name: `wedding-${slugOf(first.surname)}-${slugOf(second.surname)}-${year}`,
    title,
    width: WEDDING.width,
  };
};

const MAX_GROUP = 6;
const ADULT_AGE = 14;
const BACK_ROW = { scale: 0.8, y: 118 } as const;
const FRONT_ROW = { scale: 0.62, y: 236 } as const;

const rowOf = (
  persons: readonly PersonInfo[],
  row: { scale: number; y: number }
): Placed[] => {
  const step = GROUP.width / (persons.length + 1);
  return persons.map((person, index) => ({
    person,
    scale: row.scale,
    x: Math.round(step * (index + 1)),
    y: row.y,
  }));
};

/** A family portrait: adults in the back row, children in front. */
export const groupPhotoOf = (
  family: FamilyInfo,
  members: readonly PersonInfo[],
  year: number,
  rng: Rng
): MediaDraft | null => {
  const present = members
    .filter((person) => isAliveIn(person, year))
    .slice(0, MAX_GROUP);
  const adults = present.filter((person) => ageIn(person, year) >= ADULT_AGE);
  const children = present.filter((person) => ageIn(person, year) < ADULT_AGE);
  if (present.length < 3 || adults.length === 0) {
    return null;
  }
  const placed = [...rowOf(adults, BACK_ROW), ...rowOf(children, FRONT_ROW)];
  const [head] = present;
  const surname = head?.surname ?? "";
  const title = `Familie ${surname}, ${year}`;
  const links = personLinks(placed, GROUP);
  links.push({ target: { id: family.id, kind: "family" } });
  return {
    content: {
      format: "svg",
      svg: svgDocument(
        GROUP.width,
        GROUP.height,
        title,
        sceneOf(placed, GROUP, year, rng)
      ),
    },
    date: yearDate(year),
    description: `Familienbild mit ${present.length} Personen, generiertes Demobild`,
    height: GROUP.height,
    kind: "group",
    links,
    name: `family-${slugOf(surname)}-${year}-${slugOf(family.id.slice(-6))}`,
    title,
    width: GROUP.width,
  };
};

// --- Gravestones -----------------------------------------------------------------

const STONE = "M52 270V96Q52 40 120 40Q188 40 188 96V270Z";
const STONE_COLOURS = ["#9b9b96", "#8a8f8a", "#a39c8f", "#7f8487"];
const NAME_WIDTH = 16;

export const gravestoneOf = (
  person: PersonInfo,
  eventIds: readonly string[],
  rng: Rng
): MediaDraft | null => {
  if (person.death === null) {
    return null;
  }
  const born = person.birth === null ? "" : `* ${yearOfJdn(person.birth)}`;
  const died = `† ${yearOfJdn(person.death)}`;
  const title = `Grabstein ${person.label}`;
  const lines = wrapText(person.label, NAME_WIDTH)
    .slice(0, 3)
    .map(
      (line, index) =>
        `<text x="120" y="${128 + index * 22}">${escapeXml(line)}</text>`
    )
    .join("");
  const { ink } = PALETTES.grey;
  const body = `<rect width="240" height="300" fill="#dfe8ea"/><rect y="250" width="240" height="50" fill="#7d9a6a"/><path d="${STONE}" fill="${rng.pick(STONE_COLOURS)}" stroke="#5c5f5c" stroke-width="2"/><path d="M120 54V92M106 66H134" stroke="${ink}" stroke-width="4"/><g font-family="serif" font-size="17" text-anchor="middle" fill="${ink}">${lines}<text x="120" y="212" font-size="15">${escapeXml(`${born}  ${died}`.trim())}</text></g>`;
  return {
    content: {
      format: "svg",
      svg: svgDocument(PORTRAIT.width, PORTRAIT.height, title, body),
    },
    date: yearOnly(person.death),
    description: "Grabstein, generiertes Demobild",
    height: PORTRAIT.height,
    kind: "gravestone",
    links: [
      ...eventIds.map((id): MediaLinkDraft => ({
        target: { id, kind: "event" },
      })),
      { target: { id: person.id, kind: "person" } },
    ],
    name: `gravestone-${slugOf(person.label)}-${yearOfJdn(person.death)}`,
    title,
    width: PORTRAIT.width,
  };
};
