import path from "node:path";

import type { Locator, Page } from "@playwright/test";
import { DEMO_PROJECT_NAME } from "@urahn/core";

import { version } from "../../../package.json" with { type: "json" };
import type { App } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import { DEMO_PERSONS } from "./harness/fixtures";
import {
  button,
  byRole,
  byRoleStarting,
  combobox,
  dialog,
  escapeRegExp,
  linkStarting,
  menuItem,
  pageTitle,
  question,
  region,
  textbox,
  titleField,
  toast,
} from "./harness/query";
import {
  askToDelete,
  changeOnComputer,
  copyOnComputer,
  choose,
  fileOnComputer,
  openEditPage,
  openOnComputer,
  openRoute,
  pickFiles,
  pickPerson,
  pictureFile,
  placeNamesInFile,
  saveFile,
  saveOnComputerAs,
  saveRecord,
} from "./harness/steps";
import { t } from "./harness/text";

const DEMO_NAME = DEMO_PROJECT_NAME;
/**
 * Building the demo family in the browser (persons, portraits and their
 * small copies) takes about 3 s here and, beside the other tests on a CI
 * runner, more than the 7 s an action may take. The budget is several times
 * that, so only a change of magnitude trips it.
 */
const DEMO_BUILD_MS = 15_000;

const openSettings = async (app: App): Promise<Page> =>
  await openRoute(app, "/settings", t("settings:title"));

const openOverview = async (app: App): Promise<Page> =>
  await openRoute(app, "/overview", t("shell:nav.overview"));

/** The list of every project, from the project menu. */
const openProjects = async (page: Page) => {
  await button(page, t("shell:project.menu")).click();
  await menuItem(page, t("shell:project.all")).click();
  const projects = dialog(page, t("start:projects.title"));
  await expect(projects).toBeVisible();
  return projects;
};

/** The welcome, found again in the command palette by what was typed. */
const openWelcome = async (page: Page, typed: string) => {
  await page.keyboard.press("ControlOrMeta+k");
  const palette = dialog(page, t("shell:palette.title"));
  await palette.getByRole("combobox").fill(typed);
  await byRole(palette, "option", t("shell:palette.welcome")).click();
  const welcome = dialog(page, t("welcome:title"));
  await expect(welcome).toBeVisible();
  return welcome;
};

/**
 * Starts another project from the list, as the create dialog asks. Where it
 * offers a file on the computer, `inFile` says whether that is taken; the
 * box is ticked already while the open project is kept in one.
 */
const createProject = async (
  page: Page,
  name: string,
  { inFile }: { inFile?: boolean } = {}
) => {
  const projects = await openProjects(page);
  await button(projects, t("start:create.action")).click();
  const create = dialog(page, t("start:create.title"));
  await textbox(create, t("start:create.nameLabel")).fill(name);
  const box = byRoleStarting(create, "checkbox", t("start:create.inFile"));
  if (inFile === false) {
    await box.uncheck();
  } else if (inFile) {
    await expect(box).toBeChecked();
  }
  await button(
    create,
    t(inFile ? "start:create.choosePlace" : "common:actions.create")
  ).click();
  await expect(button(page, t("shell:project.menu"))).toHaveText(name);
};

const openExport = async (page: Page) => {
  await button(page, t("shell:project.menu")).click();
  await menuItem(page, t("shell:project.export")).click();
  const exporting = dialog(page, t("transfer:export.title"));
  await expect(exporting).toBeVisible();
  return exporting;
};

/** The backup status in the sidebar, by the text it begins with. */
const backupStatus = (page: Page, text: string) =>
  byRoleStarting(page, "button", text.trim());

