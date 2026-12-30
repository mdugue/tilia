import { Database } from "bun:sqlite";
// Interactions that take more than one call and recur across the suite.
import { rmSync } from "node:fs";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import type { Locator, Page } from "@playwright/test";
import { readUrahnArchive } from "@urahn/core";

import type { App } from "./app";
import { expect } from "./e2e";
import {
  button,
  byRole,
  byRoleStarting,
  dialog,
  menuItem,
  pageTitle,
  question,
  status,
} from "./query";
import { t } from "./text";

type Reach = "all" | "ancestors" | "circle" | "relatives";
/** Whom the tree shows: the entry of its switch. */
export const treeReach = (page: Page, reach: Reach): Locator =>
  byRole(page, "radio", t(`shell:tree.reaches.${reach}`));

export const chooseTreeReach = async (
  page: Page,
  reach: Reach
): Promise<void> => {
  await treeReach(page, reach).click();
  await expect(treeReach(page, reach)).toBeChecked();
};

/** Goes to a route and waits for the page that belongs there. */
export const openRoute = async (
  app: App,
  route: string,
  title: string
): Promise<Page> => {
  await app.goto(route);
  await expect(pageTitle(app.page, title)).toBeVisible();
  return app.page;
};

/**
 * Opens the record at `route` in its edit state; `name` is the record's.
 * The page keeps its title while it is edited, so Save tells the state.
 */
export const openEditPage = async (
  app: App,
  route: string,
  name: string
): Promise<Page> => {
  const page = await openRoute(app, `${route}/edit`, name);
  await expect(button(page, t("registers:record.done"))).toBeVisible();
  return page;
};

/** "Fertig" on a record page: it stores the draft and leads to the read state. */
export const saveRecord = async (page: Page, title: string): Promise<void> => {
  await button(page, t("registers:record.done")).click();
  await expect(button(page, t("registers:record.edit"))).toBeVisible();
  await expect(pageTitle(page, title)).toBeVisible();
};

/** "…", then Delete on a record's read page: the question follows. */
export const askToDelete = async (page: Page): Promise<void> => {
  await button(page, t("common:actions.more")).click();
  await menuItem(page, t("registers:record.delete")).click();
};

/** Answers "Discard changes?" with yes. */
export const discardChanges = async (page: Page): Promise<void> => {
  await button(
    question(page, t("registers:record.discard.title")),
    t("registers:record.discard.confirm")
  ).click();
};

/**
 * "Verwerfen" on a page with changes, and yes to "Discard changes?": it leads
 * to the read state of the page with this title.
 */
export const cancelEdit = async (page: Page, title: string): Promise<void> => {
  await button(page, t("registers:record.discard.confirm")).click();
  await discardChanges(page);
  await expect(pageTitle(page, title)).toBeVisible();
  await expect(button(page, t("registers:record.edit"))).toBeVisible();
};

/** While a page is edited, the line under its title counts the changes. */
export const expectChanges = async (
  page: Page,
  count: number
): Promise<void> => {
  await expect(
    page.getByText(t("registers:record.changes", { count }), { exact: true })
  ).toBeVisible();
};

/** The line under the title of a page that is edited and holds nothing. */
export const expectNoChanges = async (page: Page): Promise<void> => {
  await expect(
    page.getByText(t("registers:record.noChanges"), { exact: true })
  ).toBeVisible();
};

/** Opens the register of persons and expects this many, none filtered. */
export const expectPersons = async (app: App, count: number): Promise<Page> => {
  const page = await openRoute(app, "/family/list", t("shell:nav.family"));
  await expect(
    status(page, t("common:count.persons", { count }))
  ).toBeVisible();
  return page;
};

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
  // A found record goes on after its name ("Sachsen, Deutschland").
  const found =
    search === undefined
      ? byRole(box.page(), "option", option)
      : byRoleStarting(box.page(), "option", option);
  await found.click();
};

/** Empties a picker with the cross in its field. */
export const clearPicker = async (box: Locator): Promise<void> => {
  // The cross has no name of its own field; it sits beside the box.
  await button(box.locator("xpath=.."), t("common:actions.remove")).click();
};

/**
 * Picks a person in the person picker, the dialog that opens wherever an
 * existing person is linked. `title` is the dialog's title, `listed` the
 * person as the picker lists them: "Wolf, Sabine".
 */
export const pickPerson = async (
  page: Page,
  title: string,
  listed: string
): Promise<void> => {
  const picker = dialog(page, title);
  await picker.getByRole("combobox").fill(listed.replace(",", ""));
  await byRoleStarting(picker, "option", listed).click();
};

/**
 * Types a name nobody has into the person picker and takes its last
 * entry, which creates that person.
 */
export const createPerson = async (
  page: Page,
  title: string,
  name: string
): Promise<void> => {
  const picker = dialog(page, title);
  await picker.getByRole("combobox").fill(name);
  await byRole(
    picker,
    "option",
    t("common:personPicker.create", { name })
  ).click();
};

/** A file as the user would pick it from disk. */
interface PickedFile {
  name: string;
  mimeType: string;
  buffer: Buffer;
}

// The smallest PNG there is: one transparent pixel.
const PIXEL_PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

/** A picture file with this name. All of them have the same bytes. */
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

const savedFolders: string[] = [];
process.on("exit", () => {
  for (const folder of savedFolders) {
    rmSync(folder, { force: true, recursive: true });
  }
});

/** A folder of its own for a file a test takes out, removed after the run. */
const scratchFolder = async (): Promise<string> => {
  const folder = await mkdtemp(path.join(tmpdir(), "urahn-e2e-"));
  savedFolders.push(folder);
  return folder;
};

