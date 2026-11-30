const NUMERALS: readonly (readonly [string, number])[] = [
  ["M", 1000],
  ["CM", 900],
  ["D", 500],
  ["CD", 400],
  ["C", 100],
  ["XC", 90],
  ["L", 50],
  ["XL", 40],
  ["X", 10],
  ["IX", 9],
  ["V", 5],
  ["IV", 4],
  ["I", 1],
];

const MAX_ROMAN = 3999;

/** Roman numeral of 1..3999; other numbers stay in Arabic digits. */
export const toRoman = (value: number): string => {
  if (!Number.isInteger(value) || value < 1 || value > MAX_ROMAN) {
    return String(value);
  }
  let rest = value;
  let result = "";
  for (const [numeral, amount] of NUMERALS) {
    while (rest >= amount) {
      result += numeral;
      rest -= amount;
    }
  }
  return result;
};

/** Value of a well-formed Roman numeral (any case), otherwise `null`. */
export const fromRoman = (text: string): number | null => {
  const upper = text.toUpperCase();
  let rest = upper;
  let value = 0;
  for (const [numeral, amount] of NUMERALS) {
    while (rest.startsWith(numeral)) {
      value += amount;
      rest = rest.slice(numeral.length);
    }
  }
  return rest === "" && value > 0 && toRoman(value) === upper ? value : null;
};
