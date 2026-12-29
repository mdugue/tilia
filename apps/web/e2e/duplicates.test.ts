import type { Locator, Page } from "@playwright/test";

import type { App } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import {
  button,
  byRole,
  byRoleStarting,
  combobox,
  dialog,
  linkStarting,
  menuItem,
  pageTitle,
  titleField,
} from "./harness/query";
import {
  choose,
  openRoute,
  pickFiles,
  pickPerson,
  saveRecord,
} from "./harness/steps";
import { t } from "./harness/text";

/** Somebody born at a place, with a citation of one of two sources. */
const person = (index: number, given: string, place: string): string[] => [
  `0 @I${index}@ INDI`,
  `1 NAME ${given} /Tannfeld/`,
  "1 BIRT",
  `2 DATE ${1800 + index * 10}`,
  `2 PLAC ${place}`,
  `2 SOUR @S${(index % 2) + 1}@`,
  `3 PAGE Seite ${index}`,
];

const source = (index: number): string[] => [
  `0 @S${index}@ SOUR`,
  "1 TITL Taufbuch Tannfeld",
  "1 AUTH Pfarramt Tannfeld",
];

/** A family file as another program writes it: places as texts, no ids. */
const fileOf = (name: string, records: readonly string[]) => ({
  buffer: Buffer.from(
    [
      "0 HEAD",
      "1 SOUR Ahnenblatt",
      "1 GEDC",
      "2 VERS 5.5.1",
      "2 FORM LINEAGE-LINKED",
      "1 CHAR UTF-8",
      ...records,
      "0 TRLR",
      "",
    ].join("\n")
  ),
  mimeType: "text/plain",
  name,
});

const twiceFile = (name: string) =>
  fileOf(name, [
    ...person(1, "Anna", "Dresden"),
    ...person(2, "Bruno", "Dresden, Deutschland"),
    ...person(3, "Clara", "Dresden, Deutschland"),
    ...person(4, "Dora", "Hainsberg (Freital)"),
    ...person(5, "Emil", "Freital"),
    ...person(6, "Frieda", "Kleinort"),
    ...source(1),
    ...source(2),
  ]);

/** A couple with two families; only one of them says Paul was adopted. */
const twoFamiliesFile = fileOf("zwei-familien.ged", [
  "0 @I1@ INDI",
  "1 NAME Otto /Tannfeld/",
  "1 SEX M",
  "1 FAMS @F1@",
  "1 FAMS @F2@",
  "0 @I2@ INDI",
  "1 NAME Rosa /Kern/",
  "1 SEX F",
  "1 FAMS @F1@",
  "1 FAMS @F2@",
  "0 @I3@ INDI",
  "1 NAME Paul /Tannfeld/",
  "1 FAMC @F1@",
  "2 PEDI birth",
  "1 FAMC @F2@",
  "2 PEDI adopted",
  ...["1", "2"].flatMap((id) => [
    `0 @F${id}@ FAM`,
    "1 HUSB @I1@",
    "1 WIFE @I2@",
    "1 CHIL @I3@",
  ]),
]);

const tab = (page: Page, name: "hints" | "duplicates"): Locator =>
  byRoleStarting(page, "tab", t(`duplicates:tabs.${name}`));

const openDuplicates = async (app: App): Promise<Page> => {
  const page = await openRoute(app, "/sanity/duplicates", t("sanity:title"));
  await expect(tab(page, "duplicates")).toHaveAttribute(
    "aria-selected",
    "true"
  );
  return page;
};

interface FamilyFile {
  buffer: Buffer;
  mimeType: string;
  name: string;
}

/** The file as a tree of its own. */
const openFile = async (app: App, file: FamilyFile): Promise<Page> => {
  const page = await openRoute(app, "/overview", t("shell:nav.overview"));
  await button(page, t("shell:project.menu")).click();
  await menuItem(page, t("shell:project.all")).click();
  await pickFiles(
    button(dialog(page, t("start:projects.title")), t("start:import.action")),
    [file]
  );
  await button(
    dialog(page, t("transfer:report.title")),
    t("common:actions.close")
  ).click();
  return page;
};

/** The file with its duplicates on screen. */
const openTwice = async (app: App): Promise<Page> => {
  await openFile(app, twiceFile("doppelt.ged"));
  return await openDuplicates(app);
};

const list = (page: Page): Locator =>
  byRole(page, "list", t("duplicates:tabs.duplicates"));

/** The card of a find, by the name its closed row begins with. */
const card = (page: Page, name: string): Locator =>
  list(page)
    .getByRole("article")
    .filter({ has: page.getByRole("button", { name }) });

const count = (page: Page, finds: number): Locator =>
  page.getByText(t("duplicates:subtitle", { count: finds }), { exact: true });

