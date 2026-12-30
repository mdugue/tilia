import type { HistoricalDate } from "../../dates";
import type { TranscriptionStatus } from "../../schema";
import type { CitationTarget } from "../../store/commands";
import type { Rng } from "../kit/prng";
import { createPdf } from "./pdf";
import {
  createCanvas,
  drawText,
  encodePng,
  fillRect,
  GLYPH_METRICS,
  shrink,
  toCardText,
} from "./png";
import type { Rgb } from "./png";
import { escapeXml, slugOf, svgDocument, wrapText } from "./svg";
import type { MediaDraft, MediaKind, MediaLinkDraft } from "./types";

/*
 * Generated documents: the facsimile of a church-book entry on ruled paper,
 * a civil-register certificate, a passenger-list page, a letter — as SVG,
 * and for some entries as a real raster PNG (an archive index card) or a
 * minimal PDF (a typed transcript).
 */

export interface DocumentSubject {
  /** Stable part of the file name, e.g. the entry's page. */
  slug: string;
  title: string;
  /** Heading on the page: the register's title. */
  heading: string;
  /** "S. 112, Nr. 9" */
  page: string;
  /** The entry's text; `null` draws an illegible hand instead. */
  text: string | null;
  date: HistoricalDate | null;
  status: TranscriptionStatus;
  targets: CitationTarget[];
}

const linksOf = (subject: DocumentSubject): MediaLinkDraft[] =>
  subject.targets.map((target) => ({ target }));

const baseDraft = (
  subject: DocumentSubject,
  kind: MediaKind,
  size: { width: number; height: number }
): Omit<MediaDraft, "content"> => ({
  date: subject.date,
  description: `${subject.heading}, ${subject.page}`,
  height: size.height,
  kind,
  links: linksOf(subject),
  name: `${kind}-${subject.slug}`,
  title: subject.title,
  transcription: subject.text,
  transcriptionStatus: subject.status,
  width: size.width,
});

// --- Church book -----------------------------------------------------------------

const REGISTER_WIDTH = 560;
const LINE_HEIGHT = 26;
const TEXT_WIDTH = 56;
const INK = "#3a2a1a";
const ENTRY_NUMBER = /Nr\.\s*(?<number>\d+)/u;

const scrawl = (rng: Rng, y: number): string => {
  let path = `M96 ${y}`;
  for (let x = 96; x < 520; x += 12) {
    path += `q3 ${rng.int(-9, -3)} 6 0t6 0`;
    if (rng.chance(0.18)) {
      path += "m10 0";
    }
  }
  return `<path d="${path}" fill="none" stroke="${INK}" stroke-width="1.1" opacity=".8"/>`;
};

const handwriting = (subject: DocumentSubject, rng: Rng): string[] => {
  if (subject.text === null) {
    return [0, 1, 2, 3].map((index) => scrawl(rng, 118 + index * LINE_HEIGHT));
  }
  return wrapText(subject.text, TEXT_WIDTH).map(
    (line, index) =>
      `<text x="96" y="${118 + index * LINE_HEIGHT}">${escapeXml(line)}</text>`
  );
};

/** A page of a church book with one entry in an old hand. */
export const registerFacsimile = (
  subject: DocumentSubject,
  rng: Rng
): MediaDraft => {
  const lines = handwriting(subject, rng);
  const height = 150 + lines.length * LINE_HEIGHT;
  let rules = "";
  for (let y = 98; y < height - 16; y += LINE_HEIGHT) {
    rules += `M24 ${y}H536`;
  }
  const number = ENTRY_NUMBER.exec(subject.page)?.groups?.number ?? "";
  const stain = `<circle cx="${rng.int(120, 480)}" cy="${rng.int(60, height - 30)}" r="${rng.int(18, 44)}" fill="#b89b62" opacity=".12"/>`;
  const body = `<rect width="560" height="${height}" fill="#efe3c6"/>${stain}<path d="${rules}M84 70V${height - 20}" stroke="#b3a27c" stroke-width=".8"/><g fill="${INK}" font-family="serif"><text x="24" y="38" font-size="15" font-variant="small-caps">${escapeXml(subject.heading)}</text><text x="536" y="38" font-size="13" text-anchor="end">${escapeXml(subject.page)}</text><text x="54" y="120" font-size="20" text-anchor="middle">${escapeXml(number)}</text></g><g fill="${INK}" font-family="cursive" font-style="italic" font-size="17">${lines.join("")}</g>`;
  return {
    ...baseDraft(subject, "register", { height, width: REGISTER_WIDTH }),
    content: {
      format: "svg",
      svg: svgDocument(REGISTER_WIDTH, height, subject.title, body),
    },
  };
};

