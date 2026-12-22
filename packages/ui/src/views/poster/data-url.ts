/** A file's bytes as a `data:` URL. */
export const dataUrlOf = (bytes: Uint8Array, type: string): string => {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCodePoint(byte);
  }
  return `data:${type};base64,${btoa(binary)}`;
};
