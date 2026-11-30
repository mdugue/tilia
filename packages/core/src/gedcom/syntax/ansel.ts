/**
 * ANSEL (ANSI/NISO Z39.47) with the GEDCOM 5.5.1 extensions.
 * Bytes below 0x80 are ASCII. Combining marks (0xE0-0xFE) come BEFORE their
 * base letter in ANSEL and after it in Unicode.
 */
const SPACING: readonly (readonly [number, number])[] = [
  [0x88, 0x00_98],
  [0x89, 0x00_9c],
  [0x8d, 0x20_0d],
  [0x8e, 0x20_0c],
  [0xa1, 0x01_41],
  [0xa2, 0x00_d8],
  [0xa3, 0x01_10],
  [0xa4, 0x00_de],
  [0xa5, 0x00_c6],
  [0xa6, 0x01_52],
  [0xa7, 0x02_b9],
  [0xa8, 0x00_b7],
  [0xa9, 0x26_6d],
  [0xaa, 0x00_ae],
  [0xab, 0x00_b1],
  [0xac, 0x01_a0],
  [0xad, 0x01_af],
  [0xae, 0x02_bc],
  [0xb0, 0x02_bb],
  [0xb1, 0x01_42],
  [0xb2, 0x00_f8],
  [0xb3, 0x01_11],
  [0xb4, 0x00_fe],
  [0xb5, 0x00_e6],
  [0xb6, 0x01_53],
  [0xb7, 0x02_ba],
  [0xb8, 0x01_31],
  [0xb9, 0x00_a3],
  [0xba, 0x00_f0],
  [0xbc, 0x01_a1],
  [0xbd, 0x01_b0],
  // GEDCOM extension: empty box, black box.
  [0xbe, 0x25_a1],
  [0xbf, 0x25_a0],
  [0xc0, 0x00_b0],
  [0xc1, 0x21_13],
  [0xc2, 0x21_17],
  [0xc3, 0x00_a9],
  [0xc4, 0x26_6f],
  [0xc5, 0x00_bf],
  [0xc6, 0x00_a1],
  // MARC-8 additions: eszett, euro sign.
  [0xc7, 0x00_df],
  [0xc8, 0x20_ac],
  // GEDCOM extension: midline e, midline o, eszett.
  [0xcd, 0x00_65],
  [0xce, 0x00_6f],
  [0xcf, 0x00_df],
];

const COMBINING: readonly (readonly [number, number])[] = [
  [0xe0, 0x03_09],
  [0xe1, 0x03_00],
  [0xe2, 0x03_01],
  [0xe3, 0x03_02],
  [0xe4, 0x03_03],
  [0xe5, 0x03_04],
  [0xe6, 0x03_06],
  [0xe7, 0x03_07],
  [0xe8, 0x03_08],
  [0xe9, 0x03_0c],
  [0xea, 0x03_0a],
  [0xeb, 0xfe_20],
  [0xec, 0xfe_21],
  [0xed, 0x03_15],
  [0xee, 0x03_0b],
  [0xef, 0x03_10],
  [0xf0, 0x03_27],
  [0xf1, 0x03_28],
  [0xf2, 0x03_23],
  [0xf3, 0x03_24],
  [0xf4, 0x03_25],
  [0xf5, 0x03_33],
  [0xf6, 0x03_32],
  [0xf7, 0x03_26],
  [0xf8, 0x03_1c],
  [0xf9, 0x03_2e],
  [0xfa, 0xfe_22],
  [0xfb, 0xfe_23],
  // GEDCOM extension: slash through the character.
  [0xfc, 0x03_38],
  [0xfe, 0x03_13],
];

const SPACING_TABLE = new Map<number, number>(SPACING);
const COMBINING_TABLE = new Map<number, number>(COMBINING);

const ASCII_LIMIT = 0x80;
const REPLACEMENT = 0xff_fd;
const LINE_FEED = 0x0a;
const CARRIAGE_RETURN = 0x0d;
const CHUNK_SIZE = 8192;

const isLineBreak = (byte: number): boolean =>
  byte === LINE_FEED || byte === CARRIAGE_RETURN;

const spacingCodePoint = (byte: number): number =>
  byte < ASCII_LIMIT ? byte : (SPACING_TABLE.get(byte) ?? REPLACEMENT);

/** Decodes ANSEL bytes into NFC-normalised text. */
export const decodeAnsel = (bytes: Uint8Array): string => {
  const chunks: string[] = [];
  let codePoints: number[] = [];
  let pending: number[] = [];
  for (const byte of bytes) {
    const mark = COMBINING_TABLE.get(byte);
    if (mark === undefined) {
      // A mark with no base letter on its line stays where it was.
      if (isLineBreak(byte)) {
        codePoints.push(...pending, byte);
      } else {
        codePoints.push(spacingCodePoint(byte), ...pending);
      }
      pending = [];
    } else {
      pending.push(mark);
    }
    if (codePoints.length >= CHUNK_SIZE) {
      chunks.push(String.fromCodePoint(...codePoints));
      codePoints = [];
    }
  }
  chunks.push(String.fromCodePoint(...codePoints, ...pending));
  return chunks.join("").normalize("NFC");
};
