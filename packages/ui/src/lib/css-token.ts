/*
 * Motion that runs in script (the Web Animations API) still takes its
 * lengths and curves from the tokens in styles.css, read where it starts.
 */

const MS = /ms$/u;

/** The value of a custom property on the root, or `fallback`. */
export const cssToken = (
  style: CSSStyleDeclaration,
  name: string,
  fallback: string
): string => style.getPropertyValue(name).trim() || fallback;

/** A length token such as `--urahn-glide` ("240ms") in milliseconds. */
export const cssMs = (style: CSSStyleDeclaration, name: string): number =>
  Number(cssToken(style, name, "0ms").replace(MS, "")) || 0;