// --- Civil register --------------------------------------------------------------

const CERTIFICATE = { height: 420, width: 520 } as const;
const CERTIFICATE_TEXT_WIDTH = 50;

/** A printed civil-register form filled in by hand, with seal. */
export const certificateOf = (
  subject: DocumentSubject,
  rng: Rng
): MediaDraft => {
  const lines = wrapText(subject.text ?? "", CERTIFICATE_TEXT_WIDTH)
    .slice(0, 9)
    .map(
      (line, index) =>
        `<text x="44" y="${132 + index * 26}">${escapeXml(line)}</text>`
    )
    .join("");
  const signature = `M300 372q${rng.int(8, 16)}-${rng.int(18, 30)} 24 0t${rng.int(20, 30)}-4q10-14 22 2t30-6`;
  const [office = "", register = ""] = subject.heading.split(", ");
  const body = `<rect width="520" height="420" fill="#f6f1e4"/><rect x="14" y="14" width="492" height="392" fill="none" stroke="#333" stroke-width="2"/><rect x="20" y="20" width="480" height="380" fill="none" stroke="#333" stroke-width=".6"/><g font-family="serif" fill="#222" text-anchor="middle"><text x="260" y="52" font-size="19">${escapeXml(office)}</text><text x="260" y="74" font-size="13">${escapeXml(register)}</text><text x="260" y="92" font-size="13">${escapeXml(subject.page)}</text></g><path d="M44 102H476" stroke="#333"/><g font-family="cursive" font-style="italic" font-size="16" fill="#1d2a52">${lines}</g><path d="${signature}" fill="none" stroke="#1d2a52" stroke-width="1.4"/><g fill="none" stroke="#7a2a2a" opacity=".7"><circle cx="110" cy="352" r="34" stroke-width="2"/><circle cx="110" cy="352" r="27"/></g>`;
  return {
    ...baseDraft(subject, "certificate", CERTIFICATE),
    content: {
      format: "svg",
      svg: svgDocument(
        CERTIFICATE.width,
        CERTIFICATE.height,
        subject.title,
        body
      ),
    },
  };
};

// --- Passenger list --------------------------------------------------------------

const LIST = { height: 360, width: 560 } as const;
const LIST_COLUMNS = [24, 70, 280, 330, 440] as const;
const LIST_HEADERS = ["Nr.", "Name", "Alter", "Herkunft", "Ziel"] as const;
const FELLOW_PASSENGERS = [
  ["Behrens, Joachim", "31", "Mecklenburg"],
  ["Dahl, Sophie", "24", "Mecklenburg"],
  ["Kübler, Jacob", "40", "Württemberg"],
  ["Thiele, Ernst", "19", "Sachsen"],
  ["Wulff, Catharina", "27", "Holstein"],
  ["Zenz, Peter", "35", "Rheinpreußen"],
] as const;

export interface PassengerRow {
  name: string;
  age: string;
  origin: string;
  destination: string;
}

