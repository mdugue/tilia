/**
 * A PDF of pages made of JPEG pictures, enough for a poster rendered in
 * strips: no fonts, no compression of our own, the JPEG bytes are embedded
 * as they are (DCTDecode). Sizes in PDF points, 72 to the inch.
 */
export interface PdfPicture {
  /** JPEG bytes. */
  jpeg: Uint8Array;
  /** Size in pixels. */
  pixelWidth: number;
  pixelHeight: number;
  /** Where it goes on the page, from the top left, in points. */
  x: number;
  y: number;
  width: number;
  height: number;
}

const encoder = new TextEncoder();
const number = (value: number): string =>
  Number.isInteger(value) ? String(value) : value.toFixed(3);

export const MM_TO_POINTS = 72 / 25.4;

/** One page of a PDF: its size in points and the pictures on it. */
export interface PdfPage {
  width: number;
  height: number;
  pictures: readonly PdfPicture[];
}

/**
 * The longest side a page has in its own units, 5.08 m in points: a longer
 * one opens cut off in Acrobat. Beyond it the page counts in larger units.
 */
const LONGEST_SIDE = 14_400;

/** How many points a unit of this page is. */
const unitOf = ({ height, width }: PdfPage): number =>
  Math.max(1, Math.ceil(Math.max(height, width) / LONGEST_SIDE));

/** A PDF of pages made of JPEG pictures, one page per sheet. */
export const pdfOfPages = (pages: readonly PdfPage[]): Uint8Array => {
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const write = (part: string | Uint8Array) => {
    const bytes = typeof part === "string" ? encoder.encode(part) : part;
    chunks.push(bytes);
    length += bytes.length;
  };
  const object = (id: number, body: () => void) => {
    offsets[id] = length;
    write(`${id} 0 obj\n`);
    body();
    write("\nendobj\n");
  };
  // Objects: 1 catalog, 2 pages, then per page its page, its content and
  // its pictures. A picture that comes again on another page is kept once.
  const pageIds: number[] = [];
  const pictureIds = new Map<PdfPicture, number>();
  let next = 3;
  const plan = pages.map((page) => {
    const id = next;
    pageIds.push(id);
    next += 2;
    const fresh = page.pictures.filter((picture) => !pictureIds.has(picture));
    for (const picture of fresh) {
      pictureIds.set(picture, next);
      next += 1;
    }
    return { content: id + 1, fresh, id, page };
  });
  // Units of its own are what a page can have since 1.6.
  const version = pages.some((page) => unitOf(page) > 1) ? "1.6" : "1.4";
  write(`%PDF-${version}\n%âãÏÓ\n`);
  object(1, () => {
    write("<< /Type /Catalog /Pages 2 0 R >>");
  });
  object(2, () => {
    write(
      `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>`
    );
  });
  for (const { id, content, fresh, page } of plan) {
    const unit = unitOf(page);
    const size = (points: number): string => number(points / unit);
    const names = page.pictures
      .map(
        (picture, index) => `/Im${index} ${pictureIds.get(picture) ?? 0} 0 R`
      )
      .join(" ");
    object(id, () => {
      write(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${size(page.width)} ${size(page.height)}]${unit > 1 ? ` /UserUnit ${unit}` : ""} /Resources << /XObject << ${names} >> >> /Contents ${content} 0 R >>`
      );
    });
    const drawn = page.pictures
      .map(
        (picture, index) =>
          `q ${size(picture.width)} 0 0 ${size(picture.height)} ${size(picture.x)} ${size(page.height - picture.y - picture.height)} cm /Im${index} Do Q`
      )
      .join("\n");
    object(content, () => {
      write(`<< /Length ${encoder.encode(drawn).length} >>\nstream\n`);
      write(drawn);
      write("\nendstream");
    });
    for (const picture of fresh) {
      object(pictureIds.get(picture) ?? 0, () => {
        write(
          `<< /Type /XObject /Subtype /Image /Width ${picture.pixelWidth} /Height ${picture.pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${picture.jpeg.length} >>\nstream\n`
        );
        write(picture.jpeg);
        write("\nendstream");
      });
    }
  }
  const count = next;
  const xref = length;
  write(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let id = 1; id < count; id += 1) {
    write(`${String(offsets[id] ?? 0).padStart(10, "0")} 00000 n \n`);
  }
  write(
    `trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  );
  const result = new Uint8Array(length);
  let at = 0;
  for (const chunk of chunks) {
    result.set(chunk, at);
    at += chunk.length;
  }
  return result;
};
