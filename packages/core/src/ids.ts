const HEX: string[] = [];
for (let index = 0; index < 256; index += 1) {
  HEX.push(index.toString(16).padStart(2, "0"));
}

const TIMESTAMP_BYTES = 6;
const UUID_BYTES = 16;
const BYTE = 256;
const VERSION_7 = 0x70;
/** Ids that fit in one millisecond: the 12 bits after the version. */
const COUNTER_SIZE = 0x10_00;
const VARIANT = 0x80;
const VARIANT_MASK = 0x3f;
const VERSION_INDEX = 6;
const VARIANT_INDEX = 8;
const DASH_AFTER = new Set([3, 5, 7, 9]);

let lastTimestamp = 0;
let counter = 0;

/**
 * RFC 9562 UUIDv7: time-ordered, sync-friendly primary keys. They are
 * strictly increasing: those of one millisecond are counted. Moving each on
 * to a millisecond of its own would put the ids of a large import minutes
 * ahead of the clock, and a step stored after the next start before the
 * ones it follows, so undo would take back the wrong one.
 */
export const uuidv7 = (now: number = Date.now()): string => {
  if (now > lastTimestamp) {
    lastTimestamp = now;
    counter = 0;
  } else {
    counter += 1;
    if (counter === COUNTER_SIZE) {
      lastTimestamp += 1;
      counter = 0;
    }
  }
  const bytes = crypto.getRandomValues(new Uint8Array(UUID_BYTES));
  let rest = lastTimestamp;
  for (let index = TIMESTAMP_BYTES - 1; index >= 0; index -= 1) {
    bytes[index] = rest % BYTE;
    rest = Math.floor(rest / BYTE);
  }
  bytes[VERSION_INDEX] = VERSION_7 + Math.floor(counter / BYTE);
  bytes[VERSION_INDEX + 1] = counter % BYTE;
  bytes[VARIANT_INDEX] = ((bytes[VARIANT_INDEX] ?? 0) & VARIANT_MASK) | VARIANT;
  let out = "";
  for (const [index, byte] of bytes.entries()) {
    out += HEX[byte] ?? "";
    if (DASH_AFTER.has(index)) {
      out += "-";
    }
  }
  return out;
};

/** A record that can be recognised in another file. */
export interface Identified {
  id: string;
  uid?: string | null;
}

/**
 * The identity a record shows to other files: the `UID` it came with, else
 * its own id. Every GEDCOM export writes it, so a file that comes back, or a
 * copy someone kept working on, is recognised record by record (D-105).
 */
export const identityOf = (row: Identified): string => row.uid || row.id;
