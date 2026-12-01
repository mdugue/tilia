import type { Page } from "@playwright/test";

import type { App } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import {
  button,
  byRole,
  byRoleStarting,
  combobox,
  dialog,
  escapeRegExp,
  pageTitle,
  region,
  textbox,
} from "./harness/query";
import { choose, pickFiles, pickPerson, saveFile } from "./harness/steps";
import { t } from "./harness/text";

const DEMO_NAME = "Familie Lindner (Demo)";
const DEMO_PERSONS = 34;

const openSettings = async (app: App): Promise<Page> => {
  await app.goto("/settings");
  await expect(pageTitle(app.page, t("settings:title"))).toBeVisible();
  return app.page;
};

const openOverview = async (app: App): Promise<Page> => {
  await app.goto("/overview");
  await expect(pageTitle(app.page, t("shell:nav.overview"))).toBeVisible();
  return app.page;
};

const closeProject = async (page: Page): Promise<void> => {
  await button(page, t("shell:project.menu")).click();
  await byRole(page, "menuitem", t("shell:project.close")).click();
  await expect(region(page, t("start:projects.title"))).toBeVisible();
};

const openTransfer = async (page: Page) => {
  await button(page, t("shell:project.menu")).click();
  await byRole(page, "menuitem", t("shell:project.transfer")).click();
  const transfer = dialog(page, t("transfer:title"));
  await expect(transfer).toBeVisible();
  return transfer;
};

/** The number of persons on the overview, e.g. "34 Personen". */
const personCount = (page: Page, count: number) =>
  byRole(page, "link", `${count} ${t("shell:overview.stats.persons")}`);

e2e("the project is renamed", async (app) => {
  const page = await openSettings(app);
  await textbox(page, t("settings:project.name")).fill("Lindner und Brandt");
  await button(page, t("common:actions.save")).click();
  await expect(button(page, t("shell:project.menu"))).toHaveText(
    "Lindner und Brandt"
  );

  await app.reload();
  await expect(button(page, t("shell:project.menu"))).toHaveText(
    "Lindner und Brandt"
  );
});

e2e("the home person is changed in the settings", async (app) => {
  const page = await openSettings(app);
  await button(page, t("settings:project.homePerson")).click();
  await pickPerson(page, t("settings:project.homePerson"), "Klaus Brandt");
  await button(
    byRole(
      page,
      "alertdialog",
      t("persons:detail.home.title", { name: "Klaus Brandt" })
    ),
    t("persons:detail.home.confirm")
  ).click();
  await expect(button(page, t("settings:project.homePerson"))).toContainText(
    "Brandt, Klaus"
  );

  await app.reload();
  await expect(button(page, t("settings:project.homePerson"))).toContainText(
    "Brandt, Klaus"
  );
});

e2e("the language is changed and kept", async (app) => {
  const page = await openSettings(app);
  await choose(combobox(page, t("settings:language.label")), "English");
  await expect(pageTitle(page, "Settings")).toBeVisible();

  await app.reload();
  await expect(pageTitle(page, "Settings")).toBeVisible();
});

e2e("the appearance is changed and kept", async (app) => {
  const page = await openSettings(app);
  await byRole(page, "radio", t("settings:appearance.dark")).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await app.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(
    byRole(page, "radio", t("settings:appearance.dark"))
  ).toBeChecked();
});

e2e("a project is closed and opened again", async (app) => {
  const page = await openOverview(app);
  await closeProject(page);
  await page
    .getByRole("button", {
      name: new RegExp(`^${escapeRegExp(DEMO_NAME)} `, "u"),
    })
    .click();
  await expect(personCount(page, DEMO_PERSONS)).toBeVisible();
});

e2e("a new project starts empty and takes a first person", async (app) => {
  const page = await openOverview(app);
  await closeProject(page);
  await button(page, t("start:create.action")).click();
  const create = dialog(page, t("start:create.title"));
  await textbox(create, t("start:create.nameLabel")).fill("Familie Vogel");
  await button(create, t("common:actions.create")).click();

  await expect(button(page, t("shell:project.menu"))).toHaveText(
    "Familie Vogel"
  );
  await expect(page.getByText(t("shell:overview.noPersons"))).toBeVisible();
  await app.reload();
  await expect(button(page, t("shell:project.menu"))).toHaveText(
    "Familie Vogel"
  );
});

e2e("a project is deleted from the start screen", async (app) => {
  const page = await openOverview(app);
  await closeProject(page);
  await page
    .getByRole("button", { name: `${t("start:delete.confirm")}: ${DEMO_NAME}` })
    .click();
  await button(
    byRole(page, "alertdialog", t("start:delete.title", { name: DEMO_NAME })),
    t("start:delete.confirm")
  ).click();
  await expect(page.getByText(t("start:projects.empty"))).toBeVisible();

  await page.reload();
  await expect(page.getByText(t("start:projects.empty"))).toBeVisible();
});

e2e(
  "the demo project is created in the browser",
  { fixture: "empty" },
  async (app) => {
    const page = await openOverview(app);
    await closeProject(page);
    await button(page, t("start:demo.action")).click();
    await expect(personCount(page, DEMO_PERSONS)).toBeVisible();
  }
);

e2e(
  "a project file is saved and comes back as a second project",
  async (app) => {
    const page = await openOverview(app);
    const transfer = await openTransfer(page);
    const file = await saveFile(
      byRoleStarting(transfer, "button", t("transfer:backup.action"))
    );
    await button(transfer, t("common:actions.close")).click();
    await closeProject(page);

    await pickFiles(button(page, t("start:import.action")), file);
    await expect(personCount(page, DEMO_PERSONS)).toBeVisible();
    await closeProject(page);
    await expect(
      region(page, t("start:projects.title")).getByRole("listitem")
    ).toHaveCount(2);
  }
);

e2e("GEDCOM 7 is exported, with and without the living", async (app) => {
  const page = await openOverview(app);
  const transfer = await openTransfer(page);
  const gedcom7 = byRoleStarting(
    transfer,
    "button",
    t("transfer:export.gedcom7.title")
  );
  const everyone = await Bun.file(await saveFile(gedcom7)).text();
  expect(everyone).toContain("2 VERS 7.0");
  expect(everyone).toContain("/Lindner/");
  expect(everyone).toContain("Sabine /Wolf/");

  // Saving closes the dialog.
  await openTransfer(page);
  await byRole(page, "checkbox", t("transfer:export.excludeLiving")).check();
  const withoutLiving = await Bun.file(await saveFile(gedcom7)).text();
  expect(withoutLiving).toContain("/Lindner/");
  expect(withoutLiving).not.toContain("Sabine /Wolf/");
});

e2e("an exported GEDCOM file is imported as a new project", async (app) => {
  const page = await openOverview(app);
  const transfer = await openTransfer(page);
  const file = await saveFile(
    byRoleStarting(transfer, "button", t("transfer:export.gedcom551.title"))
  );

  await openTransfer(page);
  await pickFiles(button(transfer, t("transfer:import.action")), file);
  await expect(page.getByText(t("transfer:report.title"))).toBeVisible();
});
