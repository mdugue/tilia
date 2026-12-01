const PRECISION = 100;

/** Coordinates with two decimals keep the markup small and stable. */
export const num = (value: number): string =>
  String(Math.round(value * PRECISION) / PRECISION);
