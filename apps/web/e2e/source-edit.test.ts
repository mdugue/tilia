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
import { choose } from "./harness/steps";
import { t } from "./harness/text";

const BIBLE = "Familienbibel Lindner";
const BAPTISMS = "Kirchenbuch Lindenthal, Taufen 1720–1790";
const ARCHIVE = "Pfarrarchiv Lindenthal";

const sourceRoute = (app: App, title = BIBLE): string =>
  `/sources/${app.demo.sourceId(title)}`;

const openPage = async (app: App, title = BIBLE): Promise<Page> => {
  await app.goto(sourceRoute(app, title));
  await expect(pageTitle(app.page, title)).toBeVisible();
  return app.page;
};

const openEdit = async (app: App, title = BIBLE): Promise<Page> => {
  await app.goto(`${sourceRoute(app, title)}/edit`);
  await expect(
    pageTitle(app.page, t("registers:record.editTitle", { name: title }))
  ).toBeVisible();
  return app.page;
};

/** The facts of a source as "term: definition" lines of its read page. */
const fact = (page: Page, term: string) =>
  page
    .getByRole("complementary")
    .getByRole("term")
    .filter({ hasText: term })
    .locator("xpath=following-sibling::dd[1]");

e2e("every field of a source is saved", async (app) => {
  const page = await openEdit(app);
  await textbox(page, t("sources:fields.title")).fill(
    "Hausbibel der Familie Lindner"
  );
  await textbox(page, t("sources:fields.abbreviation")).fill("Hausbibel");
  await choose(
    combobox(page, t("sources:fields.type")),
    t("domain:sourceType.letter")
  );
  await textbox(page, t("sources:fields.author")).fill("Gottlieb Lindner");
  await textbox(page, t("sources:fields.publication")).fill("Leipzig 1780");
  await choose(combobox(page, t("sources:fields.repository")), ARCHIVE);
  await textbox(page, t("sources:fields.callNumber")).fill("HB 1");
  await textbox(page, t("sources:fields.text")).fill(
    "Einträge auf dem Vorsatzblatt."
  );
  await textbox(page, t("sources:fields.note")).fill("Einband beschädigt.");
  await button(page, t("common:actions.save")).click();

  await expect(pageTitle(page, "Hausbibel der Familie Lindner")).toBeVisible();
  await app.reload();
  await expect(pageTitle(page, "Hausbibel der Familie Lindner")).toBeVisible();
  await expect(fact(page, t("sources:fields.type"))).toHaveText(
    t("domain:sourceType.letter")
  );
  await expect(fact(page, t("sources:fields.author"))).toHaveText(
    "Gottlieb Lindner"
  );
  await expect(fact(page, t("sources:fields.publication"))).toHaveText(
    "Leipzig 1780"
  );
  await expect(fact(page, t("sources:fields.repository"))).toContainText(
    ARCHIVE
  );
  await expect(fact(page, t("sources:fields.callNumber"))).toHaveText("HB 1");
  await expect(fact(page, t("sources:fields.note"))).toHaveText(
    "Einband beschädigt."
  );
});

e2e("a source without a title cannot be saved", async (app) => {
  const page = await openEdit(app);
  await textbox(page, t("sources:fields.title")).fill("");
  await expect(button(page, t("common:actions.save"))).toBeDisabled();
});

e2e("a new archive is created while a source is edited", async (app) => {
  const page = await openEdit(app);
  await button(page, t("sources:repositories.new")).click();
  const creator = dialog(page, t("sources:repositories.new"));
  await textbox(creator, t("sources:repositories.fields.name")).fill(
    "Stadtarchiv Dresden"
  );
  await textbox(creator, t("sources:repositories.fields.address")).fill(
    "Elisabeth-Boer-Straße 1"
  );
  await textbox(creator, t("sources:repositories.fields.url")).fill(
    "https://example.org/archiv"
  );
  await button(creator, t("common:actions.create")).click();
  await expect(combobox(page, t("sources:fields.repository"))).toHaveText(
    "Stadtarchiv Dresden"
  );
  await button(page, t("common:actions.save")).click();

  await expect(pageTitle(page, BIBLE)).toBeVisible();
  await app.reopen();
  await expect(fact(page, t("sources:fields.repository"))).toContainText(
    "Stadtarchiv Dresden"
  );
});

