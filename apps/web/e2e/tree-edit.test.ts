import type { Locator, Page } from "@playwright/test";

import type { App } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import {
  button,
  byRole,
  escapeRegExp,
  linkStarting,
  pageTitle,
  status,
} from "./harness/query";
import { createPerson, discardChanges, openRoute } from "./harness/steps";
import { t } from "./harness/text";

const SABINE = "Sabine Wolf";
const DIETER = "Dieter Wolf";
const DEMO_PERSONS = 34;

type Kind = "graph" | "fan" | "pedigree";

const treeRoute = (app: App, kind: Kind, name: string): string =>
  `/tree/${kind}/${app.demo.personId(name)}`;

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
  await expect(button(page, t("common:actions.save"))).toBeVisible();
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

const changes = (page: Page, count: number): Locator =>
  page.getByText(t("registers:record.changes", { count }), { exact: true });

const expectPersons = async (app: App, count: number): Promise<void> => {
  await openRoute(app, "/persons", t("registers:persons.title"));
  await expect(
    status(
      app.page,
      t("registers:persons.count", { shown: count, total: count })
    )
  ).toBeVisible();
};

e2e("a parent added in the tree is stored with Save", async (app) => {
  const page = await openTreeEdit(app, "graph", DIETER);
  await parentPlace(page, DIETER).click();
  await createPerson(page, t("families:link.title.parent"), "Erika Wolf");
  await expect(linkStarting(graph(page, DIETER), "Erika Wolf")).toBeVisible();
  await expect(changes(page, 1)).toBeVisible();
  await button(page, t("common:actions.save")).click();

  await expect(pageTitle(page, t("shell:nav.tree"))).toBeVisible();
  await expect(button(page, t("registers:record.edit"))).toBeVisible();
  await expect(linkStarting(graph(page, DIETER), "Erika Wolf")).toBeVisible();
  await expectPersons(app, DEMO_PERSONS + 1);
});

e2e("a parent added in the tree is gone with Cancel", async (app) => {
  const page = await openTreeEdit(app, "graph", DIETER);
  await parentPlace(page, DIETER).click();
  await createPerson(page, t("families:link.title.parent"), "Erika Wolf");
  await expect(linkStarting(graph(page, DIETER), "Erika Wolf")).toBeVisible();
  await button(page, t("common:actions.cancel")).click();
  await discardChanges(page);

  await expect(pageTitle(page, t("shell:nav.tree"))).toBeVisible();
  await expect(button(page, t("registers:record.edit"))).toBeVisible();
  await expect(linkStarting(page, "Erika Wolf")).toHaveCount(0);
  await expectPersons(app, DEMO_PERSONS);
});

e2e(
  "what was added stays a draft in another kind of tree and at another person",
  async (app) => {
    const page = await openTreeEdit(app, "fan", SABINE);
    // Both empty places above a person take a parent; either will do.
    await parentPlace(page, DIETER).first().click();
    await createPerson(page, t("families:link.title.parent"), "Erika Wolf");
    await expect(changes(page, 1)).toBeVisible();

    await byRole(page, "radio", t("shell:tree.modes.pedigree")).click();
    await expect(changes(page, 1)).toBeVisible();
    await chartPerson(page, "Erika Wolf").click();
    await expect(parentPlace(page, "Erika Wolf")).toHaveCount(2);
    await expect(changes(page, 1)).toBeVisible();

    await button(page, t("common:actions.save")).click();
    await expect(button(page, t("registers:record.edit"))).toBeVisible();
    await expectPersons(app, DEMO_PERSONS + 1);
  }
);

e2e("a fan shows empty places only while the tree is edited", async (app) => {
  const page = await openRoute(
    app,
    treeRoute(app, "fan", SABINE),
    t("shell:nav.tree")
  );
  await expect(chartPerson(page, DIETER)).toBeVisible();
  await expect(parentPlace(page, DIETER)).toHaveCount(0);

  await button(page, t("registers:record.edit")).click();
  await expect(pageTitle(page, t("shell:tree.editTitle"))).toBeVisible();
  await expect(parentPlace(page, DIETER)).toHaveCount(2);
});