/** A page of a ship's list with the emigrant among other passengers. */
export const passengerListOf = (
  subject: DocumentSubject,
  passenger: PassengerRow,
  rng: Rng
): MediaDraft => {
  const start = rng.int(20, 300);
  const own = rng.int(1, 4);
  let rows = "";
  let grid = "";
  for (let index = 0; index < 7; index += 1) {
    const y = 108 + index * 32;
    const fellow =
      FELLOW_PASSENGERS[(index + start) % FELLOW_PASSENGERS.length];
    const cells =
      index === own
        ? [
            passenger.name,
            passenger.age,
            passenger.origin,
            passenger.destination,
          ]
        : [fellow?.[0], fellow?.[1], fellow?.[2], passenger.destination];
    rows += `<text x="${LIST_COLUMNS[0] + 6}" y="${y}">${start + index}</text>`;
    for (const [column, cell] of cells.entries()) {
      rows += `<text x="${(LIST_COLUMNS[column + 1] ?? 0) + 6}" y="${y}">${escapeXml(cell ?? "")}</text>`;
    }
    grid += `M24 ${y + 10}H536`;
  }
  const headers = LIST_HEADERS.map(
    (header, index) =>
      `<text x="${(LIST_COLUMNS[index] ?? 0) + 6}" y="76">${header}</text>`
  ).join("");
  const columns = LIST_COLUMNS.map((x) => `M${x} 56V342`).join("");
  const body = `<rect width="560" height="360" fill="#ece2c8"/><text x="24" y="36" font-family="serif" font-size="16" fill="${INK}">${escapeXml(subject.heading)}</text><path d="${columns}M536 56V342M24 56H536M24 86H536${grid}" stroke="#8d7c58" fill="none"/><g font-family="serif" font-size="13" font-weight="bold" fill="${INK}">${headers}</g><g font-family="cursive" font-style="italic" font-size="15" fill="${INK}">${rows}</g>`;
  return {
    ...baseDraft(subject, "passenger-list", LIST),
    content: {
      format: "svg",
      svg: svgDocument(LIST.width, LIST.height, subject.title, body),
    },
  };
};

// --- Letter ----------------------------------------------------------------------

const LETTER = { height: 520, width: 420 } as const;
const LETTER_TEXT_WIDTH = 44;

/** A handwritten letter on lined paper. */
export const letterOf = (subject: DocumentSubject): MediaDraft => {
  const lines = wrapText(subject.text ?? "", LETTER_TEXT_WIDTH)
    .slice(0, 16)
    .map(
      (line, index) =>
        `<text x="34" y="${84 + index * 26}">${escapeXml(line)}</text>`
    )
    .join("");
  let rules = "";
  for (let y = 90; y < 500; y += 26) {
    rules += `M24 ${y}H396`;
  }
  const body = `<rect width="420" height="520" fill="#f3ecd9"/><path d="${rules}" stroke="#c9bd9c" stroke-width=".7"/><path d="M210 0V520" stroke="#e2d8bd" stroke-width="2"/><g font-family="cursive" font-style="italic" font-size="16" fill="#27324f"><text x="386" y="46" text-anchor="end">${escapeXml(subject.page)}</text>${lines}</g>`;
  return {
    ...baseDraft(subject, "letter", LETTER),
    content: {
      format: "svg",
      svg: svgDocument(LETTER.width, LETTER.height, subject.title, body),
    },
  };
};

// --- Raster index card (PNG) -------------------------------------------------------

const CARD = { height: 300, width: 520 } as const;
const CARD_PALETTE: readonly Rgb[] = [
  [238, 229, 204],
  [205, 190, 155],
  [44, 38, 32],
  [150, 52, 44],
];
const PAPER = 0;
const RULE = 1;
const CARD_INK = 2;
const STAMP = 3;
const CARD_SCALE = 2;
const CARD_MARGIN = 20;
const CARD_LINE = (GLYPH_METRICS.height + 4) * CARD_SCALE;
const CARD_COLUMNS = Math.floor(
  (CARD.width - CARD_MARGIN * 2) / (GLYPH_METRICS.advance * CARD_SCALE)
);
const PREVIEW_FACTOR = 4;
const MAX_CARD_LINES = 9;

