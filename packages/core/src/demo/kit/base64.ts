const ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const SIX_BITS = 0x3f;
const GROUP = 3;

const charAt = (index: number): string => ALPHABET.charAt(index & SIX_BITS);

/** Standard base64 with padding; pure TS so it runs on every platform. */
export const base64Of = (bytes: Uint8Array): string => {
  let out = "";
  for (let index = 0; index < bytes.length; index += GROUP) {
    const first = bytes[index] ?? 0;
    const second = bytes[index + 1];
    const third = bytes[index + 2];
    const chunk = (first << 16) | ((second ?? 0) << 8) | (third ?? 0);
    out += charAt(chunk >> 18) + charAt(chunk >> 12);
    out += second === undefined ? "=" : charAt(chunk >> 6);
    out += third === undefined ? "=" : charAt(chunk);
  }
  return out;
};

export const dataUrlOf = (bytes: Uint8Array, mimeType: string): string =>
  `data:${mimeType};base64,${base64Of(bytes)}`;
