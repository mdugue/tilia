import type { Locator, Page } from "@playwright/test";

import type { App } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import { DEMO_PERSONS } from "./harness/fixtures";
import {
  button,
  byRole,
  dialog,
  escapeRegExp,
  linkStarting,
  pageTitle,
} from "./harness/query";
import {
  createPerson,
  discardChanges,
  expectChanges,
  expectNoChanges,
  expectPersons,
  openRoute,
} from "./harness/steps";
import { t } from "./harness/text";

const SABINE = "Sabine Wolf";
/** Sabine's great-grandfather, the first of her line without parents. */
const PAUL = "Paul Wolf";

type Kind = "graph" | "fan" | "pedigree" | "circle";

const treeRoute = (app: App, kind: Kind, name: string): string =>
  `/family/${kind}/${app.demo.personId(name)}`;

/** The tree of a person in its edit mode, known by Save in its header. */
const openTreeEdit = async (
  app: App,
  kind: Kind,
  name: string
): Promise<Page> => {
  const page = await openRoute(
    app,
    `${treeRoute(app, kind, name)}/edit`,
    t("shell:tree.editTitle")
  );
  await expect(button(page, t("registers:record.done"))).toBeVisible();
  return page;
};

/** The family graph of a person; the panel beside it names relatives too. */
const graph = (page: Page, name: string): Locator =>
  byRole(page, "group", t("graph:canvas.label", { name }));

/** An empty place for a parent of this person. */
const parentPlace = (page: Page, name: string): Locator =>
  button(page, t("graph:slot.parentOf", { name }));

/**
 * A person in a fan chart or pedigree. Their link leads with how they are
 * related to the person in the middle ("Vater: Dieter Wolf, 1951"), which
 * the test does not spell out.
 */
const chartPerson = (page: Page, name: string): Locator =>
  page.getByRole("link", {
    name: new RegExp(`: ${escapeRegExp(name)}(,|$)`, "u"),
  });

e2e("a parent added in the tree is stored with Save", async (app) => {
  const page = await openTreeEdit(app, "graph", PAUL);
  await parentPlace(page, PAUL).click();
  await createPerson(page, t("families:link.title.parent"), "Erika Wolf");
  await expect(linkStarting(graph(page, PAUL), "Erika Wolf")).toBeVisible();
  await expectChanges(page, 1);
  await button(page, t("registers:record.done")).click();

  await expect(pageTitle(page, t("shell:nav.family"))).toBeVisible();
  await expect(button(page, t("registers:record.edit"))).toBeVisible();
  await expect(linkStarting(graph(page, PAUL), "Erika Wolf")).toBeVisible();
  await expectPersons(app, DEMO_PERSONS + 1);
});

e2e(
  "what was added stays a draft in another kind of tree and at another person",
  async (app) => {
    const page = await openTreeEdit(app, "fan", SABINE);
    // Both empty places above a person take a parent; either will do.
    await parentPlace(page, PAUL).first().click();
    await createPerson(page, t("families:link.title.parent"), "Erika Wolf");
    await expectChanges(page, 1);

    await byRole(page, "radio", t("shell:tree.modes.pedigree")).click();
    await expectChanges(page, 1);
    await chartPerson(page, "Erika Wolf").click();
    await expect(parentPlace(page, "Erika Wolf")).toHaveCount(2);
    await expectChanges(page, 1);

    await button(page, t("registers:record.done")).click();
    await expect(button(page, t("registers:record.edit"))).toBeVisible();
    await expectPersons(app, DEMO_PERSONS + 1);
  }
);

e2e(
  "Cancel on the tree of somebody who was just added leads back to where editing began",
  async (app) => {
    const page = await openTreeEdit(app, "graph", PAUL);
    await parentPlace(page, PAUL).click();
    await createPerson(page, t("families:link.title.parent"), "Erika Wolf");
    await linkStarting(graph(page, PAUL), "Erika Wolf").click();
    await expect(graph(page, "Erika Wolf")).toBeVisible();

    await button(page, t("registers:record.discard.confirm")).click();
    await discardChanges(page);
    await expect(button(page, t("registers:record.edit"))).toBeVisible();
    await expect(graph(page, PAUL)).toBeVisible();
    await expectPersons(app, DEMO_PERSONS);
  }
);

// Whoever was just added is edited further on their profile: the way there
// stores the tree and asks nothing.
e2e(
  "the profile of somebody added in the tree opens to be edited",
  async (app) => {
    const page = await openTreeEdit(app, "graph", PAUL);
    await parentPlace(page, PAUL).click();
    await createPerson(page, t("families:link.title.parent"), "Erika Wolf");
    // Their own tree names the way to their fields.
    await linkStarting(graph(page, PAUL), "Erika Wolf").click();
    await expect(graph(page, "Erika Wolf")).toBeVisible();
    await button(
      page,
      t("graph:panel.editPerson", { name: "Erika Wolf" })
    ).click();

    await expect(pageTitle(page, "Erika Wolf")).toBeVisible();
    await expect(button(page, t("registers:record.done"))).toBeVisible();
    await expectNoChanges(page);
    await expectPersons(app, DEMO_PERSONS + 1);
  }
);

e2e("a fan shows empty places only while the tree is edited", async (app) => {
  const page = await openRoute(
    app,
    treeRoute(app, "fan", SABINE),
    t("shell:nav.family")
  );
  await expect(chartPerson(page, PAUL)).toBeVisible();
  await expect(parentPlace(page, PAUL)).toHaveCount(0);

  await button(page, t("registers:record.edit")).click();
  await expect(pageTitle(page, t("shell:tree.editTitle"))).toBeVisible();
  await expect(parentPlace(page, PAUL)).toHaveCount(2);
});

e2e(
  "the arrow keys reach an empty place in a fan, and Enter fills it",
  async (app) => {
    const page = await openTreeEdit(app, "fan", SABINE);
    const paul = chartPerson(page, PAUL);
    await expect(paul).toBeVisible();
    await paul.focus();

    await page.keyboard.press("ArrowUp");
    // Up leads to the father's place, the first of the two above him.
    await expect(
      parentPlace(page, PAUL).and(page.locator(":focus"))
    ).toHaveCount(1);
    await page.keyboard.press("Enter");
    await expect(dialog(page, t("families:link.title.parent"))).toBeVisible();
  }
);

e2e("godparents added in the Umfeld are stored with Save", async (app) => {
  const page = await openTreeEdit(app, "circle", SABINE);
  const add = t("graph:circle.slot.godparentOf", { name: SABINE });
  await button(page, add).click();
  await createPerson(page, add, "Erika Wolf");
  const circle = byRole(
    page,
    "group",
    t("graph:circle.label", { name: SABINE })
  );
  await expect(linkStarting(circle, "Erika Wolf")).toBeVisible();
  await expectChanges(page, 1);
  await button(page, t("registers:record.done")).click();

  await expect(button(page, t("registers:record.edit"))).toBeVisible();
  await expect(button(page, add)).toHaveCount(0);
  await app.reopen();
  await expect(linkStarting(circle, "Erika Wolf")).toBeVisible();
  await expectPersons(app, DEMO_PERSONS + 1);
});