e2e("an archive is renamed for all its sources", async (app) => {
  const page = await openEdit(app, BAPTISMS);
  await button(page, t("sources:repositories.edit")).click();
  const editor = dialog(page, t("sources:repositories.edit"));
  await textbox(editor, t("sources:repositories.fields.name")).fill(
    "Ephoralarchiv Lindenthal"
  );
  await button(editor, t("common:actions.save")).click();
  await expect(editor).toBeHidden();

  await app.goto("/sources");
  await expect(
    page.getByRole("listitem").filter({ hasText: "Ephoralarchiv Lindenthal" })
  ).toContainText("3");
  await expect(page.getByText(ARCHIVE)).toHaveCount(0);
});

e2e("an archive is deleted and its sources stay", async (app) => {
  const page = await openEdit(app, BAPTISMS);
  await button(page, t("sources:repositories.edit")).click();
  const editor = dialog(page, t("sources:repositories.edit"));
  await button(editor, t("common:actions.delete")).click();
  const question = byRole(
    page,
    "alertdialog",
    t("sources:repositories.delete.title", { name: ARCHIVE })
  );
  await expect(question).toContainText(
    t("sources:repositories.delete.description", { count: 3 })
  );
  await button(question, t("common:actions.delete")).click();
  await expect(combobox(page, t("sources:fields.repository"))).toHaveText(
    t("sources:fields.noRepository")
  );

  await app.goto("/sources");
  await expect(
    page.getByRole("link").filter({ hasText: BAPTISMS })
  ).toBeVisible();
  await expect(page.getByText(ARCHIVE)).toHaveCount(0);
});

e2e("a citation is added on the page of its source", async (app) => {
  const page = await openPage(app);
  await button(page, t("sources:citations.new")).click();
  const editor = dialog(page, t("persons:citationEditor.newTitle"));
  await expect(
    combobox(editor, t("persons:citationEditor.source"))
  ).toHaveValue(BIBLE);
  await textbox(editor, t("persons:citationEditor.page")).fill("Rückseite");
  await textbox(editor, t("persons:citationEditor.date")).fill("1791");
  await textbox(editor, t("persons:citationEditor.url")).fill(
    "https://example.org/bibel"
  );
  await textbox(editor, t("persons:citationEditor.note")).fill(
    "Schwer lesbar."
  );
  await button(editor, t("common:actions.create")).click();
  await expect(editor).toBeHidden();

  await app.reopen();
  await expect(pageTitle(page, BIBLE)).toBeVisible();
  await page.getByRole("button").filter({ hasText: "Rückseite" }).click();
  const reopened = dialog(page, t("persons:citationEditor.editTitle"));
  await expect(textbox(reopened, t("persons:citationEditor.note"))).toHaveValue(
    "Schwer lesbar."
  );
  await expect(textbox(reopened, t("persons:citationEditor.url"))).toHaveValue(
    "https://example.org/bibel"
  );
});

