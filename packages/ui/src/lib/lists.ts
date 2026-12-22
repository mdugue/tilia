const formats = new Map<string, Intl.ListFormat>();

/** Words in a row, "Nachname, Vorname und Geburtsort", one formatter per language. */
export const listOf = (locale: string, words: readonly string[]): string => {
  let format = formats.get(locale);
  if (!format) {
    format = new Intl.ListFormat(locale, { type: "conjunction" });
    formats.set(locale, format);
  }
  return format.format(words);
};
