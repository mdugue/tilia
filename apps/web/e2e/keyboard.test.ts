import type { Locator, Page } from "@playwright/test";

import { e2e, expect } from "./harness/e2e";
import {
  button,
  byRole,
  dialog,
  escapeRegExp,
  pageTitle,
} from "./harness/query";
import { openEditPage, openRoute, treeReach } from "./harness/steps";
import { t } from "./harness/text";

// The app by keyboard (D-79): the keys of the catalog, the palette that
// lists what a page offers, and the overview behind `?`.

const SABINE = "Sabine Wolf";
const FATHER = "Dieter Wolf";
const MOTHER = "Renate Brandt";

/**
 * A person in a fan chart or pedigree. Their link leads with how they are
 * related to the person in the middle, which the test does not spell out.
 */
const chartPerson = (chart: Locator, name: string): Locator =>
  chart.getByRole("link", {
    name: new RegExp(`: ${escapeRegExp(name)}(,|$)`, "u"),
  });

/** Sabine's chart of this kind, with the keyboard on her and nowhere else. */
const chartOfSabine = async (
  page: Page,
  title: "fan:chart.fanTitle" | "fan:chart.pedigreeTitle"
): Promise<Locator> => {
  const chart = byRole(page, "group", t(title, { name: SABINE }));
  const sabine = chartPerson(chart, SABINE);
  await expect(sabine).toBeVisible();
  // One stop for Tab in the whole chart: Sabine's slot, not the surface.
  await expect(sabine).toHaveAttribute("tabindex", "0");
  await expect(chartPerson(chart, FATHER)).toHaveAttribute("tabindex", "-1");
  await expect(chart).toHaveAttribute("tabindex", "-1");
  await sabine.focus();
  return chart;
};

e2e("G, then P leads to the persons", async (app) => {
  const { page } = app;
  await expect(pageTitle(page, t("shell:nav.overview"))).toBeVisible();

  await page.keyboard.press("g");
  await expect(byRole(page, "status", t("shell:keys.goBar"))).toBeVisible();
  await page.keyboard.press("p");
  await expect(pageTitle(page, t("shell:nav.family"))).toBeVisible();
});

e2e("G and N rest while a page is edited", async (app) => {
  const page = await openEditPage(
    app,
    `/person/${app.demo.personId(SABINE)}`,
    SABINE
  );
  // The focus on a button, not in a field: letters typed now reach the page.
  await button(page, t("persons:family.addPartner")).focus();
  await page.keyboard.press("g");
  await expect(byRole(page, "status", t("shell:keys.goBar"))).toHaveCount(0);
  await page.keyboard.press("p");
  await page.keyboard.press("n");
  // Escape after them ends the editing: it lands on Sabine's page, not on
  // the persons G, then P would have led to, nor on a new person.
  await page.keyboard.press("Escape");
  await expect(button(page, t("registers:record.edit"))).toBeVisible();
  await expect(pageTitle(page, SABINE)).toBeVisible();
});

e2e("slash and Arrow Down lead from the search into the list", async (app) => {
  const page = await openRoute(app, "/family/list", t("shell:nav.family"));

  await page.keyboard.press("/");
  const search = byRole(page, "searchbox", t("registers:persons.search"));
  await expect(search).toBeFocused();
  await search.pressSequentially(SABINE);
  // The list filters a moment after the typing: Arrow Down before that
  // lands on the first row of the whole register.
  await expect(
    byRole(page, "table", t("shell:nav.persons")).getByRole("row").nth(1)
  ).toContainText("Wolf, Sabine");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(pageTitle(page, SABINE)).toBeVisible();
});

e2e("E edits a record and Escape leads back to the list", async (app) => {
  const page = await openRoute(
    app,
    `/person/${app.demo.personId(SABINE)}`,
    SABINE
  );

  await page.keyboard.press("e");
  await expect(button(page, t("registers:record.done"))).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button(page, t("registers:record.edit"))).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(pageTitle(page, t("shell:nav.family"))).toBeVisible();
});

