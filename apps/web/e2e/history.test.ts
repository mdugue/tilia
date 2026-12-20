import type { Locator, Page } from "@playwright/test";

import type { App } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import {
  button,
  byRole,
  dialog,
  pageTitle,
  question,
  textbox,
} from "./harness/query";
import {
  askToDelete,
  expectChanges,
  expectNoChanges,
  openEditPage,
  saveRecord,
} from "./harness/steps";
import { t } from "./harness/text";

const LEIPZIG = "Leipzig";

const renamePlace = async (
  app: App,
  from: string,
  to: string
): Promise<void> => {
  const { page } = app;
  await openEditPage(app, `/places/${app.demo.placeId(LEIPZIG)}`, from);
  await textbox(page, t("places:fields.name")).fill(to);
  await saveRecord(page, to);
};

const openHistory = async (page: Page): Promise<Locator> => {
  await button(page, t("changes:open")).click();
  const history = dialog(page, t("changes:title"));
  await expect(history).toBeVisible();
  return history;
};

e2e("a change is undone and redone from the history", async (app) => {
  const { page } = app;
  await renamePlace(app, LEIPZIG, "Leipzig an der Pleiße");

  const history = await openHistory(page);
  await button(history, t("changes:undo")).click();
  await expect(pageTitle(page, LEIPZIG)).toBeVisible();
  await expect(button(history, t("changes:undo"))).toBeDisabled();

  await button(history, t("changes:redo")).click();
  await expect(pageTitle(page, "Leipzig an der Pleiße")).toBeVisible();
  await expect(button(history, t("changes:redo"))).toBeDisabled();
});

e2e("an undone change stays undone after a reload", async (app) => {
  const { page } = app;
  await renamePlace(app, LEIPZIG, "Leipzig an der Pleiße");
  const history = await openHistory(page);
  await button(history, t("changes:undo")).click();
  await expect(pageTitle(page, LEIPZIG)).toBeVisible();

  await app.reload();
  await expect(pageTitle(page, LEIPZIG)).toBeVisible();
  const reopened = await openHistory(page);
  await expect(button(reopened, t("changes:redo"))).toBeEnabled();
});

e2e("several changes are undone up to a point", async (app) => {
  const { page } = app;
  await renamePlace(app, LEIPZIG, "Leipzig I");
  await renamePlace(app, "Leipzig I", "Leipzig II");

  const history = await openHistory(page);
  // Newest first: the last entry is the first rename.
  // A row is named by the change it lists; its title says what a click
  // does to it.
  // oxlint-disable-next-line playwright/no-get-by-title
  await history
    .getByTitle(t("changes:action.undoTo"), { exact: true })
    .last()
    .click();
  await expect(pageTitle(page, LEIPZIG)).toBeVisible();

  // oxlint-disable-next-line playwright/no-get-by-title
  await history
    .getByTitle(t("changes:action.redoTo"), { exact: true })
    .last()
    .click();
  await expect(pageTitle(page, "Leipzig I")).toBeVisible();
});

e2e("a deleted person comes back with undo", async (app) => {
  const { page } = app;
  const name = "Sabine Wolf";
  await app.goto(`/person/${app.demo.personId(name)}`);
  await expect(pageTitle(page, name)).toBeVisible();
  await askToDelete(page);
  await button(
    question(page, t("persons:header.deleteTitle", { name })),
    t("common:actions.delete")
  ).click();
  await expect(pageTitle(page, name)).toBeHidden();

  const history = await openHistory(page);
  await button(history, t("changes:undo")).click();
  await expect(button(history, t("changes:undo"))).toBeDisabled();
  await page.keyboard.press("Escape");
  await app.goto(`/person/${app.demo.personId(name)}`);
  await expect(pageTitle(page, name)).toBeVisible();
});

e2e("the last change is undone from the command palette", async (app) => {
  const { page } = app;
  await renamePlace(app, LEIPZIG, "Leipzig an der Pleiße");

  await page.keyboard.press("ControlOrMeta+k");
  const palette = dialog(page, t("shell:palette.title"));
  await palette.getByRole("combobox").fill(t("shell:palette.undo"));
  await byRole(palette, "option", t("shell:palette.undo")).click();
  await expect(pageTitle(page, LEIPZIG)).toBeVisible();
});

e2e("the keys undo and redo the last change", async (app) => {
  const { page } = app;
  await renamePlace(app, LEIPZIG, "Leipzig an der Pleiße");

  await page.keyboard.press("ControlOrMeta+z");
  await expect(pageTitle(page, LEIPZIG)).toBeVisible();
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(pageTitle(page, "Leipzig an der Pleiße")).toBeVisible();
});

e2e("the keys undo nothing from before the project was opened", async (app) => {
  const { page } = app;
  await renamePlace(app, LEIPZIG, "Leipzig an der Pleiße");
  await app.reload();
  await expect(pageTitle(page, "Leipzig an der Pleiße")).toBeVisible();

  await page.keyboard.press("ControlOrMeta+z");
  await expect(
    page.getByText(t("shell:undo.older"), { exact: true })
  ).toBeVisible();
  await expect(pageTitle(page, "Leipzig an der Pleiße")).toBeVisible();
});

e2e("the keys go back step by step while a page is edited", async (app) => {
  const page = await openEditPage(
    app,
    `/places/${app.demo.placeId(LEIPZIG)}`,
    LEIPZIG
  );
  const name = textbox(page, t("places:fields.name"));
  await name.fill("Leipzig an der Pleiße");
  await name.blur();
  await expectChanges(page, 1);

  await page.keyboard.press("ControlOrMeta+z");
  await expect(name).toHaveValue(LEIPZIG);
  await expectNoChanges(page);
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(name).toHaveValue("Leipzig an der Pleiße");
  await saveRecord(page, "Leipzig an der Pleiße");
});

e2e("a deleted person comes back from the note that says so", async (app) => {
  const { page } = app;
  const name = "Sabine Wolf";
  await app.goto(`/person/${app.demo.personId(name)}`);
  await expect(pageTitle(page, name)).toBeVisible();
  await askToDelete(page);
  await button(
    question(page, t("persons:header.deleteTitle", { name })),
    t("common:actions.delete")
  ).click();
  await expect(pageTitle(page, name)).toBeHidden();

  await button(page, t("common:actions.undo")).click();
  await app.goto(`/person/${app.demo.personId(name)}`);
  await expect(pageTitle(page, name)).toBeVisible();
});
