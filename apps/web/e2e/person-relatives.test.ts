import type { Page } from "@playwright/test";

import type { App } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import {
  byRoleStarting,
  button,
  dialog,
  linkStarting,
  menuItem,
  pageTitle,
  question,
  region,
  status,
  textbox,
} from "./harness/query";
import {
  askToDelete,
  openEditPage,
  openRoute,
  pickPerson,
} from "./harness/steps";
import { t } from "./harness/text";

const WALTER = "Walter Hermann Lindner";
const SABINE = "Sabine Wolf";

const openEdit = async (app: App, fullName: string): Promise<Page> =>
  await openEditPage(app, `/person/${app.demo.personId(fullName)}`, fullName);

const newPersonForm = (page: Page) =>
  page.getByRole("form", { exact: true, name: t("persons:edit.newTitle") });

/** The register's count of shown and existing rows, below the table. */
const registerCount = (page: Page, count: number) =>
  status(page, t("registers:persons.count", { shown: count, total: count }));

const fillNewPerson = async (page: Page, given: string, surname: string) => {
  await expect(pageTitle(page, t("persons:edit.newTitle"))).toBeVisible();
  await textbox(page, t("persons:name.given")).fill(given);
  await textbox(page, t("persons:name.surname")).fill(surname);
  await button(page, t("persons:edit.save")).click();
};

e2e(
  "a new person is created from the register",
  { route: "/persons" },
  async (app) => {
    const { page } = app;
    await button(page, t("registers:persons.new")).click();
    await fillNewPerson(page, "Greta", "Neuling");

    await expect(pageTitle(page, "Greta Neuling")).toBeVisible();
    await app.reload();
    await expect(pageTitle(page, "Greta Neuling")).toBeVisible();
    await app.goto("/persons");
    await expect(registerCount(page, 35)).toBeVisible();
  }
);

e2e("a new child is added to a person", async (app) => {
  const page = await openEdit(app, SABINE);
  const relatives = region(page, t("persons:edit.links.title"));
  await button(relatives, t("persons:family.addChild")).click();
  await menuItem(page, t("families:link.newPerson")).click();
  await expect(
    newPersonForm(page).getByText(t("persons:new.asChildOf", { name: SABINE }))
  ).toBeVisible();
  await fillNewPerson(page, "Jonas", "Wolf");
  await expect(
    pageTitle(page, t("registers:record.editTitle", { name: SABINE }))
  ).toBeVisible();

  await app.goto(`/person/${app.demo.personId(SABINE)}`);
  await expect(linkStarting(page, "Jonas Wolf")).toBeVisible();
  await app.reopen();
  await expect(linkStarting(page, "Jonas Wolf")).toBeVisible();
});

e2e("a new partner is added to a person", async (app) => {
  const page = await openEdit(app, SABINE);
  await button(
    region(page, t("persons:edit.links.title")),
    t("persons:family.addPartner")
  ).click();
  await menuItem(page, t("families:link.newPerson")).click();
  await expect(
    newPersonForm(page).getByText(
      t("persons:new.asPartnerOf", { name: SABINE })
    )
  ).toBeVisible();
  await fillNewPerson(page, "Tom", "Hartwig");
  await expect(
    pageTitle(page, t("registers:record.editTitle", { name: SABINE }))
  ).toBeVisible();

  await app.goto(`/person/${app.demo.personId(SABINE)}`);
  await expect(linkStarting(page, "Tom Hartwig")).toBeVisible();
  await app.reopen();
  await expect(linkStarting(page, "Tom Hartwig")).toBeVisible();
});

e2e("an existing person is linked as a parent", async (app) => {
  const page = await openEdit(app, "Johann Christoph Lindner");
  await button(
    region(page, t("persons:edit.links.title")),
    t("persons:family.addParent")
  ).click();
  await menuItem(page, t("families:link.existingPerson")).click();
  await pickPerson(page, t("families:link.title.parent"), "Sommer, Michael");
  await expect(dialog(page, t("families:link.title.parent"))).toBeHidden();

  await app.goto(`/person/${app.demo.personId("Johann Christoph Lindner")}`);
  await expect(linkStarting(page, "Michael Sommer")).toBeVisible();
  await app.reopen();
  await expect(linkStarting(page, "Michael Sommer")).toBeVisible();
});

e2e("unsaved changes are saved before a relative is added", async (app) => {
  const page = await openEdit(app, SABINE);
  await textbox(page, t("persons:name.surname")).fill("Wolff");
  await button(
    region(page, t("persons:edit.links.title")),
    t("persons:family.addChild")
  ).click();
  await menuItem(page, t("families:link.newPerson")).click();
  const asked = question(page, t("persons:edit.saveFirst.title"));
  await button(asked, t("persons:edit.saveFirst.confirm")).click();
  await expect(pageTitle(page, t("persons:edit.newTitle"))).toBeVisible();

  await app.goto(`/person/${app.demo.personId(SABINE)}`);
  await expect(pageTitle(page, "Sabine Wolff")).toBeVisible();
});

e2e("a person is deleted from the profile", async (app) => {
  const page = await openRoute(
    app,
    `/person/${app.demo.personId(WALTER)}`,
    WALTER
  );
  await askToDelete(page);
  const asked = question(
    page,
    t("persons:header.deleteTitle", { name: WALTER })
  );
  await button(asked, t("common:actions.delete")).click();

  await expect(pageTitle(page, t("registers:persons.title"))).toBeVisible();
  await expect(registerCount(page, 33)).toBeVisible();
  await app.goto(`/person/${app.demo.personId(WALTER)}`);
  await expect(pageTitle(page, t("persons:detail.notFound"))).toBeVisible();
});

e2e("another person becomes the home person", async (app) => {
  const page = await openRoute(
    app,
    `/person/${app.demo.personId(WALTER)}`,
    WALTER
  );
  await button(page, t("persons:header.more")).click();
  await menuItem(page, t("persons:header.setHome")).click();
  const asked = question(
    page,
    t("persons:detail.home.title", { name: WALTER })
  );
  await button(asked, t("persons:detail.home.confirm")).click();
  await expect(page.getByText(t("persons:header.homeSet"))).toBeVisible();

  await app.goto("/overview");
  await expect(pageTitle(page, t("shell:nav.overview"))).toBeVisible();
  await expect(
    byRoleStarting(page.getByRole("main"), "button", WALTER)
  ).toBeVisible();
});
