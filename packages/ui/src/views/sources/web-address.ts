const HAS_WEB_SCHEME = /^https?:\/\//iu;

/**
 * Where the web address of a citation leads; null for text that is none.
 * Files also bring "www.archiv.de/1", which a link would look for inside
 * the app.
 */
export const webAddressOf = (text: string): string | null => {
  const typed = text.trim();
  if (HAS_WEB_SCHEME.test(typed)) {
    return URL.canParse(typed) ? typed : null;
  }
  const address = `https://${typed}`;
  if (!URL.canParse(address)) {
    return null;
  }
  const { hostname, username } = new URL(address);
  return hostname.includes(".") && username === "" ? address : null;
};
