import { fontFacesFor } from "./fonts";
import { wrappedTo } from "./metrics";
import { tileName } from "./paper";
import type { PaperFit, TilePlan } from "./paper";
import { MM_TO_POINTS, pdfOfPages } from "./pdf";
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
/** Strips of a PDF written out at once while the next ones are painted. */
const WRITTEN_AHEAD = 2;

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

/** A fresh canvas of `width` × `height` pixels, filled with `ground`. */
const groundOf = (
  width: number,
  height: number,
  ground: string
): { canvas: OffscreenCanvas; context: OffscreenCanvasRenderingContext2D } => {
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("No canvas to draw the poster on.");
  }
  context.fillStyle = ground;
  context.fillRect(0, 0, width, height);
  return { canvas, context };
};

/** Draws an SVG text over all of `context`, `width` × `height` pixels. */
const drawSvg = async (
  context: OffscreenCanvasRenderingContext2D,
  source: string,
  width: number,
  height: number
): Promise<void> => {
  const url = URL.createObjectURL(
    new Blob([source], { type: "image/svg+xml" })
  );
  try {
    const image = new Image(width, height);
    image.src = url;
    await image.decode();
    context.drawImage(image, 0, 0, width, height);
  } finally {
    URL.revokeObjectURL(url);
  }
};

const bytesOf = async (blob: Blob): Promise<Uint8Array> =>
  new Uint8Array(await blob.arrayBuffer());

/** A part of the sheet, in millimetres. */
export interface SheetBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * A poster as it is saved: its drawing as SVG, and pictures of parts of it.
 * A poster the worker paints gives both from there, so its thousands of
 * shapes are never read on the page; one drawn on the page gives its SVG.
 */
export interface PosterDrawing {
  svg: () => Promise<SVGSVGElement>;
  /** The part `box` at `width` × `height` pixels, on a clear ground. */
  paint: (box: SheetBox, width: number, height: number) => Promise<ImageBitmap>;
}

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

/**
 * A drawing on the page as a poster to save: each picture is the SVG drawn
 * by the browser, with the fonts it names; written out once, when first asked.
 */
export const drawingOfSvg = (svg: SVGSVGElement): PosterDrawing => {
  let writer: Promise<ReturnType<typeof svgWriter>> | null = null;
  const found = Promise.resolve(svg);
  return {
    paint: async ({ left, top, width, height }, pixelWidth, pixelHeight) => {
      writer ??= (async () => svgWriter(svg, await fontsIn(svg)))();
      const write = await writer;
      const { canvas, context } = groundOf(
        pixelWidth,
        pixelHeight,
        "transparent"
      );
      await drawSvg(
        context,
        write(
          `${left} ${top} ${width} ${height}`,
          String(pixelWidth),
          String(pixelHeight)
        ),
        pixelWidth,
        pixelHeight
      );
      return await createImageBitmap(canvas);
    },
    svg: async () => await found,
  };
};

/** Lays `picture` on `context` at `x`, `y` and lets it go. */
const lay = (
  context: OffscreenCanvasRenderingContext2D,
  picture: ImageBitmap,
  x: number,
  y: number
): void => {
  context.drawImage(picture, x, y);
  picture.close();
};

/** How many pixels a picture of `width` × `height` mm has at `dpi`. */
const pixelsFor = (
  width: number,
  height: number,
  dpi: number
): [number, number] => [
  Math.round((width / MM_PER_INCH) * dpi),
  Math.round((height / MM_PER_INCH) * dpi),
];

/** A strip of a picture: its first row, its rows, and its part of the sheet. */
interface Strip {
  top: number;
  rows: number;
  box: SheetBox;
}

/** `box` at `width` × `height` pixels in strips, so each picture stays small. */
const stripsOf = (
  box: SheetBox,
  [width, height]: readonly [number, number]
): Strip[] => {
  const most = Math.max(16, Math.floor(STRIP_PIXELS / Math.max(1, width)));
  const strips: Strip[] = [];
  for (let top = 0; top < height; top += most) {
    const rows = Math.min(most, height - top);
    strips.push({
      box: {
        ...box,
        height: (rows / height) * box.height,
        top: box.top + (top / height) * box.height,
      },
      rows,
      top,
    });
  }
  return strips;
};

/** The whole of `box` on `ground` in one canvas, painted strip by strip. */
const pictureOf = async (
  drawing: PosterDrawing,
  box: SheetBox,
  pixels: readonly [number, number],
  ground: string,
  progress: (share: number) => void
): Promise<OffscreenCanvas> => {
  const [width, height] = pixels;
  const { canvas, context } = groundOf(width, height, ground);
  for (const { box: part, rows, top } of stripsOf(box, pixels)) {
    lay(context, await drawing.paint(part, width, rows), 0, top);
    progress((top + rows) / height);
  }
  return canvas;
};

/**
 * Writes pictures out while the next ones are painted, a few at once: each
 * waiting one holds its pixels. `all` gives them in order.
 */
