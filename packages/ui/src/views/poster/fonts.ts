/*
 * A picture of the poster is drawn from its SVG as an image, and an image
 * cannot reach the fonts the app loads itself (Inter): it would fall back
 * to a system font. So the faces the poster's font asks for are read from
 * the app's style sheets and put into the SVG as data.
 */

import { dataUrlOf } from "./data-url";

const QUOTES = /^["']|["']$/gu;
const FIRST_URL = /url\(\s*["']?(?<url>[^"')]+)["']?\s*\)/u;

const familiesOf = (fontFamily: string): Set<string> =>
  new Set(
    fontFamily
      .split(",")
      .map((family) => family.trim().replaceAll(QUOTES, "").toLowerCase())
  );

/** The family a face is of, as its rule names it. */
const familyOf = (face: CSSFontFaceRule): string =>
  face.style.getPropertyValue("font-family").trim().replaceAll(QUOTES, "");

/** Where the file of a face lies, if its rule names one. */
const fileOf = (face: CSSFontFaceRule): string | null => {
  const source = FIRST_URL.exec(face.style.getPropertyValue("src"))?.groups
    ?.url;
  return source
    ? new URL(source, face.parentStyleSheet?.href ?? document.baseURI).href
    : null;
};

/** The app's own font faces of these families. */
const facesOf = (families: Set<string>): CSSFontFaceRule[] => {
  const faces: CSSFontFaceRule[] = [];
  for (const sheet of document.styleSheets) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      // A style sheet from elsewhere does not show its rules.
      continue;
    }
    for (const rule of rules) {
      if (
        rule instanceof CSSFontFaceRule &&
        families.has(familyOf(rule).toLowerCase())
      ) {
        faces.push(rule);
      }
    }
  }
  return faces;
};

const dataUrl = async (url: string): Promise<string> => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`A font file could not be fetched (${response.status}).`);
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  return dataUrlOf(bytes, response.headers.get("content-type") ?? "font/woff2");
};

/** One face with its file inside, or nothing where the file cannot be read. */
const embedded = async (face: CSSFontFaceRule): Promise<string> => {
  try {
    const url = fileOf(face);
    if (!url) {
      return "";
    }
    const inside = await dataUrl(url);
    const rest = [
      "font-family",
      "font-style",
      "font-weight",
      "font-stretch",
      "unicode-range",
    ]
      .map((name) => {
        const value = face.style.getPropertyValue(name);
        return value ? `${name}:${value};` : "";
      })
      .join("");
    return `@font-face{${rest}src:url(${inside});}`;
  } catch {
    return "";
  }
};

/** Faces read once, for the next file in the same font. */
const readFaces = new Map<string, string>();

/** CSS with the app's faces of `fontFamily`, ready to go into an SVG. */
export const fontFacesFor = async (fontFamily: string): Promise<string> => {
  const known = readFaces.get(fontFamily);
  if (known !== undefined) {
    return known;
  }
  const faces = facesOf(familiesOf(fontFamily));
  const parts = await Promise.all(faces.map(embedded));
  // A face that could not be read is tried again next time.
  if (parts.every(Boolean)) {
    readFaces.set(fontFamily, parts.join(""));
  }
  return parts.join("");
};

/**
 * A canvas cannot be told to set old-style figures. A face can: the worker
 * loads each file a second time under this name, with those figures on.
 */
export const oldFiguresName = (family: string): string =>
  `${family} Old Figures`;

/** Old-style figures, each as wide as it is, as a font's own features. */
export const OLD_FIGURES = '"onum" 1, "pnum" 1';

/** `families` with the old-figure face of each before all of them. */
export const withOldFigures = (families: string): string =>
  [
    ...[...familiesOf(families)].map((family) => `"${oldFiguresName(family)}"`),
    families,
  ].join(", ");

/** A font file of the app, as a worker needs it to load the face itself. */
export interface FontFile {
  family: string;
  url: string;
  style: string;
  weight: string;
  stretch: string;
  unicodeRange: string;
}

/**
 * The files behind the app's faces of `fontFamily`: a worker that draws
 * has no style sheets and loads them by these.
 */
export const fontFilesFor = (fontFamily: string): FontFile[] =>
  facesOf(familiesOf(fontFamily)).flatMap((face) => {
    const url = fileOf(face);
    if (!url) {
      return [];
    }
    const value = (name: string) => face.style.getPropertyValue(name).trim();
    return [
      {
        family: familyOf(face),
        stretch: value("font-stretch"),
        style: value("font-style"),
        unicodeRange: value("unicode-range"),
        url,
        weight: value("font-weight"),
      },
    ];
  });
