import { aboutYear, jdnOf } from "../kit/dates";
import type { Rng } from "../kit/prng";
import { toneOf } from "./figure";
import type { Tone } from "./figure";
import { slugOf, svgDocument } from "./svg";
import type { MediaDraft } from "./types";

/*
 * Generated views of places: a church, a village, a house and a town, as a
 * sepia postcard, a black-and-white print or a colour photo.
 */

const SIZE = { height: 280, width: 400 } as const;

interface Inks {
  sky: string;
  ground: string;
  wall: string;
  roof: string;
  dark: string;
  green: string;
}

const INKS: Record<Tone, Inks> = {
  colour: {
    dark: "#3a3028",
    green: "#5f8a52",
    ground: "#9fba7c",
    roof: "#a8483a",
    sky: "#cfe4f2",
    wall: "#f2ead8",
  },
  grey: {
    dark: "#2b2b2b",
    green: "#6e6e6e",
    ground: "#9a9a9a",
    roof: "#555",
    sky: "#dedede",
    wall: "#f0f0f0",
  },
  sepia: {
    dark: "#3d2c1c",
    green: "#8a7650",
    ground: "#b89f72",
    roof: "#6e553a",
    sky: "#eadcbb",
    wall: "#f3e9d0",
  },
};

export type SceneKind = "church" | "village" | "house" | "town";

const backdrop = (inks: Inks): string =>
  `<rect width="400" height="280" fill="${inks.sky}"/><path d="M0 210Q110 170 220 205T400 190V280H0Z" fill="${inks.ground}"/>`;

const tree = (inks: Inks, x: number, y: number): string =>
  `<path d="M${x} ${y}v-18" stroke="${inks.dark}" stroke-width="3"/><circle cx="${x}" cy="${y - 28}" r="15" fill="${inks.green}"/>`;

const house = (inks: Inks, x: number, y: number, size: number): string => {
  const half = size / 2;
  return `<path d="M${x - half} ${y}v-${size * 0.6}h${size}v${size * 0.6}Z" fill="${inks.wall}" stroke="${inks.dark}"/><path d="M${x - half - 4} ${y - size * 0.6}L${x} ${y - size * 1.15}L${x + half + 4} ${y - size * 0.6}Z" fill="${inks.roof}"/>`;
};

const church = (inks: Inks, rng: Rng, x: number, y: number): string => {
  const spire = rng.chance(0.35)
    ? `<path d="M${x - 22} ${y - 120}Q${x - 30} ${y - 150} ${x} ${y - 172}Q${x + 30} ${y - 150} ${x + 22} ${y - 120}Z" fill="${inks.roof}"/>`
    : `<path d="M${x - 24} ${y - 120}L${x} ${y - 190}L${x + 24} ${y - 120}Z" fill="${inks.roof}"/>`;
  return `<rect x="${x + 22}" y="${y - 70}" width="130" height="70" fill="${inks.wall}" stroke="${inks.dark}"/><path d="M${x + 16} ${y - 70}L${x + 40} ${y - 104}H${x + 140}L${x + 158} ${y - 70}Z" fill="${inks.roof}"/><rect x="${x - 22}" y="${y - 120}" width="44" height="120" fill="${inks.wall}" stroke="${inks.dark}"/>${spire}<path d="M${x} ${y - 204}v22M${x - 7} ${y - 196}h14" stroke="${inks.dark}" stroke-width="2"/><g fill="${inks.dark}"><path d="M${x - 6} ${y}v-22q6-8 12 0v22Z"/><circle cx="${x}" cy="${y - 92}" r="6"/><path d="M${x + 50} ${y - 22}v-24q6-8 12 0v24ZM${x + 84} ${y - 22}v-24q6-8 12 0v24ZM${x + 118} ${y - 22}v-24q6-8 12 0v24Z"/></g>`;
};

const timbered = (inks: Inks): string =>
  `<rect x="90" y="120" width="220" height="110" fill="${inks.wall}" stroke="${inks.dark}" stroke-width="2"/><path d="M76 120L200 44L324 120Z" fill="${inks.roof}"/><path d="M90 175H310M160 120V230M240 120V230M90 120L160 175M310 120L240 175M160 175L200 230M240 175L200 230" stroke="${inks.dark}" stroke-width="3" fill="none"/><g fill="${inks.dark}"><rect x="108" y="134" width="30" height="28"/><rect x="186" y="134" width="30" height="28"/><rect x="262" y="134" width="30" height="28"/><rect x="186" y="190" width="28" height="40"/></g>`;

const town = (inks: Inks, rng: Rng): string => {
  let out = "";
  for (let x = 10; x < 390; x += 38) {
    const height = rng.int(50, 120);
    out += `<rect x="${x}" y="${220 - height}" width="34" height="${height}" fill="${inks.wall}" stroke="${inks.dark}"/><path d="M${x - 2} ${220 - height}L${x + 17} ${200 - height}L${x + 36} ${220 - height}Z" fill="${inks.roof}"/>`;
  }
  return `${out}<rect x="186" y="60" width="26" height="160" fill="${inks.wall}" stroke="${inks.dark}"/><path d="M182 60L199 14L216 60Z" fill="${inks.roof}"/>`;
};

const village = (inks: Inks, rng: Rng): string => {
  let out = church(inks, rng, 250, 200).replaceAll('stroke-width="2"', "");
  out = `<g transform="translate(140 96) scale(.52)">${out}</g>`;
  for (let index = 0; index < 6; index += 1) {
    out += house(
      inks,
      40 + index * 62 + rng.int(-8, 8),
      rng.int(214, 246),
      rng.int(36, 52)
    );
  }
  return out + tree(inks, 28, 236) + tree(inks, 372, 226);
};

const SCENES: Record<SceneKind, (inks: Inks, rng: Rng) => string> = {
  church: (inks, rng) => church(inks, rng, 130, 232) + tree(inks, 340, 232),
  house: (inks) => timbered(inks) + tree(inks, 44, 236) + tree(inks, 356, 236),
  town,
  village,
};

const DESCRIPTIONS: Record<SceneKind, string> = {
  church: "Ansicht der Kirche",
  house: "Ansicht des Gebäudes",
  town: "Stadtansicht",
  village: "Ortsansicht",
};

const POSTCARD_YEARS = [1885, 1995] as const;

/** A picture of a place, linked to it. */
export const placePictureOf = (
  place: { id: string; label: string },
  kind: SceneKind,
  rng: Rng
): MediaDraft => {
  const year = rng.int(POSTCARD_YEARS[0], POSTCARD_YEARS[1]);
  const inks = INKS[toneOf(year)];
  const title = `${place.label}, um ${year}`;
  const frame = `<rect x="6" y="6" width="388" height="268" fill="none" stroke="${inks.wall}" stroke-width="12"/>`;
  return {
    content: {
      format: "svg",
      svg: svgDocument(
        SIZE.width,
        SIZE.height,
        title,
        backdrop(inks) + SCENES[kind](inks, rng) + frame
      ),
    },
    date: aboutYear(jdnOf(year, 6, 1)),
    description: `${DESCRIPTIONS[kind]}, Illustration, Beispielbild`,
    height: SIZE.height,
    kind: "place",
    links: [{ target: { id: place.id, kind: "place" } }],
    name: `place-${slugOf(place.label)}-${year}`,
    title,
    width: SIZE.width,
  };
};