const writtenAhead = <T>() => {
  const writing: Promise<T>[] = [];
  return {
    add: async (write: () => Promise<T>): Promise<void> => {
      await writing.at(-WRITTEN_AHEAD);
      const written = write();
      // A failure is told where the picture is waited for, not before.
      void Promise.allSettled([written]);
      writing.push(written);
    },
    all: async (): Promise<T[]> => await Promise.all(writing),
  };
};

/** One layer of a PDF's page in strips, each drawn on its own, where it lies on `sheet`. */
const picturesOf = async (
  { drawing, part: box }: { drawing: PosterDrawing; part: SheetBox },
  sheet: SheetBox,
  dpi: number,
  ground: string,
  progress: (share: number) => void
): Promise<PdfPicture[]> => {
  const pixels = pixelsFor(box.width, box.height, dpi);
  const [pixelWidth, pixelHeight] = pixels;
  const pictures = writtenAhead<PdfPicture>();
  let done = 0;
  const written = (rows: number): void => {
    done += rows;
    progress(done / pixelHeight);
  };
  for (const { box: part, rows } of stripsOf(box, pixels)) {
    const { canvas, context } = groundOf(pixelWidth, rows, ground);
    lay(context, await drawing.paint(part, pixelWidth, rows), 0, 0);
    await pictures.add(async () => {
      const jpeg = await bytesOf(await canvasBlob(canvas, MIME.jpg));
      written(rows);
      return {
        height: part.height * MM_TO_POINTS,
        jpeg,
        pixelHeight: rows,
        pixelWidth,
        width: box.width * MM_TO_POINTS,
        x: (box.left - sheet.left) * MM_TO_POINTS,
        y: (part.top - sheet.top) * MM_TO_POINTS,
      };
    });
  }
  return await pictures.all();
};

/** A drawing on a page of a PDF: the whole sheet, or only a part of it over what lies below. */
export interface PageLayer {
  drawing: PosterDrawing;
  part?: SheetBox;
}
/** What a page shows, the lowest layer first. A layer that comes on several pages is painted once. */
export type PosterPage = readonly PageLayer[];

