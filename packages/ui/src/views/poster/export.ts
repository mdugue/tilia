import { fontFacesFor } from "./fonts";
import { tileName } from "./paper";
import type { PaperFit, TilePlan } from "./paper";
import { MM_TO_POINTS, pdfOfPages, pdfOfPictures } from "./pdf";
import type { PdfPage, PdfPicture } from "./pdf";
import { marksOf, tilesOf } from "./tiles";

/**
 * The poster as a file: SVG as it is drawn (for a print shop's or a
 * designer's program), PNG and JPEG as pictures, and a PDF made of
 * pictures in strips. The vector PDF comes from the print dialog.
 */
export type ExportFormat = "pdf" | "svg" | "png" | "jpg";
export const EXPORT_FORMATS: readonly ExportFormat[] = [
  "pdf",
  "svg",
  "png",
  "jpg",
];

const MIME: Record<ExportFormat, string> = {
  jpg: "image/jpeg",
  pdf: "application/pdf",
  png: "image/png",
  svg: "image/svg+xml",
};

const MM_PER_INCH = 25.4;
/** What a browser's canvas takes at most, per side and in all. */
const MAX_SIDE = 16_000;
const MAX_PIXELS: Record<"pdf" | "png" | "jpg", number> = {
  jpg: 60_000_000,
  pdf: 200_000_000,
  png: 60_000_000,
};
/** A print shop wants 150–300 dpi; posters are seen from a step away. */
const BEST_DPI = 300;
const STRIP_PIXELS = 12_000_000;
const JPEG_QUALITY = 0.9;

export interface PosterFile {
  name: string;
  bytes: Uint8Array;
  mimeType: string;
  /** Resolution of a picture, in dots per inch. */
  dpi: number | null;
}

/** The highest resolution, up to `BEST_DPI`, a browser can draw for a sheet. */
export const dpiFor = (
  format: "pdf" | "png" | "jpg",
  widthMm: number,
  heightMm: number
): number => {
  const inchesW = widthMm / MM_PER_INCH;
  const inchesH = heightMm / MM_PER_INCH;
  const bySide = MAX_SIDE / Math.max(inchesW, inchesH);
  const byArea = Math.sqrt(MAX_PIXELS[format] / (inchesW * inchesH));
  return Math.max(1, Math.floor(Math.min(BEST_DPI, bySide, byArea)));
};

const SVG_START = "<svg";

/**
 * The drawing as SVG text without the sheet marks, copied and written out
 * once; each call fills in which part it shows and at what size, so the
 * strips of a PDF do not copy thousands of shapes again.
 */
const svgWriter = (
  svg: SVGSVGElement,
  fonts: string
): ((view: string, width: string, height: string) => string) => {
  const copy = svg.cloneNode(true);
  if (!(copy instanceof SVGSVGElement)) {
    throw new TypeError("The poster's drawing could not be copied.");
  }
  for (const skipped of copy.querySelectorAll("[data-export='skip']")) {
    skipped.remove();
  }
  const size = ["viewBox", "width", "height"];
  for (const name of ["class", "style", "role", "aria-label", ...size]) {
    copy.removeAttribute(name);
  }
  if (fonts) {
    const style = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "style"
    );
    style.textContent = fonts;
    copy.prepend(style);
  }
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  // The size goes in as text: placeholders in the copy would be read as
  // lengths by the browser and complained about.
  const whole = new XMLSerializer().serializeToString(copy);
  if (!whole.startsWith(SVG_START)) {
    throw new TypeError("The poster's drawing could not be written out.");
  }
  const text = whole.slice(SVG_START.length);
  return (view, width, height) =>
    `${SVG_START} viewBox="${view}" width="${width}" height="${height}"${text}`;
};

const canvasBlob = async (
  canvas: OffscreenCanvas,
  type: string
): Promise<Blob> => await canvas.convertToBlob({ quality: JPEG_QUALITY, type });

/** Draws an SVG text into a fresh canvas of `width` × `height` pixels. */
const paint = async (
  source: string,
  width: number,
  height: number,
  background: string
): Promise<OffscreenCanvas> => {
  const url = URL.createObjectURL(
    new Blob([source], { type: "image/svg+xml" })
  );
  try {
    const image = new Image(width, height);
    image.src = url;
    await image.decode();
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("No canvas to draw the poster on.");
    }
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
};

const bytesOf = async (blob: Blob): Promise<Uint8Array> =>
  new Uint8Array(await blob.arrayBuffer());

/** The faces of every font family the drawing names, ready to embed. */
const fontsIn = async (svg: SVGSVGElement): Promise<string> =>
  await fontFacesFor(
    [
      ...new Set(
        [...svg.querySelectorAll("[font-family]")].map(
          (element) => element.getAttribute("font-family") ?? ""
        )
      ),
    ].join(",")
  );

/** How many pixels a picture of `width` × `height` mm has at `dpi`. */
const pixelsFor = (
  width: number,
  height: number,
  dpi: number
): [number, number] => [
  Math.round((width / MM_PER_INCH) * dpi),
  Math.round((height / MM_PER_INCH) * dpi),
];

