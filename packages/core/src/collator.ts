const collators = new Map<string, Intl.Collator>();

/**
 * How names and titles are ordered in the language of the app, which can be
 * another one than the browser's: "Äpfel" beside "Apfel", "S. 9" before
 * "S. 10". A bare `localeCompare` or `Intl.Collator` asks the browser.
 */
export const collatorFor = (locale: string): Intl.Collator => {
  const known = collators.get(locale);
  if (known) {
    return known;
  }
  const collator = new Intl.Collator(locale, {
    numeric: true,
    sensitivity: "base",
  });
  collators.set(locale, collator);
  return collator;
};