const pagesOf = async (
  pages: readonly PosterPage[],
  sheet: SheetBox,
  dpi: number,
  ground: string,
  progress: (share: number) => void
): Promise<PdfPage[]> => {
  const layers = new Set(pages.flat());
  const painted = new Map<PageLayer, PdfPicture[]>();
  for (const layer of layers) {
    const { drawing, part = sheet } = layer;
    const before = painted.size;
    painted.set(
      layer,
      await picturesOf({ drawing, part }, sheet, dpi, ground, (share) => {
        progress((before + share) / layers.size);
      })
    );
  }
  return pages.map((page) => ({
    height: sheet.height * MM_TO_POINTS,
    pictures: page.flatMap((layer) => painted.get(layer) ?? []),
    width: sheet.width * MM_TO_POINTS,
  }));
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

/** The whole sheet as a small JPEG in a `data:` URL, its longer side `side` pixels. */
export const pictureUrlOf = async (
  drawing: PosterDrawing,
  { width, height }: { width: number; height: number },
  side: number,
  ground: string
): Promise<string> => {
  const scale = side / Math.max(width, height);
  const canvas = await pictureOf(
    drawing,
    { height, left: 0, top: 0, width },
    [
      Math.max(1, Math.round(width * scale)),
      Math.max(1, Math.round(height * scale)),
    ],
    ground,
    () => {
      // Too small to wait for.
    }
  );
  const bytes = await bytesOf(await canvasBlob(canvas, MIME.jpg));
  const text = Array.from(bytes, (byte) => String.fromCodePoint(byte)).join("");
  return `data:${MIME.jpg};base64,${btoa(text)}`;
};

/** A picture is painted first, then written out: this share is the painting. */
const PAINTED_SHARE = 0.9;

/**
 * The poster as a file: the part of `width` × `height` mm from `origin`
 * (the whole sheet unless a part of it is asked for, such as a card's
 * front). A PDF has all `pages`, any other file the first one's drawing.
 * `progress` hears how far it is, 0 to 1.
 */
export const exportPoster = async ({
  pages,
  format,
  width,
  height,
  origin = [0, 0],
  title,
  background,
  progress,
}: {
  pages: readonly PosterPage[];
  format: ExportFormat;
  width: number;
  height: number;
  origin?: readonly [number, number];
  title: string;
  background: string;
  progress: (share: number) => void;
}): Promise<PosterFile> => {
  const drawing = pages[0]?.[0]?.drawing;
  if (!drawing) {
    throw new Error("There is no page to save.");
  }
  const name = fileName(title, format);
  const mimeType = MIME[format];
  const box = { height, left: origin[0], top: origin[1], width };
  if (format === "svg") {
    const svg = await drawing.svg();
    return {
      bytes: new TextEncoder().encode(
        `<?xml version="1.0" encoding="UTF-8"?>\n${svgWriter(svg, "")(`${box.left} ${box.top} ${width} ${height}`, `${width}mm`, `${height}mm`)}`
      ),
      dpi: null,
      mimeType,
      name,
    };
  }
  const dpi = dpiFor(format, width, height);
  if (format === "pdf") {
    return {
      bytes: pdfOfPages(await pagesOf(pages, box, dpi, background, progress)),
      dpi,
      mimeType,
      name,
    };
  }
  const canvas = await pictureOf(
    drawing,
    box,
    pixelsFor(width, height, dpi),
    background,
    (share) => {
      progress(share * PAINTED_SHARE);
    }
  );
  const bytes = await bytesOf(await canvasBlob(canvas, mimeType));
  progress(1);
  return { bytes, dpi, mimeType, name };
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

/** Where the part `box` of the poster lies on a sheet of paper, in millimetres. */
interface Placed {
  box: SheetBox;
  x: number;
  y: number;
  /** Millimetres on the paper for one of the poster. */
  scale: number;
}

/**
 * A sheet as one picture, the whole page: on white, the poster's part
 * `placed` on its ground, and over both what `over` draws (SVG in mm).
 * Painted when this settles; the function it gives writes the page out.
 */
const sheetPage = async (
  plan: TilePlan,
  drawing: PosterDrawing,
  ground: string,
  placed: Placed,
  over: string
): Promise<() => Promise<PdfPage>> => {
  const dpi = dpiFor("pdf", plan.sheetWidth, plan.sheetHeight);
  const pixels = pixelsFor(plan.sheetWidth, plan.sheetHeight, dpi);
  const { canvas, context } = groundOf(pixels[0], pixels[1], "#ffffff");
  const perMm = pixels[0] / plan.sheetWidth;
  const [x, y] = [Math.round(placed.x * perMm), Math.round(placed.y * perMm)];
  const [width, height] = [
    Math.max(1, Math.round(placed.box.width * placed.scale * perMm)),
    Math.max(1, Math.round(placed.box.height * placed.scale * perMm)),
  ];
  context.fillStyle = ground;
  context.fillRect(x, y, width, height);
  lay(context, await drawing.paint(placed.box, width, height), x, y);
  await drawSvg(
    context,
    sheetSvg(plan.sheetWidth, plan.sheetHeight, pixels, over),
    pixels[0],
    pixels[1]
  );
  const pageWidth = plan.sheetWidth * MM_TO_POINTS;
  const pageHeight = plan.sheetHeight * MM_TO_POINTS;
  return async () => ({
    height: pageHeight,
    pictures: [
      {
        height: pageHeight,
        jpeg: await bytesOf(await canvasBlob(canvas, MIME.jpg)),
        pixelHeight: pixels[1],
        pixelWidth: pixels[0],
        width: pageWidth,
        x: 0,
        y: 0,
      },
    ],
    width: pageWidth,
  });
};

const line = ([x1, y1, x2, y2]: readonly number[], dashed: boolean) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${MARK_STROKE}${dashed ? ` stroke-dasharray="1 0.8"` : ""}/>`;

/**
 * The poster split onto sheets as one PDF, as the print dialog makes it:
 * a first page that shows how the sheets fit together, then a page per
 * sheet with its part of the poster, crop marks and its name.
 */
export const exportTiles = async ({
  drawing,
  fit,
  plan,
  title,
  background,
  words,
  progress,
}: {
  drawing: PosterDrawing;
  fit: PaperFit;
  plan: TilePlan;
  title: string;
  background: string;
  words: TileWords;
  progress: (share: number) => void;
}): Promise<PosterFile> => {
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
    wrappedTo(`${index + 1}. ${step}`, perLine, ({ length }) => length).map(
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
    `<svg x="${margin}" y="${top}" width="${fit.width * scale}" height="${fit.height * scale}" viewBox="0 0 ${fit.width} ${fit.height}">${grid}</svg>`,
    steps,
  ].join("");
  const pages = writtenAhead<PdfPage>();
  let done = 0;
  const add = async (placed: Placed, over: string): Promise<void> => {
    const write = await sheetPage(plan, drawing, background, placed, over);
    await pages.add(async () => {
      const page = await write();
      done += 1;
      progress(done / (tiles.length + 1));
      return page;
    });
  };
  await add(
    {
      box: { height: fit.height, left: 0, top: 0, width: fit.width },
      scale,
      x: margin,
      y: top,
    },
    overview
  );
  for (const tile of tiles) {
    const { corners, ticks } = marksOf(plan, tile);
    const marks = [
      ...corners.map((stroke) => line(stroke, false)),
      ...ticks.map((stroke) => line(stroke, true)),
      `<text x="${plan.sheetWidth / 2}" y="${plan.sheetHeight - margin / 2 + 1}" text-anchor="middle" font-family="${SHEET_FONT}" font-size="2.6">${escaped(words.label(tile.column, tile.row))}</text>`,
    ].join("");
    await add(
      {
        box: {
          height: plan.areaHeight,
          left: tile.x,
          top: tile.y,
          width: plan.areaWidth,
        },
        scale: 1,
        x: margin,
        y: margin,
      },
      marks
    );
  }
  return {
    bytes: pdfOfPages(await pages.all()),
    dpi: dpiFor("pdf", plan.sheetWidth, plan.sheetHeight),
    mimeType: MIME.pdf,
    name: fileName(title, "pdf"),
  };
};