/** Saves a backup from the card behind the status and returns the file. */
const saveBackup = async (page: Page, status: string): Promise<string> => {
  await backupStatus(page, status).click();
  return await saveFile(
    button(dialog(page, DEMO_NAME), t("transfer:backup.action"))
  );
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

e2e("the settings name the version and copy it", async (app) => {
  const page = await openSettings(app);
  await expect(page.getByText(version, { exact: true })).toBeVisible();
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await button(page, t("settings:about.copyVersion")).click();
  await expect(button(page, t("settings:about.versionCopied"))).toBeVisible();
  const copied = await page.evaluate(
    async () => await navigator.clipboard.readText()
  );
  expect(copied).toMatch(
    new RegExp(`^Urahn ${escapeRegExp(version)} · .+ · web$`, "u")
  );
});

e2e("the overview offers only the profiles that were opened", async (app) => {
  const before = region(await openOverview(app), t("shell:overview.continue"));
  await expect(
    before.getByText(t("shell:overview.continueEmpty.title"))
  ).toBeVisible();
  await expect(before.getByRole("link")).toHaveCount(0);

  const sabine = "Sabine Wolf";
  await openRoute(app, `/person/${app.demo.personId(sabine)}`, sabine);
  const after = region(await openOverview(app), t("shell:overview.continue"));
  await expect(linkStarting(after, sabine)).toBeVisible();
  await expect(after.getByRole("link")).toHaveCount(1);
});

e2e("the home person is changed in the settings", async (app) => {
  const page = await openSettings(app);
  await button(page, t("settings:project.homePerson")).click();
  await pickPerson(page, t("settings:project.homePerson"), "Brandt, Klaus");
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

e2e("the project menu switches back to the last project", async (app) => {
  const page = await openOverview(app);
  await createProject(page, "Familie Vogel");
  await button(page, t("shell:project.menu")).click();
  await menuItem(page, DEMO_NAME).click();
  await expect(button(page, t("shell:project.menu"))).toHaveText(DEMO_NAME);
  await expect(personCount(page, DEMO_PERSONS)).toBeVisible();
});

e2e("the welcome is found again by another word for it", async (app) => {
  const page = await openOverview(app);
  // "Einführung", "Videos", "Hilfe" … find it as well as its own name.
  const [word = ""] = t("shell:palette.welcomeKeywords").split(",");
  await openWelcome(page, word);
});

// Only "Verwerfen" drops what a page holds: another project is a way out
// like any other and stores it first.
e2e(
  "another project is opened once the changes on a page are saved",
  async (app) => {
    const page = await openOverview(app);
    await createProject(page, "Familie Vogel");
    await button(page, t("shell:project.menu")).click();
    await menuItem(page, DEMO_NAME).click();
    await expect(button(page, t("shell:project.menu"))).toHaveText(DEMO_NAME);

    await openEditPage(
      app,
      `/places/${app.demo.placeId("Leipzig")}`,
      "Leipzig"
    );
    await textbox(page, t("places:fields.name")).fill("Leipzig an der Pleiße");
    await button(page, t("shell:project.menu")).click();
    await menuItem(page, "Familie Vogel").click();
    await expect(button(page, t("shell:project.menu"))).toHaveText(
      "Familie Vogel"
    );
    await expect(pageTitle(page, t("shell:nav.overview"))).toBeVisible();

    await button(page, t("shell:project.menu")).click();
    await menuItem(page, DEMO_NAME).click();
    await expect(button(page, t("shell:project.menu"))).toHaveText(DEMO_NAME);
    await app.goto(`/places/${app.demo.placeId("Leipzig")}`);
    await expect(pageTitle(page, "Leipzig an der Pleiße")).toBeVisible();
  }
);

e2e("a renamed empty project is kept when another opens", async (app) => {
  const page = await openOverview(app);
  const projects = await openProjects(page);
  await button(projects, `${t("start:delete.confirm")}: ${DEMO_NAME}`).click();
  await button(
    question(page, t("start:delete.title", { name: DEMO_NAME })),
    t("start:delete.confirm")
  ).click();
  await expect(button(page, t("shell:project.menu"))).toHaveText(BLANK_NAME);
  await button(projects, t("common:actions.close")).click();

  const settings = await openSettings(app);
  await textbox(settings, t("settings:project.name")).fill("Familie Dugué");
  await button(settings, t("common:actions.save")).click();
  await expect(button(page, t("shell:project.menu"))).toHaveText(
    "Familie Dugué"
  );
  await createProject(page, "Familie Vogel");
  await openProjects(page);
  await expect(projectsListed(page)).toHaveCount(2);
});

e2e("a new project starts empty", async (app) => {
  const page = await openOverview(app);
  await createProject(page, "Familie Vogel");
  await expect(
    region(page, t("shell:overview.firstSteps.title"))
  ).toBeVisible();
  await app.reload();
  await expect(button(page, t("shell:project.menu"))).toHaveText(
    "Familie Vogel"
  );
});

/** The line of the first steps that says how many are done. */
const stepsDone = (page: Page, done: number) =>
  region(page, t("shell:overview.firstSteps.title")).getByText(
    t("shell:overview.firstSteps.progress", { done, total: 4 }),
    { exact: true }
  );

e2e(
  "a new project ticks off its first steps",
  { fixture: "empty" },
  async (app) => {
    const page = await openOverview(app);
    await expect(stepsDone(page, 0)).toBeVisible();
    await button(
      region(page, t("shell:overview.firstSteps.title")),
      t("shell:overview.firstSteps.person.action")
    ).click();
    await expect(pageTitle(page, t("persons:edit.newTitle"))).toBeVisible();
    await textbox(page, t("persons:name.given")).fill("Lena");
    await textbox(page, t("persons:name.surname")).fill("Berger");
    await button(page, t("persons:edit.save")).click();
    await expect(pageTitle(page, "Lena Berger")).toBeVisible();
    await expect(button(page, t("registers:record.edit"))).toBeVisible();

    await openOverview(app);
    await expect(stepsDone(page, 1)).toBeVisible();
    // Lena is not the home person; the next steps work from her all the same.
    await button(
      region(page, t("shell:overview.firstSteps.title")),
      t("shell:overview.firstSteps.ancestors.action")
    ).click();
    await expect(pageTitle(page, t("shell:tree.editTitle"))).toBeVisible();

    await openOverview(app);
    await button(page, t("shell:overview.firstSteps.hide")).click();
    await expect(personCount(page, 1)).toBeVisible();
    await expect(
      region(page, t("shell:overview.firstSteps.title"))
    ).toHaveCount(0);
  }
);

e2e(
  "a family tree file dropped on a new project is imported",
  { fixture: "empty" },
  async (app) => {
    const page = await openOverview(app);
    const offer = region(page, t("shell:overview.firstSteps.import.title"));
    const transfer = await page.evaluateHandle(
      ({ lines, name }) => {
        const files = new DataTransfer();
        files.items.add(new File([lines], name, { type: "text/plain" }));
        return files;
      },
      { lines: FOREIGN_FILE.buffer.toString("utf-8"), name: FOREIGN_FILE.name }
    );
    await offer.dispatchEvent("dragover", { dataTransfer: transfer });
    await offer.dispatchEvent("drop", { dataTransfer: transfer });

    const report = dialog(page, t("transfer:report.title"));
    await expect(report).toBeVisible();
    await button(report, t("common:actions.close")).click();
    await expect(personCount(page, 1)).toBeVisible();
  }
);

e2e(
  "a family tree file dropped on the welcome is opened",
  { fixture: "empty" },
  async (app) => {
    const page = await openOverview(app);
    const welcome = await openWelcome(page, t("shell:palette.welcome"));
    const transfer = await page.evaluateHandle(
      ({ lines, name }) => {
        const files = new DataTransfer();
        files.items.add(new File([lines], name, { type: "text/plain" }));
        return files;
      },
      { lines: FOREIGN_FILE.buffer.toString("utf-8"), name: FOREIGN_FILE.name }
    );
    const zone = welcome.getByRole("heading", {
      exact: true,
      name: t("welcome:title"),
    });
    await zone.dispatchEvent("dragover", { dataTransfer: transfer });
    await zone.dispatchEvent("drop", { dataTransfer: transfer });

    const report = dialog(page, t("transfer:report.title"));
    await expect(report).toBeVisible();
    await button(report, t("common:actions.close")).click();
    await expect(welcome).toHaveCount(0);
    await expect(personCount(page, 1)).toBeVisible();
  }
);

e2e(
  "the welcome opens the example family",
  { fixture: "empty" },
  async (app) => {
    const page = await openOverview(app);
    const welcome = await openWelcome(page, t("shell:palette.welcome"));
    // A poster is named by its video and how long it runs.
    await expect(
      byRoleStarting(
        welcome,
        "button",
        `${t("welcome:videos.play")} ${t("welcome:videos.items.addRelatives")}, `
      )
    ).toBeVisible();
    await expect(button(welcome, t("start:demo.actionLarge"))).toBeVisible();
    await welcome
      .getByRole("button", {
        name: new RegExp(`^${escapeRegExp(t("start:demo.title"))}`, "u"),
      })
      .click();
    await expect(personCount(page, DEMO_PERSONS)).toBeVisible({
      timeout: DEMO_BUILD_MS,
    });
    await expect(welcome).toHaveCount(0);
  }
);

const projectsListed = (page: Page) =>
  dialog(page, t("start:projects.title")).getByRole("listitem");

const BLANK_NAME = t("start:create.defaultName");

e2e(
  "deleting the only project leaves an empty one in its place",
  async (app) => {
    const page = await openOverview(app);
    const projects = await openProjects(page);
    await button(
      projects,
      `${t("start:delete.confirm")}: ${DEMO_NAME}`
    ).click();
    await button(
      question(page, t("start:delete.title", { name: DEMO_NAME })),
      t("start:delete.confirm")
    ).click();
    await expect(button(page, t("shell:project.menu"))).toHaveText(BLANK_NAME);
    await expect(projectsListed(page)).toHaveCount(1);

    await app.reload();
    await expect(button(page, t("shell:project.menu"))).toHaveText(BLANK_NAME);
  }
);

e2e("the example family takes the place of the empty project", async (app) => {
  const page = await openOverview(app);
  const projects = await openProjects(page);
  await button(projects, `${t("start:delete.confirm")}: ${DEMO_NAME}`).click();
  await button(
    question(page, t("start:delete.title", { name: DEMO_NAME })),
    t("start:delete.confirm")
  ).click();
  await expect(button(page, t("shell:project.menu"))).toHaveText(BLANK_NAME);
  await button(projects, t("common:actions.close")).click();

  const welcome = await openWelcome(page, t("shell:palette.welcome"));
  await welcome
    .getByRole("button", {
      name: new RegExp(`^${escapeRegExp(t("start:demo.title"))}`, "u"),
    })
    .click();
  await expect(personCount(page, DEMO_PERSONS)).toBeVisible({
    timeout: DEMO_BUILD_MS,
  });
  await openProjects(page);
  await expect(projectsListed(page)).toHaveCount(1);
  await expect(projectsListed(page)).toContainText(DEMO_NAME);
});

e2e("a backup is saved and opens its own project again", async (app) => {
  const page = await openOverview(app);
  const file = await saveBackup(page, t("transfer:status.local"));
  await expect(
    backupStatus(page, t("transfer:status.safe", { when: "" }))
  ).toBeVisible();
  const projects = await openProjects(page);

  // Of this tree and in its state: no second project is made.
  await pickFiles(button(projects, t("start:import.action")), file);
  await expect(projects).toBeHidden();
  await expect(personCount(page, DEMO_PERSONS)).toBeVisible();
  await openProjects(page);
  await expect(projectsListed(page)).toHaveCount(1);
});

e2e("a project file read in says that it is not written", async (app) => {
  const page = await openOverview(app);
  const file = await saveBackup(page, t("transfer:status.local"));
  const projects = await openProjects(page);
  await button(projects, `${t("start:delete.confirm")}: ${DEMO_NAME}`).click();
  await button(
    question(page, t("start:delete.title", { name: DEMO_NAME })),
    t("start:delete.confirm")
  ).click();
  await expect(button(page, t("shell:project.menu"))).toHaveText(BLANK_NAME);

  await pickFiles(button(projects, t("start:import.action")), file);
  await expect(personCount(page, DEMO_PERSONS)).toBeVisible();
  await expect(toast(page, t("transfer:file.readInHint"))).toBeVisible();
});

e2e("changes are counted until a backup holds them", async (app) => {
  const page = await openEditPage(
    app,
    `/places/${app.demo.placeId("Leipzig")}`,
    "Leipzig"
  );
  await expect(backupStatus(page, t("transfer:status.local"))).toBeVisible();
  await textbox(page, t("places:fields.name")).fill("Leipzig an der Pleiße");
  await saveRecord(page, "Leipzig an der Pleiße");
  const unsaved = t("transfer:status.unsaved", { count: 1 });
  await expect(backupStatus(page, unsaved)).toBeVisible();

  await saveBackup(page, unsaved);
  await expect(
    backupStatus(page, t("transfer:status.safe", { when: "" }))
  ).toBeVisible();
});

const DEMO_FILE = `${DEMO_NAME}.urahn`;
const fileStatus = (page: Page, name: string) =>
  backupStatus(page, t("transfer:status.file", { name }));

/** Opens Leipzig for editing and gives the project a file on the computer. */
const editLeipzigInFile = async (app: App): Promise<Page> => {
  const page = await openEditPage(
    app,
    `/places/${app.demo.placeId("Leipzig")}`,
    "Leipzig"
  );
  await backupStatus(page, t("transfer:status.local")).click();
  await button(dialog(page, DEMO_NAME), t("transfer:backup.action")).click();
  await expect(fileStatus(page, DEMO_FILE)).toBeVisible();
  return page;
};

e2e(
  "a new project asks for its name only and is saved as a file later",
  { saveDialog: true },
  async (app) => {
    const page = await openOverview(app);
    await createProject(page, "Familie Vogel");
    const local = backupStatus(page, t("transfer:status.local"));
    await expect(local).toBeVisible();

    await local.click();
    await button(
      dialog(page, "Familie Vogel"),
      t("transfer:backup.action")
    ).click();
    await expect(fileStatus(page, "Familie Vogel.urahn")).toBeVisible();
    const file = await fileOnComputer(page, "Familie Vogel.urahn");
    expect(Bun.file(file).size).toBeGreaterThan(0);
  }
);

e2e(
  "a saved change reaches the file on the computer",
  { saveDialog: true },
  async (app) => {
    const page = await editLeipzigInFile(app);
    await textbox(page, t("places:fields.name")).fill("Leipzig an der Pleiße");
    await saveRecord(page, "Leipzig an der Pleiße");
    await expect(fileStatus(page, DEMO_FILE)).toBeVisible();

    expect(await placeNamesInFile(page, DEMO_FILE)).toContain(
      "Leipzig an der Pleiße"
    );
  }
);

e2e(
  "a change saved just before another project opens is in the file",
  { saveDialog: true },
  async (app) => {
    const page = await editLeipzigInFile(app);
    await textbox(page, t("places:fields.name")).fill("Leipzig an der Pleiße");
    await saveRecord(page, "Leipzig an der Pleiße");
    // Left at once, before the file would have been renewed by itself.
    await createProject(page, "Familie Vogel", { inFile: false });
    await expect(backupStatus(page, t("transfer:status.local"))).toBeVisible();

    expect(await placeNamesInFile(page, DEMO_FILE)).toContain(
      "Leipzig an der Pleiße"
    );
  }
);

e2e(
  "a project file opened again opens its project, not a second one",
  { saveDialog: true },
  async (app) => {
    const page = await editLeipzigInFile(app);
    await createProject(page, "Familie Vogel", { inFile: false });
    await expect(backupStatus(page, t("transfer:status.local"))).toBeVisible();

    const projects = await openProjects(page);
    await expect(projects).toContainText(DEMO_FILE);
    await openOnComputer(button(projects, t("start:import.action")), DEMO_FILE);
    await expect(fileStatus(page, DEMO_FILE)).toBeVisible();
    await expect(personCount(page, DEMO_PERSONS)).toBeVisible();
    await openProjects(page);
    await expect(projectsListed(page)).toHaveCount(2);
  }
);

e2e(
  "an older project file opens the newer project, a newer one its own state",
  { saveDialog: true },
  async (app) => {
    const page = await editLeipzigInFile(app);
    // A copy of the file as it is now, kept elsewhere.
    await copyOnComputer(page, DEMO_FILE, "Lindner alt.urahn");
    await textbox(page, t("places:fields.name")).fill("Leipzig an der Pleiße");
    await saveRecord(page, "Leipzig an der Pleiße");
    await expect(fileStatus(page, DEMO_FILE)).toBeVisible();

    // The old copy holds a state the project went on from.
    let projects = await openProjects(page);
    await openOnComputer(
      button(projects, t("start:import.action")),
      "Lindner alt.urahn"
    );
    await expect(
      page.getByText(
        t("transfer:fileState.older", { name: "Lindner alt.urahn" })
      )
    ).toBeVisible();
    await button(page, t("transfer:fileState.openOld")).click();
    await expect(button(page, t("shell:project.menu"))).toHaveText(DEMO_NAME);
    await expect(personCount(page, DEMO_PERSONS)).toBeVisible();

    // In that copy the project file is ahead, and its state replaces it.
    projects = await openProjects(page);
    await expect(projectsListed(page)).toHaveCount(2);
    await openOnComputer(button(projects, t("start:import.action")), DEMO_FILE);
    await expect(
      toast(page, t("transfer:fileState.took", { name: DEMO_FILE }))
    ).toBeVisible();
    await expect(personCount(page, DEMO_PERSONS)).toBeVisible();
    await expect(fileStatus(page, DEMO_FILE)).toBeVisible();
    await openProjects(page);
    await expect(projectsListed(page)).toHaveCount(2);
    await page.keyboard.press("Escape");
    await byRole(page, "link", t("shell:nav.places")).click();
    await expect(pageTitle(page, t("shell:nav.places"))).toBeVisible();
    await openRoute(
      app,
      `/places/${app.demo.placeId("Leipzig")}`,
      "Leipzig an der Pleiße"
    );
  }
);

e2e(
  "saving beside a file changed outside makes a copy with the day in its name",
  { saveDialog: true },
  async (app) => {
    const page = await editLeipzigInFile(app);
    await changeOnComputer(page, DEMO_FILE);
    await textbox(page, t("places:fields.name")).fill("Leipzig an der Pleiße");
    await saveRecord(page, "Leipzig an der Pleiße");
    await expect(
      backupStatus(page, t("transfer:file.problem.changed-outside.line"))
    ).toBeVisible();

    await button(page, t("shell:project.menu")).click();
    const backup = await saveFile(menuItem(page, t("shell:project.backup")));
    expect(path.basename(backup)).toMatch(
      new RegExp(
        `^${escapeRegExp(DEMO_NAME)} \\d{4}-\\d{2}-\\d{2}\\.urahn$`,
        "u"
      )
    );
  }
);

e2e(
  "a file changed by another program is overwritten only when asked",
  { saveDialog: true },
  async (app) => {
    const page = await editLeipzigInFile(app);
    await changeOnComputer(page, DEMO_FILE);
    await textbox(page, t("places:fields.name")).fill("Leipzig an der Pleiße");
    await saveRecord(page, "Leipzig an der Pleiße");
    const changed = t("transfer:file.problem.changed-outside.line");
    await expect(backupStatus(page, changed)).toBeVisible();

    await backupStatus(page, changed).click();
    await button(
      dialog(page, DEMO_NAME),
      t("transfer:file.problem.changed-outside.action")
    ).click();
    await expect(fileStatus(page, DEMO_FILE)).toBeVisible();
  }
);

/** Renames the open project from the menu at its name. */
const renameFromMenu = async (page: Page, name: string): Promise<void> => {
  await button(page, t("shell:project.menu")).click();
  await menuItem(page, t("shell:project.rename")).click();
  const rename = dialog(page, t("shell:project.renameTitle"));
  await textbox(rename, t("settings:project.name")).fill(name);
  await button(rename, t("shell:project.renameAction")).click();
  await expect(button(page, t("shell:project.menu"))).toHaveText(name);
};

e2e(
  "a project renamed at its name takes its file along",
  { saveDialog: true },
  async (app) => {
    // While a page is edited, too: the name belongs to no record.
    const page = await editLeipzigInFile(app);
    await textbox(page, t("places:fields.name")).fill("Leipzig an der Pleiße");
    await renameFromMenu(page, "Familie Lindner");
    await expect(fileStatus(page, "Familie Lindner.urahn")).toBeVisible();

    await saveRecord(page, "Leipzig an der Pleiße");
    await expect(fileStatus(page, "Familie Lindner.urahn")).toBeVisible();
    expect(await placeNamesInFile(page, "Familie Lindner.urahn")).toContain(
      "Leipzig an der Pleiße"
    );

    // The list of projects knows the new name as well.
    await createProject(page, "Familie Vogel", { inFile: false });
    await button(page, t("shell:project.menu")).click();
    await menuItem(page, "Familie Lindner").click();
    await expect(fileStatus(page, "Familie Lindner.urahn")).toBeVisible();
  }
);

e2e(
  "a file keeps its name where another project's file has the new one",
  { saveDialog: true },
  async (app) => {
    const page = await editLeipzigInFile(app);
    // Who works in a file goes on in one: its place is asked for right away.
    await createProject(page, "Familie Vogel", { inFile: true });
    await expect(fileStatus(page, "Familie Vogel.urahn")).toBeVisible();

    await renameFromMenu(page, DEMO_NAME);
    await expect(
      toast(page, t("transfer:file.nameKept", { name: "Familie Vogel.urahn" }))
    ).toBeVisible();
    await expect(fileStatus(page, "Familie Vogel.urahn")).toBeVisible();
  }
);

e2e(
  "a project is kept in another file from the menu at its name",
  { saveDialog: true },
  async (app) => {
    const page = await editLeipzigInFile(app);
    await button(page, t("shell:project.menu")).click();
    await saveOnComputerAs(
      menuItem(page, t("shell:project.move")),
      "Lindner auf dem Stick.urahn"
    );
    await expect(
      toast(page, t("transfer:file.leftBehind", { name: DEMO_FILE }))
    ).toBeVisible();
    await expect(fileStatus(page, "Lindner auf dem Stick.urahn")).toBeVisible();

    await textbox(page, t("places:fields.name")).fill("Leipzig an der Pleiße");
    await saveRecord(page, "Leipzig an der Pleiße");
    await expect(fileStatus(page, "Lindner auf dem Stick.urahn")).toBeVisible();
    expect(
      await placeNamesInFile(page, "Lindner auf dem Stick.urahn")
    ).toContain("Leipzig an der Pleiße");
    expect(await placeNamesInFile(page, DEMO_FILE)).toContain("Leipzig");
  }
);

/** Opens the dialog that makes a copy of the open project. */
const openDuplicate = async (page: Page): Promise<Locator> => {
  await button(page, t("shell:project.menu")).click();
  await menuItem(page, t("shell:project.duplicate")).click();
  return dialog(page, t("shell:project.duplicateTitle"));
};

const DEMO_COPY = t("shell:project.copyName", { name: DEMO_NAME });

e2e(
  "a duplicate of a project in a file is kept in a file of its own",
  { saveDialog: true },
  async (app) => {
    const page = await editLeipzigInFile(app);
    const copying = await openDuplicate(page);
    await expect(textbox(copying, t("start:create.nameLabel"))).toHaveValue(
      DEMO_COPY
    );
    await button(copying, t("start:create.choosePlace")).click();
    await expect(button(page, t("shell:project.menu"))).toHaveText(DEMO_COPY);
    await expect(personCount(page, DEMO_PERSONS)).toBeVisible();
    await expect(fileStatus(page, `${DEMO_COPY}.urahn`)).toBeVisible();

    // What is changed now goes into the copy's file, not the original's.
    await openEditPage(
      app,
      `/places/${app.demo.placeId("Leipzig")}`,
      "Leipzig"
    );
    await textbox(page, t("places:fields.name")).fill("Leipzig an der Pleiße");
    await saveRecord(page, "Leipzig an der Pleiße");
    await expect(fileStatus(page, `${DEMO_COPY}.urahn`)).toBeVisible();
    expect(await placeNamesInFile(page, `${DEMO_COPY}.urahn`)).toContain(
      "Leipzig an der Pleiße"
    );
    expect(await placeNamesInFile(page, DEMO_FILE)).toContain("Leipzig");

    // Each file finds its own project again.
    await button(page, t("shell:project.menu")).click();
    await openOnComputer(menuItem(page, t("shell:project.open")), DEMO_FILE);
    await expect(button(page, t("shell:project.menu"))).toHaveText(DEMO_NAME);
    await expect(fileStatus(page, DEMO_FILE)).toBeVisible();
    await openProjects(page);
    await expect(projectsListed(page)).toHaveCount(2);
  }
);

e2e(
  "a duplicate stays in the browser where that is chosen, and leads back",
  { saveDialog: true },
  async (app) => {
    const page = await editLeipzigInFile(app);
    const copying = await openDuplicate(page);
    await byRoleStarting(
      copying,
      "checkbox",
      t("start:create.inFile")
    ).uncheck();
    await button(copying, t("shell:project.duplicateAction")).click();
    await expect(button(page, t("shell:project.menu"))).toHaveText(DEMO_COPY);
    await expect(backupStatus(page, t("transfer:status.local"))).toBeVisible();

    await button(page, t("shell:project.toOriginal")).click();
    await expect(button(page, t("shell:project.menu"))).toHaveText(DEMO_NAME);
    await expect(fileStatus(page, DEMO_FILE)).toBeVisible();
  }
);

e2e("the empty project the app made stays once it is copied", async (app) => {
  const page = await openOverview(app);
  const projects = await openProjects(page);
  await button(projects, `${t("start:delete.confirm")}: ${DEMO_NAME}`).click();
  await button(
    question(page, t("start:delete.title", { name: DEMO_NAME })),
    t("start:delete.confirm")
  ).click();
  await expect(button(page, t("shell:project.menu"))).toHaveText(BLANK_NAME);
  await button(projects, t("common:actions.close")).click();

  const copying = await openDuplicate(page);
  await button(copying, t("shell:project.duplicateAction")).click();
  await expect(button(page, t("shell:project.menu"))).toHaveText(
    t("shell:project.copyName", { name: BLANK_NAME })
  );
  await button(page, t("shell:project.toOriginal")).click();
  await expect(button(page, t("shell:project.menu"))).toHaveText(BLANK_NAME);
});

e2e(
  "a duplicate is not saved over the file it was made from",
  { saveDialog: true },
  async (app) => {
    const page = await editLeipzigInFile(app);
    const copying = await openDuplicate(page);
    await saveOnComputerAs(
      button(copying, t("start:create.choosePlace")),
      DEMO_FILE
    );
    await expect(
      toast(page, t("common:problems.own-file.title", { project: DEMO_NAME }))
    ).toBeVisible();
    // The dialog is still there, and the file holds the tree as before.
    await expect(copying).toBeVisible();
    expect(await placeNamesInFile(page, DEMO_FILE)).toContain("Leipzig");
  }
);

e2e(
  "a project is not moved into the file of another project",
  { saveDialog: true },
  async (app) => {
    const page = await editLeipzigInFile(app);
    await createProject(page, "Familie Vogel", { inFile: true });
    await expect(fileStatus(page, "Familie Vogel.urahn")).toBeVisible();
    await button(page, t("shell:project.menu")).click();
    await saveOnComputerAs(menuItem(page, t("shell:project.move")), DEMO_FILE);
    await expect(
      toast(page, t("common:problems.own-file.title", { project: DEMO_NAME }))
    ).toBeVisible();
    await expect(fileStatus(page, "Familie Vogel.urahn")).toBeVisible();

    // The dialog has emptied the file: its own project writes it again.
    await button(page, t("shell:project.menu")).click();
    await menuItem(page, DEMO_NAME).click();
    await expect(personCount(page, DEMO_PERSONS)).toBeVisible();
    await expect(fileStatus(page, DEMO_FILE)).toBeVisible();
    await expect
      .poll(async () => await placeNamesInFile(page, DEMO_FILE).catch(() => []))
      .toContain("Leipzig");
  }
);

e2e("GEDCOM 7 is exported, with and without the living", async (app) => {
  const page = await openOverview(app);
  const exporting = await openExport(page);
  const save = button(exporting, t("transfer:export.action"));
  const everyone = await Bun.file(await saveFile(save)).text();
  expect(everyone).toContain("2 VERS 7.0");
  expect(everyone).toContain("/Lindner/");
  expect(everyone).toContain("Sabine /Wolf/");

  // Saving closes the dialog.
  await openExport(page);
  await byRole(page, "checkbox", t("transfer:export.excludeLiving")).check();
  const withoutLiving = await Bun.file(await saveFile(save)).text();
  expect(withoutLiving).toContain("/Lindner/");
  expect(withoutLiving).not.toContain("Sabine /Wolf/");
});

e2e("a file for older programs comes back as a new project", async (app) => {
  const page = await openOverview(app);
  const exporting = await openExport(page);
  await byRoleStarting(
    exporting,
    "checkbox",
    t("transfer:export.legacy")
  ).check();
  const file = await saveFile(button(exporting, t("transfer:export.action")));
  expect(await Bun.file(file).text()).toContain("2 VERS 5.5.1");
  const projects = await openProjects(page);

  await pickFiles(button(projects, t("start:import.action")), file);
  const report = dialog(page, t("transfer:report.title"));
  await expect(report).toContainText(
    new RegExp(`${DEMO_PERSONS}\\s*${t("transfer:report.counts.persons")}`, "u")
  );
  // It is in the browser now, and can be kept in a file right away.
  await expect(report).toContainText(t("transfer:report.keptHere"));
  await button(report, t("common:actions.close")).click();
  await expect(personCount(page, DEMO_PERSONS)).toBeVisible();
});

/** What another program writes: a title in the surname, a picture left at home. */
const FOREIGN_FILE = {
  buffer: Buffer.from(
    [
      "0 HEAD",
      "1 SOUR FTM",
      "1 GEDC",
      "2 VERS 5.5.1",
      "2 FORM LINEAGE-LINKED",
      "1 CHAR UTF-8",
      "0 @I1@ INDI",
      "1 NAME Kuno /von Tannfeld/",
      "1 SEX M",
      "1 BIRT",
      "2 DATE 3 MAR 1850",
      "1 DEAT",
      "2 DATE 9 OCT 1921",
      "1 OBJE @M1@",
      "1 _APID 1,7602::1",
      "0 @M1@ OBJE",
      "1 FILE C:\\Bilder\\kuno-1890.png",
      "2 FORM png",
      "0 @U1@ SUBM",
      "1 NAME Kuno Tannfeld",
      "2 _ALT x",
      "0 TRLR",
      "",
    ].join("\n")
  ),
  mimeType: "text/plain",
  name: "tannfeld.ged",
};

const importForeignFile = async (app: App): Promise<Page> => {
  const page = await openOverview(app);
  const projects = await openProjects(page);
  await pickFiles(button(projects, t("start:import.action")), [FOREIGN_FILE]);
  await expect(dialog(page, t("transfer:report.title"))).toBeVisible();
  return page;
};

e2e("a title in a surname is set apart, or left as written", async (app) => {
  const page = await importForeignFile(app);
  const report = dialog(page, t("transfer:report.title"));
  const split = byRole(
    report,
    "checkbox",
    t("transfer:report.surnamePrefixes.label")
  );
  await expect(split).toBeChecked();

  await app.goto("/persons");
  await expect(report).toBeVisible();
  await expect(page.getByText("Tannfeld, Kuno von")).toBeVisible();

  await split.uncheck();
  await expect(page.getByText("von Tannfeld, Kuno")).toBeVisible();
  await button(report, t("common:actions.close")).click();
  await app.reopen();
  await expect(page.getByText("von Tannfeld, Kuno")).toBeVisible();
});

e2e(
  "what the file holds and Urahn does not show is named by kind",
  async (app) => {
    const page = await importForeignFile(app);
    const report = dialog(page, t("transfer:report.title"));
    await page
      .getByText(t("transfer:report.kept.summary", { count: 2 }))
      .click();
    await expect(report).toContainText(
      t("transfer:report.kept.groups.submitter", { count: 1 })
    );
    await expect(report).toContainText(
      `${t("transfer:report.kept.groups.programs", { count: 1 })} (_APID)`
    );
  }
);

e2e("what Urahn does not show can be removed under Prüfung", async (app) => {
  const page = await importForeignFile(app);
  await button(
    dialog(page, t("transfer:report.title")),
    t("common:actions.close")
  ).click();

  await app.goto("/sanity");
  await expect(pageTitle(page, t("sanity:title"))).toBeVisible();
  const title = t("sanity:kept.title", { count: 2 });
  await expect(page.getByRole("article", { name: title })).toContainText(
    `${t("transfer:report.kept.groups.programs", { count: 1 })} (_APID)`
  );
  await button(page, t("sanity:kept.remove")).click();
  await button(
    question(page, t("sanity:kept.removeTitle")),
    t("sanity:kept.remove")
  ).click();
  await expect(page.getByRole("article", { name: title })).toBeHidden();

  await app.reopen();
  await expect(pageTitle(page, t("sanity:title"))).toBeVisible();
  await expect(page.getByRole("article", { name: title })).toBeHidden();
});

e2e("a picture that did not come along is handed in later", async (app) => {
  const page = await importForeignFile(app);
  const report = dialog(page, t("transfer:report.title"));
  await expect(report).toContainText(
    t("transfer:report.missingMedia", { count: 1 })
  );
  await button(report, t("common:actions.close")).click();

  await app.goto("/sanity");
  await expect(pageTitle(page, t("sanity:title"))).toBeVisible();
  await button(page, t("sanity:actions.openMedia")).click();
  await expect(pageTitle(page, t("media:title"))).toBeVisible();
  await expect(page.getByText(t("media:missing.badge"))).toBeVisible();

  await pickFiles(button(page, t("media:import.action")), [
    pictureFile("kuno-1890.png"),
  ]);
  // The item that was waiting is waiting no longer.
  await expect(page.getByText(t("media:missing.badge"))).toHaveCount(0);
  await app.reopen();
  await expect(pageTitle(page, t("media:title"))).toBeVisible();
  // The gallery still shows only what lacks a file, and nothing does now.
  await expect(
    page.getByText(t("media:gallery.count", { shown: 0, total: 1 }), {
      exact: true,
    })
  ).toBeVisible();
  await expect(page.getByText(t("media:missing.badge"))).toHaveCount(0);
});

e2e("a file that is no family tree becomes no project", async (app) => {
  const page = await openOverview(app);
  const projects = await openProjects(page);
  await expect(projectsListed(page)).toHaveCount(1);

  // A picture that was given the ending of a GEDCOM file.
  const picture = { ...pictureFile("urlaub.jpg"), name: "urlaub.ged" };
  await pickFiles(button(projects, t("start:import.action")), [picture]);
  await expect(
    page.getByText(
      t("common:problems.not-family-file.title", { name: "urlaub.ged" })
    )
  ).toBeVisible();
  await expect(projects).toBeVisible();
  await expect(projectsListed(page)).toHaveCount(1);
});

e2e("a damaged project file says so and leaves no project", async (app) => {
  const page = await openOverview(app);
  const projects = await openProjects(page);

  const damaged = { ...pictureFile("familie.jpg"), name: "familie.urahn" };
  await pickFiles(button(projects, t("start:import.action")), [damaged]);
  await expect(
    page.getByText(
      t("common:problems.unreadable-file.title", { name: "familie.urahn" })
    )
  ).toBeVisible();
  await expect(projectsListed(page)).toHaveCount(1);
});

e2e("two tabs work on the same project at once", async (app) => {
  const route = `/places/${app.demo.placeId("Lindenthal")}`;
  const first = await openRoute(app, route, "Lindenthal");
  const second = await first.context().newPage();
  await second.goto(`${new URL(first.url()).origin}/#${route}/edit`);
  await expect(button(second, t("registers:record.done"))).toBeVisible();
  await titleField(second, t("places:fields.name")).fill(
    "Lindenthal an der Elbe"
  );
  await saveRecord(second, "Lindenthal an der Elbe");

  // The first tab shows it without being opened anew.
  await expect(pageTitle(first, "Lindenthal an der Elbe")).toBeVisible();
  // Both say that the project is open in another tab.
  const together = t("shell:otherTab.open", { count: 2 });
  await expect(button(first, together)).toBeVisible();
  await expect(button(second, together)).toBeVisible();

  // The tab that held the database closes; the other one carries on.
  await first.close();
  await expect(button(second, together)).toBeHidden();
  await button(second, t("registers:record.edit")).click();
  await titleField(second, t("places:fields.name")).fill(
    "Lindenthal bei Leipzig"
  );
  await saveRecord(second, "Lindenthal bei Leipzig");
  await second.reload();
  await expect(pageTitle(second, "Lindenthal bei Leipzig")).toBeVisible();
});

/** What the browser does when the user switches to another tab. */
const hide = async (page: Page): Promise<void> => {
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "hidden",
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
};

e2e("a tab in the background hands the database on", async (app) => {
  const route = `/places/${app.demo.placeId("Lindenthal")}`;
  const first = await openRoute(app, route, "Lindenthal");
  const second = await first.context().newPage();
  await second.goto(`${new URL(first.url()).origin}/#${route}/edit`);
  await expect(button(second, t("registers:record.done"))).toBeVisible();

  await hide(first);
  await titleField(second, t("places:fields.name")).fill(
    "Lindenthal an der Elbe"
  );
  await saveRecord(second, "Lindenthal an der Elbe");
  await expect(pageTitle(first, "Lindenthal an der Elbe")).toBeVisible();

  // The tab that gave the database away still works on it.
  await button(first, t("registers:record.edit")).click();
  await titleField(first, t("places:fields.name")).fill(
    "Lindenthal bei Leipzig"
  );
  await saveRecord(first, "Lindenthal bei Leipzig");
  await expect(pageTitle(second, "Lindenthal bei Leipzig")).toBeVisible();
});

/** Anna with husband and son, entered twice; only one Johann has a birth. */
const TWICE_FILE = {
  buffer: Buffer.from(
    [
      "0 HEAD",
      "1 SOUR Ahnenblatt",
      "1 GEDC",
      "2 VERS 5.5.1",
      "2 FORM LINEAGE-LINKED",
      "1 CHAR UTF-8",
      ...[
        { born: "1856", daughter: "Emma", johann: ["1 BIRT", "2 DATE 1850"] },
        { born: "3 MAR 1856", daughter: "Luise", johann: [] },
      ].flatMap(({ born, daughter, johann }, index) => [
        `0 @A${index}@ INDI`,
        "1 NAME Anna /Tannfeld/",
        "1 SEX F",
        "1 BIRT",
        `2 DATE ${born}`,
        `0 @J${index}@ INDI`,
        "1 NAME Johann /Tannfeld/",
        "1 SEX M",
        ...johann,
        `0 @K${index}@ INDI`,
        "1 NAME Karl /Tannfeld/",
        "1 SEX M",
        "1 BIRT",
        "2 DATE 1880",
        `0 @D${index}@ INDI`,
        `1 NAME ${daughter} /Tannfeld/`,
        "1 SEX F",
        `0 @F${index}@ FAM`,
        `1 HUSB @J${index}@`,
        `1 WIFE @A${index}@`,
        `1 CHIL @K${index}@`,
        `1 CHIL @D${index}@`,
      ]),
      "0 TRLR",
      "",
    ].join("\n")
  ),
  mimeType: "text/plain",
  name: "doppelt.ged",
};

e2e("a duplicate is merged with husband and child", async (app) => {
  const page = await openOverview(app);
  const projects = await openProjects(page);
  await pickFiles(button(projects, t("start:import.action")), [TWICE_FILE]);
  await button(
    dialog(page, t("transfer:report.title")),
    t("common:actions.close")
  ).click();
  await expect(personCount(page, 8)).toBeVisible();
  await app.goto("/sanity");
  await expect(pageTitle(page, t("sanity:title"))).toBeVisible();
  // Johann is a finding too, though one of his records has no birth.
  await expect(
    page.getByText(/Johann Tannfeld .* Johann Tannfeld/u)
  ).toBeVisible();
  await byRole(page, "searchbox", t("sanity:filter.person")).fill("Anna");
  const compare = button(page, t("sanity:actions.compare"));
  await expect(compare).toHaveCount(1);
  await compare.click();

  const comparison = dialog(page, t("sanity:merge.title"));
  // The closer date leads.
  await expect(
    comparison.getByRole("radio", { name: /03\.1856/u })
  ).toBeChecked();
  const twinOf = (name: string) =>
    combobox(comparison, t("sanity:merge.twinOf", { name }));
  await expect(twinOf("Johann Tannfeld")).toContainText("Johann Tannfeld");
  await expect(twinOf("Karl Tannfeld")).toContainText("Karl Tannfeld");
  await expect(twinOf("Emma Tannfeld")).toContainText(t("sanity:merge.noTwin"));
  await button(comparison, t("sanity:merge.action")).click();
  await expect(comparison).toHaveCount(0);

  await openOverview(app);
  await expect(personCount(page, 5)).toBeVisible();
});

/** A cousin's file: Sabine as the demo has her, and a son the demo lacks. */
const COUSIN_FILE = {
  buffer: Buffer.from(
    [
      "0 HEAD",
      "1 SOUR Ahnenblatt",
      "1 GEDC",
      "2 VERS 5.5.1",
      "2 FORM LINEAGE-LINKED",
      "1 CHAR UTF-8",
      "0 @I1@ INDI",
      "1 NAME Sabine /Wolf/",
      "1 SEX F",
      "1 BIRT",
      "2 DATE 27 JUN 1965",
      "1 FAMS @F1@",
      "0 @I2@ INDI",
      "1 NAME Kuno /Wolf/",
      "1 SEX M",
      "1 BIRT",
      "2 DATE 4 MAY 1996",
      "1 FAMC @F1@",
      "0 @F1@ FAM",
      "1 WIFE @I1@",
      "1 CHIL @I2@",
      "0 TRLR",
      "",
    ].join("\n")
  ),
  mimeType: "text/plain",
  name: "wolf.ged",
};

// Merging is a preview feature: switched on first, then a file is opened
// from the projects and merged into the open tree after its page has shown
// who is already here.
e2e("a file is merged into the open tree", async (app) => {
  const settings = await openSettings(app);
  const choice = settings.getByRole("radiogroup", {
    exact: true,
    name: t("settings:preview.features.zusammenfuehren.label"),
  });
  const on = byRole(choice, "radio", t("settings:switch.on"));
  await on.click();
  await expect(on).toBeChecked();
  const page = await openOverview(app);
  const projects = await openProjects(page);
  await pickFiles(button(projects, t("start:import.action")), [COUSIN_FILE]);
  const asking = dialog(
    page,
    t("transfer:merge.choice.title", { name: "wolf.ged" })
  );
  await button(asking, t("transfer:merge.choice.merge")).click();

  await expect(
    pageTitle(page, t("transfer:merge.title", { name: "wolf.ged" }))
  ).toBeVisible();
  const likely = region(page, t("transfer:merge.likely", { count: 1 }));
  await expect(likely).toContainText("Sabine Wolf");
  await expect(
    region(page, t("transfer:merge.new", { count: 1 }))
  ).toContainText("Kuno Wolf");
  await button(page, t("transfer:merge.action")).click();

  await expect(pageTitle(page, t("shell:nav.overview"))).toBeVisible();
  await expect(personCount(page, DEMO_PERSONS + 1)).toBeVisible();
  await app.goto(`/person/${app.demo.personId("Sabine Wolf")}`);
  await expect(pageTitle(page, "Sabine Wolf")).toBeVisible();
  await expect(byRole(page, "link", "Kuno Wolf")).toBeVisible();
});

// A person found by name can be someone else: set apart, they come in as a
// person of their own, and so does everyone found through them.
e2e("a person set apart is merged as someone new", async (app) => {
  const settings = await openSettings(app);
  const choice = settings.getByRole("radiogroup", {
    exact: true,
    name: t("settings:preview.features.zusammenfuehren.label"),
  });
  await byRole(choice, "radio", t("settings:switch.on")).click();
  const page = await openOverview(app);
  const projects = await openProjects(page);
  await pickFiles(button(projects, t("start:import.action")), [COUSIN_FILE]);
  await button(
    dialog(page, t("transfer:merge.choice.title", { name: "wolf.ged" })),
    t("transfer:merge.choice.merge")
  ).click();
  await expect(
    pageTitle(page, t("transfer:merge.title", { name: "wolf.ged" }))
  ).toBeVisible();

  await button(page, t("transfer:merge.apart")).click();
  await expect(button(page, t("transfer:merge.same"))).toBeVisible();
  await expect(
    region(page, t("transfer:merge.new", { count: 2 }))
  ).toContainText("Sabine Wolf");
  await button(page, t("transfer:merge.action")).click();

  await expect(pageTitle(page, t("shell:nav.overview"))).toBeVisible();
  await expect(personCount(page, DEMO_PERSONS + 2)).toBeVisible();
});

/** A family file with one person and every pointer to them taken out. */
const withoutPerson = (text: string, name: string): string => {
  const records = text.split(/\n(?=0 )/u);
  const record = records.find((lines) => lines.includes(`\n1 NAME ${name}\n`));
  const xref = record?.split(" ")[1];
  if (!xref) {
    throw new Error(`No person ${name} in the file`);
  }
  return records
    .filter((lines) => lines !== record)
    .join("\n")
    .split("\n")
    .filter((line) => !line.endsWith(` ${xref}`))
    .join("\n");
};

// A file written here and worked on elsewhere comes back: what changed only
// there is taken, a deletion included, and each can still be left as it is.
e2e(
  "a file that grew from this tree takes its one-sided changes",
  async (app) => {
    const settings = await openSettings(app);
    const choice = settings.getByRole("radiogroup", {
      exact: true,
      name: t("settings:preview.features.zusammenfuehren.label"),
    });
    await byRole(choice, "radio", t("settings:switch.on")).click();
    const page = await openOverview(app);
    const exporting = await openExport(page);
    const written = await Bun.file(
      await saveFile(button(exporting, t("transfer:export.action")))
    ).text();
    expect(written).toContain("1 _STAND ");
    const worked = withoutPerson(
      written.replace("2 DATE 27 JUN 1965", "2 DATE 27 JUN 1966"),
      "Johanna Christiana /Lindner/"
    );
    const projects = await openProjects(page);
    await pickFiles(button(projects, t("start:import.action")), [
      {
        buffer: Buffer.from(worked),
        mimeType: "text/plain",
        name: "zurueck.ged",
      },
    ]);
    await button(
      dialog(page, t("transfer:merge.choice.title", { name: "zurueck.ged" })),
      t("transfer:merge.choice.merge")
    ).click();
    await expect(
      pageTitle(page, t("transfer:merge.title", { name: "zurueck.ged" }))
    ).toBeVisible();

    const changed = region(
      page,
      t("transfer:merge.knownWithNew", { count: 1 })
    );
    await expect(changed).toContainText("Sabine Wolf");
    await expect(changed).toContainText(t("transfer:merge.changedInFile"));
    const deleted = region(
      page,
      t("transfer:merge.deletedInFile", { count: 1 })
    );
    await expect(deleted).toContainText("Johanna Christiana Lindner");
    const keep = button(deleted, t("transfer:merge.keepPerson"));
    await keep.click();
    await expect(
      button(deleted, t("transfer:merge.removePerson"))
    ).toBeVisible();
    await button(deleted, t("transfer:merge.removePerson")).click();
    await expect(keep).toBeVisible();
    await button(page, t("transfer:merge.action")).click();

    await expect(pageTitle(page, t("shell:nav.overview"))).toBeVisible();
    await expect(personCount(page, DEMO_PERSONS - 1)).toBeVisible();
    await app.goto(`/person/${app.demo.personId("Sabine Wolf")}`);
    await expect(pageTitle(page, "Sabine Wolf")).toBeVisible();
    await expect(page.getByText("1966").first()).toBeVisible();
    await expect(page.getByText("1965")).toHaveCount(0);
  }
);

// A project file made to be passed on carries the tree as it is when made.
// Merged back after a person was deleted here, that person is the one who
// comes in new: the file was read with every identity it holds.
e2e("a project file to pass on is merged back into its tree", async (app) => {
  const settings = await openSettings(app);
  const choice = settings.getByRole("radiogroup", {
    exact: true,
    name: t("settings:preview.features.zusammenfuehren.label"),
  });
  await byRole(choice, "radio", t("settings:switch.on")).click();
  let page = await openOverview(app);
  const exporting = await openExport(page);
  await byRoleStarting(
    exporting,
    "radio",
    t("transfer:export.urahn.title")
  ).click();
  const file = await saveFile(button(exporting, t("transfer:export.action")));
  expect(path.basename(file)).toBe(DEMO_FILE);

  const name = "Walter Hermann Lindner";
  page = await openRoute(app, `/person/${app.demo.personId(name)}`, name);
  await askToDelete(page);
  await button(
    question(page, t("persons:header.deleteTitle", { name })),
    t("common:actions.delete")
  ).click();
  await expect(pageTitle(page, name)).toBeHidden();

  // The file is of this tree: it opens it and offers to merge, since the
  // tree went on.
  const projects = await openProjects(page);
  await pickFiles(button(projects, t("start:import.action")), file);
  await expect(
    toast(page, t("transfer:fileState.older", { name: DEMO_FILE }))
  ).toBeVisible();
  await button(page, t("transfer:fileState.merge")).click();
  await expect(
    pageTitle(page, t("transfer:merge.title", { name: DEMO_FILE }))
  ).toBeVisible();
  await expect(
    region(page, t("transfer:merge.new", { count: 1 }))
  ).toContainText(name);
  await button(page, t("transfer:merge.action")).click();

  await expect(pageTitle(page, t("shell:nav.overview"))).toBeVisible();
  await expect(personCount(page, DEMO_PERSONS)).toBeVisible();
});
