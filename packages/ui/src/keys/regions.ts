/*
 * F6 and Shift+F6 move between the regions of the window (sidebar, page,
 * the panel beside a tree), as in a browser or a desktop app. A region is
 * an element with `data-region`; inside it the key lands on what is
 * current (the open section in the sidebar), else on the first control.
 */

const TABBABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const visible = (element: HTMLElement): boolean =>
  element.getClientRects().length > 0 && !element.closest("[inert]");

const regions = (): HTMLElement[] =>
  [...document.querySelectorAll<HTMLElement>("[data-region]")].filter(visible);

const landingOf = (region: HTMLElement): HTMLElement => {
  const current = region.querySelector<HTMLElement>('[aria-current="page"]');
  if (current && visible(current)) {
    return current;
  }
  const first = [...region.querySelectorAll<HTMLElement>(TABBABLE)].find(
    visible
  );
  if (first) {
    return first;
  }
  region.tabIndex = -1;
  return region;
};

/** Moves focus to the next region (`1`) or the one before (`-1`). */
export const moveRegion = (step: 1 | -1): void => {
  const all = regions();
  if (all.length === 0) {
    return;
  }
  const active = document.activeElement;
  const at = all.findIndex((region) => region.contains(active));
  const from = at === -1 && step === -1 ? 0 : at;
  const next = all[(from + step + all.length) % all.length];
  if (next) {
    landingOf(next).focus();
  }
};

/**
 * Shift+F10 opens the context menu of what has focus, as the menu key
 * does: the element's own `contextmenu` handler decides what it offers.
 * The menu opens below the element, since there is no pointer.
 */
export const openFocusedMenu = (): void => {
  const target = document.activeElement;
  if (!(target instanceof HTMLElement) || target === document.body) {
    return;
  }
  target.dispatchEvent(
    new MouseEvent("contextmenu", { bubbles: true, cancelable: true })
  );
};