e2e("a place entered twice becomes one, and that is undone", async (app) => {
  const page = await openTwice(app);
  await expect(count(page, 3)).toBeVisible();
  const dresden = card(page, "Dresden, Deutschland");
  await byRoleStarting(dresden, "button", "Dresden, Deutschland").click();
  await button(dresden, t("duplicates:merge")).click();
  await expect(count(page, 2)).toBeVisible();
  await expect(dresden).toHaveCount(0);

  await openRoute(app, "/places", t("shell:nav.places"));
  await expect(page.getByText("Dresden", { exact: true })).toHaveCount(1);

  await openDuplicates(app);
  await page.keyboard.press("ControlOrMeta+z");
  await expect(count(page, 3)).toBeVisible();
  await expect(dresden).toBeVisible();
});

e2e("what is clear is merged in one step", async (app) => {
  const page = await openTwice(app);
  const all = button(page, t("duplicates:certain.action", { count: 1 }));
  await expect(card(page, "Taufbuch Tannfeld")).toContainText(
    t("duplicates:certain.tag")
  );
  await all.first().click();
  await expect(count(page, 2)).toBeVisible();
  await expect(card(page, "Taufbuch Tannfeld")).toHaveCount(0);

  await openRoute(app, "/sources", t("shell:nav.sources"));
  await expect(
    page.getByText("Taufbuch Tannfeld", { exact: true })
  ).toHaveCount(1);
});

e2e("a place that names another one is put into it", async (app) => {
  const page = await openTwice(app);
  await button(
    page,
    t("duplicates:inside.action", { place: "Freital" })
  ).click();
  await expect(count(page, 2)).toBeVisible();
  await openRoute(app, "/places", t("shell:nav.places"));
  await page.getByText("Hainsberg (Freital)", { exact: true }).click();
  await expect(pageTitle(page, "Hainsberg (Freital)")).toBeVisible();
  await expect(byRole(page.locator("main"), "link", "Freital")).toBeVisible();
});

e2e("places called different are not asked about again", async (app) => {
  const page = await openTwice(app);
  const dresden = card(page, "Dresden, Deutschland");
  await byRoleStarting(dresden, "button", "Dresden, Deutschland").click();
  await button(dresden, t("duplicates:different.place")).click();
  await expect(count(page, 2)).toBeVisible();

  await app.reload();
  await expect(count(page, 2)).toBeVisible();
  await button(page, t("common:actions.options")).click();
  await byRole(
    page,
    "switch",
    t("duplicates:apart.show", { count: 1 })
  ).click();
  await page.keyboard.press("Escape");
  await button(page, t("duplicates:apart.restore")).click();
  await expect(count(page, 3)).toBeVisible();
  await expect(dresden).toBeVisible();
});

e2e("a place renamed to one that exists is merged with it", async (app) => {
  const page = await openTwice(app);
  await openRoute(app, "/places", t("shell:nav.places"));
  await page.getByText("Kleinort", { exact: true }).click();
  await expect(pageTitle(page, "Kleinort")).toBeVisible();
  await button(page, t("registers:record.edit")).click();
  await titleField(page, t("places:fields.name")).fill("Freital");
  const hint = page
    .getByRole("status")
    .filter({ hasText: t("duplicates:exists", { name: "Freital" }) });
  await button(hint, t("duplicates:merge")).click();
  const comparison = dialog(
    page,
    t("duplicates:with.title", { name: "Freital" })
  );
  await button(comparison, t("duplicates:merge")).click();
  await expect(comparison).toHaveCount(0);
  await expect(hint).toHaveCount(0);
  await saveRecord(page, "Freital");

  await openRoute(app, "/places", t("shell:nav.places"));
  await expect(page.getByText("Freital", { exact: true })).toHaveCount(1);
  await expect(page.getByText("Kleinort", { exact: true })).toHaveCount(0);
});

/** "…", then "Zusammenführen mit …" on the page of a record. */
const mergeFromPage = async (page: Page): Promise<void> => {
  await button(page, t("common:actions.more")).click();
  await menuItem(page, t("duplicates:with.action")).click();
};

e2e("a place is merged with another from its page", async (app) => {
  const page = await openRoute(
    app,
    `/places/${app.demo.placeId("Görlitz")}`,
    "Görlitz"
  );
  await mergeFromPage(page);
  const comparison = dialog(
    page,
    t("duplicates:with.title", { name: "Görlitz, Sachsen, Deutschland" })
  );
  await choose(
    combobox(comparison, t("duplicates:with.record.place")),
    "Dresden, Sachsen, Deutschland",
    "Dresden"
  );
  await expect(byRole(comparison, "radio", "Dresden")).toBeChecked();
  await button(comparison, t("duplicates:merge")).click();
  // The page of the place that is gone leads to the one it became part of.
  await expect(pageTitle(page, "Dresden")).toBeVisible();
  await expect(page).toHaveURL(
    new RegExp(`/places/${app.demo.placeId("Dresden")}$`, "u")
  );
  await app.reopen();
  await expect(page.getByText("Görlitz", { exact: true })).toBeVisible();
});

