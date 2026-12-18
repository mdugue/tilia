import { fontFacesFor } from "./fonts";
import { MM_TO_POINTS, pdfOfPictures } from "./pdf";
import type { PdfPicture } from "./pdf";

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

interface PosterFile {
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
  const pixelWidth = Math.round((width / MM_PER_INCH) * dpi);
  const pixelHeight = Math.round((height / MM_PER_INCH) * dpi);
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
  const fonts = await fontFacesFor(
    [
      ...new Set(
        [...svg.querySelectorAll("[font-family]")].map(
          (element) => element.getAttribute("font-family") ?? ""
        )
      ),
    ].join(",")
  );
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
  const pixels: [number, number] = [
    Math.round((width / MM_PER_INCH) * dpi),
    Math.round((height / MM_PER_INCH) * dpi),
  ];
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
