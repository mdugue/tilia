// Locators by role and exact accessible name. Playwright matches names as
// substrings by default, so "Anna Lindner" would also find the heading
// "Anna Lindner bearbeiten"; every query here is exact.
import type { Locator, Page } from "@playwright/test";

type Root = Page | Locator;
type Role = Parameters<Page["getByRole"]>[0];

/** The element with this role and exactly this accessible name. */
export const byRole = (root: Root, role: Role, name: string): Locator =>
  root.getByRole(role, { exact: true, name });

const REGEXP_SPECIALS = /[.*+?^${}()|[\]\\]/gu;
export const escapeRegExp = (text: string): string =>
  text.replaceAll(REGEXP_SPECIALS, String.raw`\$&`);

/**
 * For a name that goes on after what the test knows: a tab with its
 * count ("Notizen 2"), a button with its explanation. Matched from the
 * start, never anywhere inside.
 */
export const byRoleStarting = (root: Root, role: Role, name: string): Locator =>
  root.getByRole(role, { name: new RegExp(`^${escapeRegExp(name)}`, "u") });

export const button = (root: Root, name: string): Locator =>
  byRole(root, "button", name);

export const textbox = (root: Root, name: string): Locator =>
  byRole(root, "textbox", name);

export const combobox = (root: Root, name: string): Locator =>
  byRole(root, "combobox", name);

/** A page's title is its only level-one heading. */
export const pageTitle = (root: Root, name: string): Locator =>
  root.getByRole("heading", { exact: true, level: 1, name });

/** A titled section of a page (`<section aria-labelledby>`). */
export const region = (root: Root, name: string): Locator =>
  byRole(root, "region", name);

export const dialog = (root: Root, name: string): Locator =>
  byRole(root, "dialog", name);

/** A live line of the page with exactly this text, e.g. a register's count. */
export const status = (root: Root, text: string): Locator =>
  root
    .getByRole("status")
    .filter({ hasText: new RegExp(`^${escapeRegExp(text)}$`, "u") });

/**
 * A toast with this text. ui-sdk also reads it out through a hidden live
 * line for a moment; that copy lies outside every region.
 */
export const toast = (root: Root, text: string): Locator =>
  root.getByRole("region").getByText(text, { exact: true });

/** A question the app asks before it deletes or discards something. */
export const question = (root: Root, title: string): Locator =>
  byRole(root, "alertdialog", title);

export const menuItem = (root: Root, name: string): Locator =>
  byRole(root, "menuitem", name);

/** A link whose name starts with this, e.g. a person with their dates. */
export const linkStarting = (root: Root, name: string): Locator =>
  byRoleStarting(root, "link", name);

/**
 * A field in the title of a record's page: the name of a person or place,
 * which is a field where it is read while the page is edited.
 */
export const titleField = (root: Root, label: string): Locator =>
  textbox(root.getByRole("heading", { level: 2 }), label);
