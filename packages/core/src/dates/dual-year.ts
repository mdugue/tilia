const CENTURY = 100;
const SHORT_SUFFIX_LENGTH = 2;
const LONG_SUFFIX_LENGTH = 3;

/**
 * Suffix of a double-dated year. The usual case (dual year = year + 1) is
 * written with two digits, "1731/32" or "1699/00"; anything else in full,
 * padded to three digits so that it cannot be mistaken for the short form.
 */
export const dualYearSuffix = (year: number, dualYear: number): string =>
  dualYear === year + 1
    ? String(dualYear % CENTURY).padStart(SHORT_SUFFIX_LENGTH, "0")
    : String(dualYear).padStart(LONG_SUFFIX_LENGTH, "0");

/** Inverse of `dualYearSuffix`; the suffix must consist of digits. */
export const expandDualYear = (year: number, suffix: string): number => {
  const value = Number(suffix);
  if (suffix.length > SHORT_SUFFIX_LENGTH) {
    return value;
  }
  const unit = 10 ** suffix.length;
  const candidate = Math.floor(year / unit) * unit + value;
  return candidate > year ? candidate : candidate + unit;
};
