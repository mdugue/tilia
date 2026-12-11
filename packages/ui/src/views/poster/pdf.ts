/**
 * A PDF of one page made of JPEG pictures, enough for a poster rendered in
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

export const pdfOfPictures = (
  pageWidth: number,
  pageHeight: number,
  pictures: readonly PdfPicture[]
): Uint8Array => {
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
  // Objects: 1 catalog, 2 pages, 3 page, 4 content, 5… the pictures.
  const first = 5;
  write("%PDF-1.4\n%âãÏÓ\n");
  object(1, () => {
    write("<< /Type /Catalog /Pages 2 0 R >>");
  });
  object(2, () => {
    write("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  });
  const names = pictures
    .map((_, index) => `/Im${index} ${first + index} 0 R`)
    .join(" ");
  object(3, () => {
    write(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${number(pageWidth)} ${number(pageHeight)}] /Resources << /XObject << ${names} >> >> /Contents 4 0 R >>`
    );
  });
  const content = pictures
    .map(
      (picture, index) =>
        `q ${number(picture.width)} 0 0 ${number(picture.height)} ${number(picture.x)} ${number(pageHeight - picture.y - picture.height)} cm /Im${index} Do Q`
    )
    .join("\n");
  object(4, () => {
    write(`<< /Length ${encoder.encode(content).length} >>\nstream\n`);
    write(content);
    write("\nendstream");
  });
  for (const [index, picture] of pictures.entries()) {
    object(first + index, () => {
      write(
        `<< /Type /XObject /Subtype /Image /Width ${picture.pixelWidth} /Height ${picture.pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${picture.jpeg.length} >>\nstream\n`
      );
      write(picture.jpeg);
      write("\nendstream");
    });
  }
  const count = first + pictures.length;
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
