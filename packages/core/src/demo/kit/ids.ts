import { createRng } from "./prng";

/*
 * Deterministic ids in UUIDv7 shape (RFC 9562): a 48-bit millisecond
 * timestamp, the version nibble 7, the variant bits 10 and otherwise
 * pseudo-random bits from the seed. The timestamp is a fixed base plus a
 * counter, so ids increase in creation order and never depend on the clock.
 */

/** 2024-01-01T00:00:00Z: creation time of all demo data. */
export const DEMO_BASE_MS = 1_704_067_200_000;

const BYTE = 256;
const UUID_BYTES = 16;
const TIMESTAMP_BYTES = 6;
const VERSION_INDEX = 6;
const VARIANT_INDEX = 8;
const VERSION_7 = 0x70;
const VERSION_MASK = 0x0f;
const VARIANT = 0x80;
const VARIANT_MASK = 0x3f;
const HEX_RADIX = 16;
const DASH_AFTER = new Set([3, 5, 7, 9]);

export type IdFactory = () => string;

const formatUuid = (bytes: readonly number[]): string => {
  let out = "";
  for (const [index, byte] of bytes.entries()) {
    out += byte.toString(HEX_RADIX).padStart(2, "0");
    if (DASH_AFTER.has(index)) {
      out += "-";
    }
  }
  return out;
};

export const createIdFactory = (
  seed: number,
  baseMs: number = DEMO_BASE_MS
): IdFactory => {
  const rng = createRng(seed);
  let counter = 0;
  return () => {
    const bytes: number[] = [];
    let rest = baseMs + counter;
    counter += 1;
    for (let index = 0; index < TIMESTAMP_BYTES; index += 1) {
      bytes.unshift(rest % BYTE);
      rest = Math.floor(rest / BYTE);
    }
    for (let index = TIMESTAMP_BYTES; index < UUID_BYTES; index += 1) {
      bytes.push(rng.int(0, BYTE - 1));
    }
    bytes[VERSION_INDEX] =
      ((bytes[VERSION_INDEX] ?? 0) & VERSION_MASK) | VERSION_7;
    bytes[VARIANT_INDEX] =
      ((bytes[VARIANT_INDEX] ?? 0) & VARIANT_MASK) | VARIANT;
    return formatUuid(bytes);
  };
};