e2e("a source is merged with another from its page", async (app) => {
  const bible = "Familienbibel Lindner";
  const letter = "Feldpostbrief an Ida Lindner, 1916";
  const page = await openRoute(
    app,
    `/sources/${app.demo.sourceId(bible)}`,
    bible
  );
  await mergeFromPage(page);
  const comparison = dialog(page, t("duplicates:with.title", { name: bible }));
  await choose(
    combobox(comparison, t("duplicates:with.record.source")),
    letter,
    "Feldpost"
  );
  await byRole(comparison, "radio", letter).click();
  await button(comparison, t("duplicates:merge")).click();
  await expect(pageTitle(page, letter)).toBeVisible();

  await app.reopen();
  // What was not chosen is kept as a note.
  await expect(
    page.getByText(new RegExp(`${t("sources:fields.title")}: ${bible}`, "u"))
  ).toBeVisible();
});

e2e("two archives become one from the head of their group", async (app) => {
  const page = await openRoute(app, "/sources", t("shell:nav.sources"));
  const parish = page.getByText("Pfarrarchiv Lindenthal", { exact: true });
  await parish.click({ button: "right" });
  await menuItem(page, t("duplicates:with.action")).click();
  const comparison = dialog(
    page,
    t("duplicates:with.title", { name: "Pfarrarchiv Lindenthal" })
  );
  const state = "Sächsisches Staatsarchiv, Hauptstaatsarchiv Dresden";
  await choose(
    combobox(comparison, t("duplicates:with.record.repository")),
    state,
    "Staatsarchiv"
  );
  await button(comparison, t("duplicates:merge")).click();
  await expect(comparison).toHaveCount(0);
  await expect(parish).toBeVisible();
  await expect(page.getByText(state, { exact: true })).toHaveCount(0);
});

e2e("two persons are merged from the page of one of them", async (app) => {
  const page = await openRoute(
    app,
    `/person/${app.demo.personId("Sabine Wolf")}`,
    "Sabine Wolf"
  );
  await mergeFromPage(page);
  // Someone of another line: nobody becomes one with an ancestor of theirs.
  await pickPerson(page, t("duplicates:with.person"), "Sommer, Michael");
  const comparison = dialog(page, t("sanity:merge.title"));
  await expect(button(comparison, t("sanity:merge.different"))).toHaveCount(0);
  await button(comparison, t("sanity:merge.action")).click();
  await expect(comparison).toHaveCount(0);
  await openRoute(app, "/family/list", t("shell:nav.family"));
  await expect(
    page.getByText(
      t("common:count.persons", { count: app.demo.snapshot.persons.size - 1 })
    )
  ).toBeVisible();
});

e2e("places the tree has already are shown after an import", async (app) => {
  const page = await openRoute(app, "/overview", t("shell:nav.overview"));
  const file = twiceFile("tannfeld.ged");
  await button(page, t("shell:project.menu")).click();
  await pickFiles(menuItem(page, t("shell:project.import")), [file]);
  await expect(
    pageTitle(page, t("transfer:merge.title", { name: file.name }))
  ).toBeVisible();
  await button(page, t("transfer:merge.action")).click();
  await expect(
    pageTitle(page, t("transfer:merge.done.title", { name: file.name }))
  ).toBeVisible();
  const known = byRole(page, "region", t("duplicates:imported.title"));
  await expect(known).toContainText("Dresden, Sachsen, Deutschland");
  await byRole(known, "link", t("duplicates:imported.all")).click();
  await expect(pageTitle(page, t("sanity:title"))).toBeVisible();
  await tab(page, "hints").click();
  await expect(tab(page, "hints")).toHaveAttribute("aria-selected", "true");
});

e2e("a child told in two ways is asked about before merging", async (app) => {
  await openFile(app, twoFamiliesFile);
  const page = await openDuplicates(app);
  const merge = button(page, t("sanity:mergeFamilies.action"));
  await merge.click();
  const asked = dialog(page, t("families:ties.title"));
  await button(asked, t("common:actions.cancel")).click();
  await expect(asked).toHaveCount(0);
  await expect(merge).toBeVisible();

  await merge.click();
  const adopted = t("domain:parentRelation.adopted");
  for (const parent of ["Otto Tannfeld", "Rosa Kern"]) {
    const question = byRole(
      asked,
      "radiogroup",
      t("families:ties.question", { child: "Paul Tannfeld", parent })
    );
    await expect(
      byRole(question, "radio", t("domain:parentRelation.biological"))
    ).toBeChecked();
    await byRole(question, "radio", adopted).click();
  }
  await button(asked, t("families:ties.action")).click();
  await expect(asked).toHaveCount(0);
  await expect(merge).toHaveCount(0);

  await openRoute(app, "/family/list", t("shell:nav.family"));
  await linkStarting(page, "Tannfeld, Paul").click();
  await expect(pageTitle(page, "Paul Tannfeld")).toBeVisible();
  await expect(page.locator("main").getByText(adopted)).toHaveCount(2);
});
