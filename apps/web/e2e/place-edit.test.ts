import type { Page } from "@playwright/test";

import type { App } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import {
  byRole,
  button,
  combobox,
  dialog,
  pageTitle,
  region,
  textbox,
} from "./harness/query";
import { choose, clearPicker } from "./harness/steps";
import { t } from "./harness/text";

const LINDENTHAL = "Lindenthal";

const placeRoute = (app: App, name = LINDENTHAL): string =>
  `/places/${app.demo.placeId(name)}`;

const openEdit = async (app: App, name = LINDENTHAL): Promise<Page> => {
  await app.goto(`${placeRoute(app, name)}/edit`);
  await expect(
    pageTitle(app.page, t("registers:record.editTitle", { name }))
  ).toBeVisible();
  return app.page;
};

const save = async (page: Page): Promise<void> => {
  await button(page, t("common:actions.save")).click();
};

e2e("name, kind and parent of a place are saved", async (app) => {
  const page = await openEdit(app);
  await textbox(page, t("places:fields.name")).fill("Lindenthal an der Elbe");
  await choose(
    combobox(page, t("places:fields.type")),
    t("domain:placeType.city")
  );
  await choose(combobox(page, t("places:fields.parent")), "Sachsen", "Sachsen");
  await save(page);

  await expect(pageTitle(page, "Lindenthal an der Elbe")).toBeVisible();
  await app.reload();
  await expect(pageTitle(page, "Lindenthal an der Elbe")).toBeVisible();
  const path = page.getByRole("paragraph").filter({ hasText: "›" });
  await expect(path).toContainText(t("domain:placeType.city"));
  await expect(path.getByRole("link")).toHaveText(["Sachsen", "Deutschland"]);
});

e2e("coordinates and the GOV id are saved", async (app) => {
  const page = await openEdit(app, "Leipzig");
  await textbox(page, t("places:fields.lat")).fill("51.34");
  await textbox(page, t("places:fields.lng")).fill("12.37");
  await textbox(page, t("places:fields.govId")).fill("LEIZIGJO61BI");
  await save(page);
  await expect(pageTitle(page, "Leipzig")).toBeVisible();

  await openEdit(app, "Leipzig");
  await expect(textbox(page, t("places:fields.lat"))).toHaveValue("51.34");
  await expect(textbox(page, t("places:fields.lng"))).toHaveValue("12.37");
  await expect(textbox(page, t("places:fields.govId"))).toHaveValue(
    "LEIZIGJO61BI"
  );
});

e2e("a latitude out of range cannot be saved", async (app) => {
  const page = await openEdit(app);
  await textbox(page, t("places:fields.lat")).fill("123");
  await expect(page.getByText(t("places:fields.latInvalid"))).toBeVisible();
  await expect(button(page, t("common:actions.save"))).toBeDisabled();
});

e2e("a place without a name cannot be saved", async (app) => {
  const page = await openEdit(app);
  await textbox(page, t("places:fields.name")).fill("  ");
  await expect(button(page, t("common:actions.save"))).toBeDisabled();
});

e2e("a place can be moved to the top level", async (app) => {
  const page = await openEdit(app);
  await clearPicker(
    combobox(page, t("places:fields.parent")),
    t("common:actions.remove")
  );
  await save(page);
  await expect(pageTitle(page, LINDENTHAL)).toBeVisible();

  await app.reopen();
  await expect(pageTitle(page, LINDENTHAL)).toBeVisible();
  await expect(
    page.getByRole("main").getByRole("link", { exact: true, name: "Sachsen" })
  ).toHaveCount(0);
});