e2e("the palette offers what the page can do", async (app) => {
  const page = await openRoute(
    app,
    `/person/${app.demo.personId(SABINE)}`,
    SABINE
  );

  await page.keyboard.press("ControlOrMeta+k");
  const palette = dialog(page, t("shell:palette.title"));
  await expect(palette.getByText(t("shell:keys.onThisPage"))).toBeVisible();
  await byRole(palette, "option", t("registers:record.edit")).click();
  await expect(button(page, t("registers:record.done"))).toBeVisible();
});

e2e("the overview lists the keys of the page", async (app) => {
  const page = await openRoute(
    app,
    `/person/${app.demo.personId(SABINE)}`,
    SABINE
  );

  await page.keyboard.press("?");
  const help = dialog(page, t("shell:shortcuts.title"));
  await expect(help.getByText(t("shell:keys.groups.record"))).toBeVisible();
  await expect(help.getByText(t("shell:commands.record.back"))).toBeVisible();
});

e2e("single keys can be switched off, held keys stay", async (app) => {
  const page = await openRoute(app, "/family/list", t("shell:nav.family"));

  await page.keyboard.press("?");
  const help = dialog(page, t("shell:shortcuts.title"));
  await byRole(help, "switch", t("shell:shortcuts.characterKeys")).click();
  await page.keyboard.press("Escape");
  await expect(help).toHaveCount(0);

  await page.keyboard.press("n");
  await page.keyboard.press("ControlOrMeta+k");
  await expect(dialog(page, t("shell:palette.title"))).toBeVisible();
  await expect(pageTitle(page, t("shell:nav.family"))).toBeVisible();
});

e2e("the kinds of tree carry their keys, and 7 picks the fan", async (app) => {
  const { page } = app;
  await openRoute(
    app,
    `/family/graph/${app.demo.personId(SABINE)}`,
    t("shell:nav.family")
  );
  await expect(
    byRole(page, "radio", t("shell:tree.modes.map"))
  ).toHaveAttribute("aria-keyshortcuts", "3");

  await page.keyboard.press("7");
  await expect(treeReach(page, "ancestors")).toBeChecked();
  await expect(button(page, t("shell:tree.asFan"))).toHaveAttribute(
    "aria-pressed",
    "true"
  );
});

e2e("the arrow keys go through the generations of a fan", async (app) => {
  const page = await openRoute(
    app,
    `/family/fan/${app.demo.personId(SABINE)}`,
    t("shell:nav.family")
  );
  const chart = await chartOfSabine(page, "fan:chart.fanTitle");

  await page.keyboard.press("ArrowUp");
  await expect(chartPerson(chart, FATHER)).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(chartPerson(chart, MOTHER)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(chartPerson(chart, SABINE)).toBeFocused();
});

e2e("+ holds the person in the middle, 0 shows everybody", async (app) => {
  const page = await openRoute(
    app,
    `/family/pedigree/${app.demo.personId(SABINE)}`,
    t("shell:nav.family")
  );
  const chart = await chartOfSabine(page, "fan:chart.pedigreeTitle");
  const eldest = chart.getByRole("link").last();
  await expect(eldest).toBeInViewport({ ratio: 0.99 });

  for (let step = 0; step < 4; step += 1) {
    await page.keyboard.press("+");
  }
  await expect(eldest).not.toBeInViewport();
  await expect(chartPerson(chart, SABINE)).toBeInViewport({ ratio: 0.99 });
  await page.keyboard.press("0");
  await expect(eldest).toBeInViewport({ ratio: 0.99 });
});

e2e("the arrow keys go through the generations of a pedigree", async (app) => {
  const page = await openRoute(
    app,
    `/family/pedigree/${app.demo.personId(SABINE)}`,
    t("shell:nav.family")
  );
  const chart = await chartOfSabine(page, "fan:chart.pedigreeTitle");

  await page.keyboard.press("ArrowUp");
  // Their union stands between the two, right above their child.
  await page.keyboard.press("ArrowRight");
  await expect(chartPerson(chart, MOTHER)).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(chartPerson(chart, FATHER)).toBeFocused();
  await page.keyboard.press("Home");
  await expect(chartPerson(chart, SABINE)).toBeFocused();
});