/**
 * Making a file is work of the app, not a click: the PDF of a folded plan,
 * front and back, took longer than the 7 s of an action on a busy runner
 * (three runs on 2026-12-22).
 */
const DOWNLOAD_TIMEOUT_MS = 20_000;

/** Clicks something that saves a file and returns where the file landed. */
export const saveFile = async (opener: Locator): Promise<string> => {
  const [download] = await Promise.all([
    opener.page().waitForEvent("download", { timeout: DOWNLOAD_TIMEOUT_MS }),
    opener.click(),
  ]);
  // Kept under its own name: an import goes by the file's ending.
  const folder = await scratchFolder();
  const file = path.join(folder, download.suggestedFilename());
  await download.saveAs(file);
  return file;
};

declare global {
  /** The files of the save dialog's stand-in (`e2e-hook.ts` in the app). */
  var urahnE2eFiles:
    | Map<string, { bytes: Uint8Array; lastModified: number }>
    | undefined;
}

/**
 * A file the app wrote through the save dialog's stand-in (`saveDialog`),
 * copied out of the browser. Returns where the copy is.
 */
export const fileOnComputer = async (
  page: Page,
  name: string
): Promise<string> => {
  const bytes = await page.evaluate((fileName) => {
    const files = globalThis.urahnE2eFiles;
    return [...(files?.get(fileName)?.bytes ?? [])];
  }, name);
  const folder = await scratchFolder();
  const copy = path.join(folder, name);
  await Bun.write(copy, new Uint8Array(bytes));
  return copy;
};

/** Changes such a file behind the app's back, as another program would. */
export const changeOnComputer = async (
  page: Page,
  name: string
): Promise<void> => {
  await page.evaluate((fileName) => {
    const files = globalThis.urahnE2eFiles;
    const before = files?.get(fileName)?.lastModified ?? 0;
    files?.set(fileName, {
      bytes: new TextEncoder().encode("changed by another program"),
      lastModified: before + 1,
    });
  }, name);
};

/** Copies such a file under another name, as a copy kept elsewhere. */
export const copyOnComputer = async (
  page: Page,
  from: string,
  to: string
): Promise<void> => {
  await page.evaluate(
    ({ source, target }) => {
      const files = globalThis.urahnE2eFiles;
      const file = files?.get(source);
      if (file) {
        files?.set(target, { ...file, bytes: new Uint8Array(file.bytes) });
      }
    },
    { source: from, target: to }
  );
};

/**
 * Opens a file of the save dialog's stand-in through the open dialog's
 * stand-in, which answers with the file named in `urahnE2ePick`.
 */
export const openOnComputer = async (
  opener: Locator,
  name: string
): Promise<void> => {
  await opener.page().evaluate((fileName) => {
    Object.assign(globalThis, { urahnE2ePick: fileName });
  }, name);
  await opener.click();
};

/** Saves through the save dialog's stand-in under a name of its own. */
export const saveOnComputerAs = async (
  opener: Locator,
  name: string
): Promise<void> => {
  await opener.page().evaluate((fileName) => {
    Object.assign(globalThis, { urahnE2eSaveAs: fileName });
  }, name);
  await opener.click();
};

/**
 * One column of a table in such a file, in order, read from its
 * `tree.sqlite` as another program on the computer would: what the app has
 * written there.
 */
const columnInFile = async (
  page: Page,
  name: string,
  table: string,
  column: string
): Promise<string[]> => {
  const copy = await fileOnComputer(page, name);
  const { sqlite } = await readUrahnArchive(
    new Uint8Array(await Bun.file(copy).arrayBuffer())
  );
  const database = path.join(await scratchFolder(), "tree.sqlite");
  await Bun.write(database, sqlite);
  const opened = new Database(database, { readonly: true });
  try {
    return opened
      .query<{ value: string }, []>(
        `SELECT ${column} AS value FROM ${table} WHERE deleted_at IS NULL ORDER BY value`
      )
      .all()
      .map((row) => row.value);
  } finally {
    opened.close();
  }
};

/** The names of the places in such a file. */
export const placeNamesInFile = async (
  page: Page,
  name: string
): Promise<string[]> => await columnInFile(page, name, "places", "name");

/** The kinds of the posters kept in such a file. */
export const designKindsInFile = async (
  page: Page,
  name: string
): Promise<string[]> =>
  await columnInFile(page, name, "poster_designs", "kind");

/**
 * Chooses an entry of an event row's one menu ("Mehr zu …"): adding people,
 * a description, a cause or a source, or removing the event.
 */
export const fromEventMenu = async (
  row: Locator,
  event: string,
  entry: string
): Promise<void> => {
  await button(row, t("persons:edit.events.details", { event })).click();
  await menuItem(row.page(), entry).click();
};

const widthOf = async (picture: Locator): Promise<number> => {
  const box = await picture.boundingBox();
  return Math.round(box?.width ?? 0);
};

/**
 * Zooms into a picture as a trackpad pinch does (a wheel with Ctrl held),
 * and shows it whole again with a double press.
 */
export const expectPinchZooms = async (
  page: Page,
  picture: Locator
): Promise<void> => {
  // Hovering waits until the page has arrived and the picture stands still.
  await picture.hover();
  // It can still be measured without a size while it is laid out anew.
  await expect.poll(async () => await widthOf(picture)).toBeGreaterThan(0);
  const whole = await widthOf(picture);
  await page.keyboard.down("Control");
  await page.mouse.wheel(0, -120);
  await page.keyboard.up("Control");
  await expect.poll(async () => await widthOf(picture)).toBeGreaterThan(whole);
  await picture.dblclick();
  await expect.poll(async () => await widthOf(picture)).toBe(whole);
};