e2e("a historical name is added, changed and removed", async (app) => {
  const page = await openEdit(app);
  await button(page, t("places:names.add")).click();
  const adding = dialog(page, t("places:names.add"));
  await textbox(adding, t("places:names.name")).fill("Lipová");
  await textbox(adding, t("places:names.language")).fill("cs");
  await textbox(adding, t("places:names.period")).fill("von 1650 bis 1700");
  await button(adding, t("common:actions.save")).click();
  await expect(adding).toBeHidden();

  await button(
    page,
    t("places:names.editNamed", { name: "Lyndental" })
  ).click();
  const editing = dialog(page, t("places:names.edit"));
  await textbox(editing, t("places:names.name")).fill("Lyndenthal");
  await button(editing, t("common:actions.save")).click();
  await expect(editing).toBeHidden();

  await openEdit(app);
  const names = page.getByRole("listitem");
  await expect(names.filter({ hasText: "Lipová" })).toContainText("1650");
  await expect(names.filter({ hasText: "Lyndenthal" })).toBeVisible();

  await button(page, t("places:names.removeNamed", { name: "Lipová" })).click();
  await expect(names.filter({ hasText: "Lipová" })).toHaveCount(0);
  await openEdit(app);
  await expect(names.filter({ hasText: "Lyndenthal" })).toBeVisible();
  await expect(names.filter({ hasText: "Lipová" })).toHaveCount(0);
});

e2e("a note on a place is added and deleted", async (app) => {
  const page = await openEdit(app);
  const notes = region(page, t("registers:panels.notes"));
  await textbox(notes, t("persons:panels.notes.new")).fill(
    "Kirchenbücher ab 1650 erhalten."
  );
  await button(notes, t("persons:panels.notes.add")).click();
  await expect(textbox(notes, t("persons:panels.notes.body"))).toHaveValue(
    "Kirchenbücher ab 1650 erhalten."
  );

  await openEdit(app);
  await expect(textbox(notes, t("persons:panels.notes.body"))).toHaveValue(
    "Kirchenbücher ab 1650 erhalten."
  );
  await button(notes, t("persons:panels.notes.delete")).click();
  await button(
    byRole(page, "alertdialog", t("persons:panels.notes.deleteTitle")),
    t("common:actions.delete")
  ).click();
  await expect(textbox(notes, t("persons:panels.notes.body"))).toHaveCount(0);
  await openEdit(app);
  await expect(textbox(notes, t("persons:panels.notes.body"))).toHaveCount(0);
});

e2e("changes to a place are dropped on cancel", async (app) => {
  const page = await openEdit(app);
  await textbox(page, t("places:fields.name")).fill("Verworfen");
  await button(page, t("common:actions.cancel")).click();
  await button(
    byRole(page, "alertdialog", t("registers:record.discard.title")),
    t("registers:record.discard.confirm")
  ).click();
  await expect(pageTitle(page, LINDENTHAL)).toBeVisible();
  await app.reopen();
  await expect(pageTitle(page, LINDENTHAL)).toBeVisible();
});

e2e(
  "a new place is created inside another",
  { route: "/places" },
  async (app) => {
    const { page } = app;
    await button(page, t("places:new.action")).click();
    const creator = dialog(page, t("places:new.title"));
    await textbox(creator, t("places:fields.name")).fill("Meißen");
    await choose(
      combobox(creator, t("places:fields.type")),
      t("domain:placeType.city")
    );
    await choose(
      combobox(creator, t("places:fields.parent")),
      "Sachsen",
      "Sachsen"
    );
    await button(creator, t("common:actions.create")).click();

    await expect(pageTitle(page, "Meißen")).toBeVisible();
    await app.reopen();
    await expect(pageTitle(page, "Meißen")).toBeVisible();
    await expect(
      page.getByRole("main").getByRole("link", { exact: true, name: "Sachsen" })
    ).toBeVisible();
  }
);

e2e(
  "a place is deleted; its events lose the place, places below move up",
  async (app) => {
    const { page } = app;
    await app.goto(placeRoute(app));
    await button(page, t("common:actions.more")).click();
    await byRole(page, "menuitem", t("registers:record.delete")).click();
    const question = byRole(
      page,
      "alertdialog",
      t("places:delete.title", { name: LINDENTHAL })
    );
    await expect(question).toContainText(
      t("places:delete.children", { count: 1 })
    );
    await button(question, t("common:actions.delete")).click();
    await expect(pageTitle(page, LINDENTHAL)).toBeHidden();

    await app.goto(placeRoute(app));
    await expect(pageTitle(page, t("registers:record.missing"))).toBeVisible();
    await app.goto(placeRoute(app, "Kirche St. Nikolai"));
    await expect(
      page
        .getByRole("main")
        .getByRole("link", { exact: true, name: "Amt Lindenthal" })
    ).toBeVisible();
  }
);