/** The page in strips, each drawn on its own, put together as one PDF. */
const pdfOf = async (
  svg: SVGSVGElement,
  width: number,
  height: number,
  dpi: number,
  background: string,
  progress: (share: number) => void,
  fonts: string,
  [left, top0]: readonly [number, number]
): Promise<Uint8Array> => {
  const [pixelWidth, pixelHeight] = pixelsFor(width, height, dpi);
  const stripPixels = Math.max(
    16,
    Math.floor(STRIP_PIXELS / Math.max(1, pixelWidth))
  );
  const write = svgWriter(svg, fonts);
  const pictures: PdfPicture[] = [];
  for (let top = 0; top < pixelHeight; top += stripPixels) {
    const rows = Math.min(stripPixels, pixelHeight - top);
    const topMm = (top / pixelHeight) * height;
    const rowsMm = (rows / pixelHeight) * height;
    const canvas = await paint(
      write(
        `${left} ${top0 + topMm} ${width} ${rowsMm}`,
        String(pixelWidth),
        String(rows)
      ),
      pixelWidth,
      rows,
      background
    );
    pictures.push({
      height: rowsMm * MM_TO_POINTS,
      jpeg: await bytesOf(await canvasBlob(canvas, MIME.jpg)),
      pixelHeight: rows,
      pixelWidth,
      width: width * MM_TO_POINTS,
      x: 0,
      y: topMm * MM_TO_POINTS,
    });
    progress((top + rows) / pixelHeight);
  }
  return pdfOfPictures(width * MM_TO_POINTS, height * MM_TO_POINTS, pictures);
};

