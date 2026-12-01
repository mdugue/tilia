import type { Locator, Page } from "@playwright/test";

import type { App } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import { button, byRole, dialog, pageTitle, textbox } from "./harness/query";
import { t } from "./harness/text";

const LEIPZIG = "Leipzig";

const renamePlace = async (
  app: App,
  from: string,
  to: string
): Promise<void> => {
  const { page } = app;
  await app.goto(`/places/${app.demo.placeId(LEIPZIG)}/edit`);
  await expect(
    pageTitle(page, t("registers:record.editTitle", { name: from }))
  ).toBeVisible();
  await textbox(page, t("places:fields.name")).fill(to);
  await button(page, t("common:actions.save")).click();
  await expect(pageTitle(page, to)).toBeVisible();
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
  await history
    .getByTitle(t("changes:action.undoTo"), { exact: true })
    .last()
    .click();
  await expect(pageTitle(page, LEIPZIG)).toBeVisible();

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
  await button(page, t("common:actions.more")).click();
  await byRole(page, "menuitem", t("registers:record.delete")).click();
  await button(
    page.getByRole("alertdialog"),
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

  await page.keyboard.press("Control+k");
  const palette = dialog(page, t("shell:palette.title"));
  await palette.getByRole("combobox").fill(t("shell:palette.undo"));
  await byRole(palette, "option", t("shell:palette.undo")).click();
  await expect(pageTitle(page, LEIPZIG)).toBeVisible();
});