e2e("a citation is changed and loses one of its links", async (app) => {
  const page = await openPage(app);
  await page.getByRole("button").filter({ hasText: "Vorsatzblatt" }).click();
  const editor = dialog(page, t("persons:citationEditor.editTitle"));
  await textbox(editor, t("persons:citationEditor.page")).fill(
    "Vorsatzblatt, recto"
  );
  await choose(
    combobox(editor, t("persons:citationEditor.quality")),
    t("domain:quality.2")
  );
  await choose(
    combobox(editor, t("persons:citationEditor.transcriptionStatus")),
    t("domain:transcriptionStatus.verified")
  );
  await textbox(editor, t("persons:citationEditor.transcription")).fill(
    "Anno 1788 den 7. Julii"
  );
  await button(
    editor,
    t("persons:citationEditor.removeLink", { name: "Carl August Lindner" })
  ).click();
  await button(editor, t("common:actions.save")).click();
  await expect(editor).toBeHidden();

  await app.reopen();
  await expect(pageTitle(page, BIBLE)).toBeVisible();
  const row = page
    .getByRole("listitem")
    .filter({ hasText: "Vorsatzblatt, recto" });
  await expect(row.getByRole("link")).toHaveText([
    "August Wilhelm Lindner",
    "Friederike Wilhelmine Lindner",
  ]);
  await row.getByRole("button").click();
  await expect(
    combobox(editor, t("persons:citationEditor.quality"))
  ).toHaveText(t("domain:quality.2"));
  await expect(
    textbox(editor, t("persons:citationEditor.transcription"))
  ).toHaveValue("Anno 1788 den 7. Julii");
});

e2e("a citation is deleted", async (app) => {
  const page = await openPage(app);
  await page.getByRole("button").filter({ hasText: "Vorsatzblatt" }).click();
  const editor = dialog(page, t("persons:citationEditor.editTitle"));
  await button(editor, t("common:actions.delete")).click();
  await button(
    byRole(page, "alertdialog", t("persons:citationEditor.deleteTitle")),
    t("common:actions.delete")
  ).click();
  await expect(page.getByText(t("sources:citations.empty"))).toBeVisible();

  await app.reopen();
  await expect(page.getByText(t("sources:citations.empty"))).toBeVisible();
});

e2e("a note on a source is added", async (app) => {
  const page = await openEdit(app);
  const notes = region(page, t("registers:panels.notes"));
  await textbox(notes, t("persons:panels.notes.new")).fill(
    "Digitalisat anfragen."
  );
  await button(notes, t("persons:panels.notes.add")).click();
  await expect(textbox(notes, t("persons:panels.notes.body"))).toHaveValue(
    "Digitalisat anfragen."
  );

  await openEdit(app);
  await expect(textbox(notes, t("persons:panels.notes.body"))).toHaveValue(
    "Digitalisat anfragen."
  );
});

e2e(
  "a new source is created in an archive",
  { route: "/sources" },
  async (app) => {
    const { page } = app;
    await button(page, t("sources:new.action")).click();
    const creator = dialog(page, t("sources:new.title"));
    await textbox(creator, t("sources:fields.title")).fill(
      "Gerichtsbuch Lindenthal 1700–1750"
    );
    await choose(
      combobox(creator, t("sources:fields.type")),
      t("domain:sourceType.other")
    );
    await choose(combobox(creator, t("sources:fields.repository")), ARCHIVE);
    await button(creator, t("common:actions.create")).click();

    await expect(
      pageTitle(page, "Gerichtsbuch Lindenthal 1700–1750")
    ).toBeVisible();
    await app.reopen();
    await expect(
      pageTitle(page, "Gerichtsbuch Lindenthal 1700–1750")
    ).toBeVisible();
    await expect(fact(page, t("sources:fields.repository"))).toContainText(
      ARCHIVE
    );
  }
);

e2e("a source is deleted with its citations", async (app) => {
  const page = await openPage(app);
  await button(page, t("common:actions.more")).click();
  await byRole(page, "menuitem", t("registers:record.delete")).click();
  const question = byRole(
    page,
    "alertdialog",
    t("sources:delete.title", { title: BIBLE })
  );
  await expect(question).toContainText(
    t("sources:delete.description", { count: 1 })
  );
  await button(question, t("common:actions.delete")).click();
  await expect(pageTitle(page, BIBLE)).toBeHidden();

  await app.goto(sourceRoute(app));
  await expect(pageTitle(page, t("registers:record.missing"))).toBeVisible();
  await app.goto("/sources");
  await expect(
    page.getByText(t("sources:subtitle", { citations: 10, sources: 5 }))
  ).toBeVisible();
});