const fileName = (title: string, format: ExportFormat): string => {
  const base =
    title
      .normalize("NFC")
      .replaceAll(/[\\/:*?"<>|]+/gu, " ")
      .replaceAll(/\s+/gu, " ")
      .trim() || "Poster";
  return `${base}.${format}`;
};

/**
 * The poster drawn in `svg` as a file: the part of `width` × `height` mm
 * from `origin` (the whole sheet unless a part of it is asked for, such as
 * a card's front).
 */
export const exportPoster = async ({
  svg,
  format,
  width,
  height,
  origin = [0, 0],
  title,
  background,
  progress,
}: {
  svg: SVGSVGElement;
  format: ExportFormat;
  width: number;
  height: number;
  origin?: readonly [number, number];
  title: string;
  background: string;
  progress?: (share: number) => void;
}): Promise<PosterFile> => {
  const name = fileName(title, format);
  const mimeType = MIME[format];
  const view = `${origin[0]} ${origin[1]} ${width} ${height}`;
  if (format === "svg") {
    return {
      bytes: new TextEncoder().encode(
        `<?xml version="1.0" encoding="UTF-8"?>\n${svgWriter(svg, "")(view, `${width}mm`, `${height}mm`)}`
      ),
      dpi: null,
      mimeType,
      name,
    };
  }
  const dpi = dpiFor(format, width, height);
  // The title's face and the names' face: every family the drawing names.
  const fonts = await fontsIn(svg);
  if (format === "pdf") {
    return {
      bytes: await pdfOf(
        svg,
        width,
        height,
        dpi,
        background,
        progress ?? (() => null),
        fonts,
        origin
      ),
      dpi,
      mimeType,
      name,
    };
  }
  const pixels = pixelsFor(width, height, dpi);
  const canvas = await paint(
    svgWriter(svg, fonts)(view, String(pixels[0]), String(pixels[1])),
    pixels[0],
    pixels[1],
    background
  );
  progress?.(1);
  return {
    bytes: await bytesOf(await canvasBlob(canvas, mimeType)),
    dpi,
    mimeType,
    name,
  };
};

/** The words of a PDF of sheets to glue: on its first page, and under each sheet. */
export interface TileWords {
  heading: string;
  steps: readonly string[];
  label: (column: number, row: number) => string;
}

const XML_ESCAPES: Record<string, string> = {
  '"': "&quot;",
  "&": "&amp;",
  "'": "&apos;",
  "<": "&lt;",
  ">": "&gt;",
};
const XML_SPECIAL = /["&'<>]/gu;
const escaped = (text: string): string =>
  text.replaceAll(XML_SPECIAL, (sign) => XML_ESCAPES[sign] ?? sign);

const STEP_SIZE = 3.5;
const STEP_LEADING = 5;
/** About how wide a letter of the steps is, in mm. */
const STEP_CHAR = STEP_SIZE * 0.5;

/** A text broken into lines of at most `width` letters, at the spaces. */
const wrapped = (text: string, width: number): string[] => {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (line && line.length + 1 + word.length > width) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) {
    lines.push(line);
  }
  return lines;
};

/** Text on the sheets around the poster, in a face every system has. */
const SHEET_FONT = "Helvetica, Arial, sans-serif";
const MARK_STROKE = `stroke="#000000" stroke-width="0.2"`;

/** One sheet of paper drawn as SVG text, `width` × `height` mm, at `pixels`. */
const sheetSvg = (
  width: number,
  height: number,
  pixels: readonly [number, number],
  inner: string
): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${pixels[0]}" height="${pixels[1]}">${inner}</svg>`;

/** A sheet drawn in one picture, the whole page. */
const sheetPage = async (plan: TilePlan, inner: string): Promise<PdfPage> => {
  const dpi = dpiFor("pdf", plan.sheetWidth, plan.sheetHeight);
  const pixels = pixelsFor(plan.sheetWidth, plan.sheetHeight, dpi);
  const canvas = await paint(
    sheetSvg(plan.sheetWidth, plan.sheetHeight, pixels, inner),
    pixels[0],
    pixels[1],
    "#ffffff"
  );
  const width = plan.sheetWidth * MM_TO_POINTS;
  const height = plan.sheetHeight * MM_TO_POINTS;
  return {
    height,
    pictures: [
      {
        height,
        jpeg: await bytesOf(await canvasBlob(canvas, MIME.jpg)),
        pixelHeight: pixels[1],
        pixelWidth: pixels[0],
        width,
        x: 0,
        y: 0,
      },
    ],
    width,
  };
};

const line = ([x1, y1, x2, y2]: readonly number[], dashed: boolean) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${MARK_STROKE}${dashed ? ` stroke-dasharray="1 0.8"` : ""}/>`;

/**
 * The poster split onto sheets as one PDF, as the print dialog makes it:
 * a first page that shows how the sheets fit together, then a page per
 * sheet with its part of the poster, crop marks and its name.
 */
export const exportTiles = async ({
  svg,
  fit,
  plan,
  title,
  background,
  words,
  progress,
}: {
  svg: SVGSVGElement;
  fit: PaperFit;
  plan: TilePlan;
  title: string;
  background: string;
  words: TileWords;
  progress?: (share: number) => void;
}): Promise<PosterFile> => {
  const fonts = await fontsIn(svg);
  const write = svgWriter(svg, fonts);
  const tiles = tilesOf(plan);
  const { margin } = plan;
  const scale = Math.min(
    (plan.sheetWidth - 2 * margin) / fit.width,
    (plan.sheetHeight * 0.6) / fit.height
  );
  const top = margin + 12;
  const grid = tiles
    .map(
      (tile) =>
        `<rect x="${tile.x}" y="${tile.y}" width="${plan.areaWidth}" height="${plan.areaHeight}" fill="none" stroke="#d9411f" stroke-dasharray="4 3" stroke-width="1"/><text x="${tile.x + 4}" y="${tile.y + 11}" fill="#d9411f" font-family="${SHEET_FONT}" font-size="9">${tileName(tile.column, tile.row)}</text>`
    )
    .join("");
  const stepsTop = top + fit.height * scale + 10;
  const perLine = Math.floor((plan.sheetWidth - 2 * margin) / STEP_CHAR);
  const lines = words.steps.flatMap((step, index) =>
    wrapped(`${index + 1}. ${step}`, perLine).map(
      (text, at) => [text, at === 0] as const
    )
  );
  let y = stepsTop;
  const steps = lines
    .map(([text, first]) => {
      y += first ? STEP_LEADING * 1.5 : STEP_LEADING;
      return `<text x="${margin}" y="${y}" font-family="${SHEET_FONT}" font-size="${STEP_SIZE}">${escaped(text)}</text>`;
    })
    .join("");
  const overview = [
    `<text x="${margin}" y="${margin + 5}" font-family="${SHEET_FONT}" font-size="5.6" font-weight="bold">${escaped(words.heading)}</text>`,
    `<svg x="${margin}" y="${top}" width="${fit.width * scale}" height="${fit.height * scale}" viewBox="0 0 ${fit.width} ${fit.height}"><rect width="${fit.width}" height="${fit.height}" fill="${background}"/>${write(`0 0 ${fit.width} ${fit.height}`, String(fit.width), String(fit.height))}${grid}</svg>`,
    steps,
  ].join("");
  const pages: PdfPage[] = [await sheetPage(plan, overview)];
  progress?.(1 / (tiles.length + 1));
  for (const tile of tiles) {
    const { corners, ticks } = marksOf(plan, tile);
    const inner = [
      `<rect x="${margin}" y="${margin}" width="${plan.areaWidth}" height="${plan.areaHeight}" fill="${background}"/>`,
      `<g transform="translate(${margin} ${margin})">${write(`${tile.x} ${tile.y} ${plan.areaWidth} ${plan.areaHeight}`, String(plan.areaWidth), String(plan.areaHeight))}</g>`,
      ...corners.map((stroke) => line(stroke, false)),
      ...ticks.map((stroke) => line(stroke, true)),
      `<text x="${plan.sheetWidth / 2}" y="${plan.sheetHeight - margin / 2 + 1}" text-anchor="middle" font-family="${SHEET_FONT}" font-size="2.6">${escaped(words.label(tile.column, tile.row))}</text>`,
    ].join("");
    pages.push(await sheetPage(plan, inner));
    progress?.(pages.length / (tiles.length + 1));
  }
  return {
    bytes: pdfOfPages(pages),
    dpi: dpiFor("pdf", plan.sheetWidth, plan.sheetHeight),
    mimeType: MIME.pdf,
    name: fileName(title, "pdf"),
  };
};
