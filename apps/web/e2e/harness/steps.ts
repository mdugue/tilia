// Interactions that take more than one call and recur across the suite.
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import type { Locator, Page } from "@playwright/test";

import { escapeRegExp } from "./query";

/**
 * Picks an option of a select or a searchable picker (both are
 * comboboxes). `search` is typed first where the box takes text.
 */
export const choose = async (
  box: Locator,
  option: string,
  search?: string
): Promise<void> => {
  await box.click();
  if (search !== undefined) {
    await box.fill(search);
  }
  // A picker's option reads "Sachsen, Deutschland": match from the start.
  const name =
    search === undefined ? option : new RegExp(`^${escapeRegExp(option)}`, "u");
  await box.page().getByRole("option", { exact: true, name }).first().click();
};

/** Empties a picker with the cross in its field. */
export const clearPicker = async (
  box: Locator,
  label: string
): Promise<void> => {
  await box
    .locator("xpath=..")
    .getByRole("button", { exact: true, name: label })
    .click();
};

/**
 * Picks a person in the person picker, the dialog that opens wherever an
 * existing person is linked. `title` is the dialog's title, `query` what
 * is typed; it must narrow the list down to the person, who is the first hit.
 */
export const pickPerson = async (
  page: Page,
  title: string,
  query: string
): Promise<void> => {
  const picker = page.getByRole("dialog", { exact: true, name: title });
  await picker.getByRole("combobox").fill(query);
  await picker.getByRole("option").first().click();
};

/** A file as the user would pick it from disk. */
export interface PickedFile {
  name: string;
  mimeType: string;
  buffer: Buffer;
}

// The smallest PNG there is: one transparent pixel.
const PIXEL_PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

/** A picture file with this name; the same name gives the same bytes. */
export const pictureFile = (name: string): PickedFile => ({
  buffer: Buffer.from(PIXEL_PNG, "base64"),
  mimeType: "image/png",
  name,
});

/**
 * Clicks something that opens the system's file dialog and answers it
 * with these files.
 */
export const pickFiles = async (
  opener: Locator,
  files: PickedFile[] | string
): Promise<void> => {
  // Both at once: a click that fails must not leave the wait unanswered.
  const [chooser] = await Promise.all([
    opener.page().waitForEvent("filechooser"),
    opener.click(),
  ]);
  await chooser.setFiles(files);
};

/** Clicks something that saves a file and returns where the file landed. */
export const saveFile = async (opener: Locator): Promise<string> => {
  const [download] = await Promise.all([
    opener.page().waitForEvent("download"),
    opener.click(),
  ]);
  // Kept under its own name: an import goes by the file's ending.
  const folder = await mkdtemp(path.join(tmpdir(), "urahn-e2e-"));
  const file = path.join(folder, download.suggestedFilename());
  await download.saveAs(file);
  return file;
};