/** An archive index card with the entry typed in capitals, as a PNG. */
export const registerCardPng = (
  subject: DocumentSubject,
  rng: Rng
): MediaDraft => {
  const canvas = createCanvas(CARD.width, CARD.height, PAPER);
  for (let y = 84; y < CARD.height - 8; y += CARD_LINE) {
    fillRect(canvas, { height: 1, width: CARD.width - 24, x: 12, y }, RULE);
  }
  fillRect(canvas, { height: 2, width: CARD.width - 24, x: 12, y: 66 }, STAMP);
  const heading = wrapText(toCardText(subject.heading), CARD_COLUMNS);
  for (const [index, line] of heading.slice(0, 2).entries()) {
    drawText(
      canvas,
      line,
      { x: CARD_MARGIN, y: 10 + index * 18 },
      CARD_SCALE,
      CARD_INK
    );
  }
  drawText(
    canvas,
    toCardText(subject.page),
    { x: CARD_MARGIN, y: 46 },
    CARD_SCALE,
    STAMP
  );
  const text = toCardText(subject.text ?? "UNLESERLICH");
  const lines = wrapText(text, CARD_COLUMNS).slice(0, MAX_CARD_LINES);
  // Body lines sit between the rules, starting below the red line.
  for (const [index, line] of lines.entries()) {
    drawText(
      canvas,
      line,
      { x: CARD_MARGIN, y: 88 + index * CARD_LINE },
      CARD_SCALE,
      CARD_INK
    );
  }
  // A few specks of foxing so that no two cards compress alike.
  for (let speck = 0; speck < 24; speck += 1) {
    fillRect(
      canvas,
      {
        height: rng.int(1, 2),
        width: rng.int(1, 3),
        x: rng.int(4, CARD.width - 8),
        y: rng.int(4, CARD.height - 8),
      },
      RULE
    );
  }
  return {
    ...baseDraft(subject, "register", CARD),
    content: {
      bytes: encodePng(canvas, CARD_PALETTE),
      format: "png",
      preview: encodePng(
        shrink(canvas, PREVIEW_FACTOR, CARD_INK),
        CARD_PALETTE
      ),
    },
    description: `Karteikarte der Verkartung: ${subject.heading}, ${subject.page}`,
    name: `register-card-${subject.slug}`,
  };
};

// --- Typed transcript (PDF) ----------------------------------------------------------

const PDF_TEXT_WIDTH = 84;
const PDF_PAGE = { height: 842, width: 595 } as const;

/** A typed transcript of the entry as a one-page PDF. */
export const transcriptPdf = (subject: DocumentSubject): MediaDraft => {
  const lines = [
    subject.page,
    "",
    ...wrapText(subject.text ?? "(unleserlich)", PDF_TEXT_WIDTH),
    "",
    "Abschrift für die Demodaten von Urahn.",
  ];
  const preview = svgDocument(
    120,
    170,
    subject.title,
    `<rect width="120" height="170" fill="#fff" stroke="#bbb"/><path d="M14 22H80M14 44H106M14 56H106M14 68H106M14 80H92M14 92H106M14 104H70" stroke="#777" stroke-width="3"/><text x="60" y="150" font-family="sans-serif" font-size="14" text-anchor="middle" fill="#b3261e">PDF</text>`
  );
  return {
    ...baseDraft(subject, "register", PDF_PAGE),
    content: {
      bytes: createPdf(subject.heading, lines),
      format: "pdf",
      preview,
    },
    description: `Maschinenschriftliche Abschrift: ${subject.heading}, ${subject.page}`,
    name: `register-transcript-${subject.slug}`,
  };
};

const HEADING_SLUG = 34;

export const documentSlug = (heading: string, page: string): string =>
  `${slugOf(heading).slice(0, HEADING_SLUG)}-${slugOf(page)}`;
