import type { Page } from "@playwright/test";

import type { App } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import {
  button,
  byRole,
  byRoleStarting,
  combobox,
  pageTitle,
  region,
  textbox,
} from "./harness/query";
import { choose } from "./harness/steps";
import { t } from "./harness/text";

const WALTER = "Walter Hermann Lindner";

const openEdit = async (app: App, fullName = WALTER): Promise<Page> => {
  await app.goto(`/person/${app.demo.personId(fullName)}/edit`);
  await expect(
    pageTitle(app.page, t("persons:edit.title", { name: fullName }))
  ).toBeVisible();
  return app.page;
};

const saveButton = (page: Page) => button(page, t("persons:edit.save"));

e2e("a changed name is saved and shown on the profile", async (app) => {
  const page = await openEdit(app);
  await expect(saveButton(page)).toBeDisabled();

  await textbox(page, t("persons:name.given")).fill("Walther");
  await textbox(page, t("persons:name.surname")).fill("Lindtner");
  await expect(page.getByText(t("registers:record.unsaved"))).toBeVisible();
  await saveButton(page).click();

  await expect(pageTitle(page, "Walther Lindtner")).toBeVisible();
  await app.reload();
  await expect(pageTitle(page, "Walther Lindtner")).toBeVisible();
});

e2e("the call name is picked among the given names", async (app) => {
  const page = await openEdit(app);
  const hermann = button(page, "Hermann");
  await expect(hermann).toHaveAttribute("aria-pressed", "false");
  await hermann.click();
  await saveButton(page).click();
  await expect(pageTitle(page, WALTER)).toBeVisible();

  await openEdit(app);
  await expect(hermann).toHaveAttribute("aria-pressed", "true");
  await expect(button(page, "Walter")).toHaveAttribute("aria-pressed", "false");
});

e2e("title and name suffix become part of the name", async (app) => {
  const page = await openEdit(app);
  await button(page, t("persons:edit.name.moreParts")).click();
  await textbox(page, t("persons:name.prefix")).fill("Dr.");
  await textbox(page, t("persons:name.suffix")).fill("jun.");
  await textbox(page, t("persons:name.nickname")).fill("Walli");
  await saveButton(page).click();

  await expect(pageTitle(page, `Dr. ${WALTER} jun.`)).toBeVisible();
  await app.reopen();
  await expect(pageTitle(page, `Dr. ${WALTER} jun.`)).toBeVisible();
});

e2e("a further name is added and can become the main name", async (app) => {
  const page = await openEdit(app);
  await button(page, t("persons:edit.name.add")).click();
  const names = region(page, t("persons:edit.name.title"));
  await textbox(names, t("persons:name.given")).last().fill("Gauthier");
  await textbox(names, t("persons:name.surname")).last().fill("Tilleul");
  await saveButton(page).click();
  await expect(pageTitle(page, WALTER)).toBeVisible();
  await expect(page.getByText("Gauthier Tilleul")).toBeVisible();

  await openEdit(app);
  await button(
    page,
    t("persons:edit.name.makePrimary", { name: "Gauthier Tilleul" })
  ).click();
  await saveButton(page).click();
  await expect(pageTitle(page, "Gauthier Tilleul")).toBeVisible();
  await app.reopen();
  await expect(pageTitle(page, "Gauthier Tilleul")).toBeVisible();
  await expect(page.getByText(WALTER)).toBeVisible();
});

e2e("sex, living status and privacy are saved", async (app) => {
  const page = await openEdit(app);
  const sex = byRole(page, "radiogroup", t("persons:sex"));
  const living = byRole(page, "radiogroup", t("persons:basics.living.label"));
  const isPrivate = byRoleStarting(page, "switch", t("persons:basics.private"));
  await byRole(sex, "radio", t("domain:sex.X")).click();
  await byRole(living, "radio", t("persons:basics.living.unknown")).click();
  await isPrivate.click();
  await saveButton(page).click();
  await expect(pageTitle(page, WALTER)).toBeVisible();

  await openEdit(app);
  await expect(byRole(sex, "radio", t("domain:sex.X"))).toBeChecked();
  await expect(
    byRole(living, "radio", t("persons:basics.living.unknown"))
  ).toBeChecked();
  await expect(isPrivate).toBeChecked();
});

e2e("birth date and place are changed, the death is removed", async (app) => {
  const page = await openEdit(app);
  const birth = page.getByRole("group", {
    exact: true,
    name: t("domain:eventType.birth"),
  });
  const death = page.getByRole("group", {
    exact: true,
    name: t("domain:eventType.death"),
  });
  await textbox(birth, t("domain:date.label")).fill("um 1880");
  await choose(
    combobox(birth, t("persons:eventEditor.place")),
    "Leipzig",
    "Leip"
  );
  await button(
    death,
    t("persons:edit.vitals.clear", { event: t("domain:eventType.death") })
  ).click();
  await expect(
    page.getByText(
      t("persons:edit.vitals.removed", { event: t("domain:eventType.death") })
    )
  ).toBeVisible();
  await saveButton(page).click();

  await expect(pageTitle(page, WALTER)).toBeVisible();
  await app.reopen();
  const facts = page.getByRole("definition");
  await expect(facts.filter({ hasText: "um 1880" })).toContainText("Leipzig");
  await expect(
    page.getByRole("term").filter({ hasText: t("domain:eventType.death") })
  ).toHaveCount(0);
});

e2e("a cleared death can be brought back before saving", async (app) => {
  const page = await openEdit(app);
  const death = page.getByRole("group", {
    exact: true,
    name: t("domain:eventType.death"),
  });
  await button(
    death,
    t("persons:edit.vitals.clear", { event: t("domain:eventType.death") })
  ).click();
  await button(page, t("persons:edit.restore")).click();
  await expect(textbox(death, t("domain:date.label"))).toHaveValue("März 1916");
  await expect(saveButton(page)).toBeDisabled();
});

e2e("a death before the birth is pointed out", async (app) => {
  const page = await openEdit(app);
  const death = page.getByRole("group", {
    exact: true,
    name: t("domain:eventType.death"),
  });
  await textbox(death, t("domain:date.label")).fill("1870");
  await expect(
    page.getByText(t("persons:edit.vitals.deathBeforeBirth"))
  ).toBeVisible();
});

e2e("description and cause of death are saved", async (app) => {
  const page = await openEdit(app);
  const death = page.getByRole("group", {
    exact: true,
    name: t("domain:eventType.death"),
  });
  await button(
    death,
    t("persons:edit.vitals.details", { event: t("domain:eventType.death") })
  ).click();
  await textbox(death, t("persons:eventEditor.cause.death")).fill(
    "Granatsplitter"
  );
  await textbox(death, t("persons:eventEditor.description")).fill(
    "Gefallen bei Douaumont"
  );
  await saveButton(page).click();
  await expect(pageTitle(page, WALTER)).toBeVisible();

  await openEdit(app);
  await expect(
    textbox(death, t("persons:eventEditor.cause.death"))
  ).toHaveValue("Granatsplitter");
  await expect(
    textbox(death, t("persons:eventEditor.description"))
  ).toHaveValue("Gefallen bei Douaumont");
});

e2e("a suggested event is added with date, place and value", async (app) => {
  const page = await openEdit(app);
  const events = region(page, t("persons:edit.events.title"));
  await button(events, t("domain:eventType.residence")).click();
  const residence = events.getByRole("group", {
    exact: true,
    name: t("domain:eventType.residence"),
  });
  await textbox(residence, t("domain:date.label")).fill("1905");
  await choose(
    combobox(residence, t("persons:eventEditor.place")),
    "Hamburg",
    "Hamb"
  );
  await textbox(residence, t("persons:eventEditor.value.residence")).fill(
    "Deichstraße 4"
  );
  await saveButton(page).click();

  await expect(pageTitle(page, WALTER)).toBeVisible();
  await app.reopen();
  const timeline = page.getByRole("list", {
    exact: true,
    name: t("persons:timeline.title"),
  });
  await expect(
    timeline
      .getByRole("button")
      .filter({ hasText: t("domain:eventType.residence") })
  ).toContainText("Deichstraße 4");
});

e2e("an own event needs a name and is saved under it", async (app) => {
  const page = await openEdit(app);
  const events = region(page, t("persons:edit.events.title"));
  await button(events, t("persons:edit.events.custom")).click();
  await expect(
    events.getByText(t("persons:edit.events.labelMissing"))
  ).toBeVisible();
  await textbox(events, t("persons:eventEditor.customLabel")).fill(
    "Meisterprüfung"
  );
  const own = events.getByRole("group", {
    exact: true,
    name: "Meisterprüfung",
  });
  await textbox(own, t("domain:date.label")).fill("12.3.1902");
  await saveButton(page).click();

  await expect(pageTitle(page, WALTER)).toBeVisible();
  await app.reopen();
  await expect(
    page
      .getByRole("list", { exact: true, name: t("persons:timeline.title") })
      .getByRole("button")
      .filter({ hasText: "Meisterprüfung" })
  ).toContainText("12.03.1902");
});

e2e("an event is removed, or kept after all", async (app) => {
  const page = await openEdit(app);
  const events = region(page, t("persons:edit.events.title"));
  const occupation = t("domain:eventType.occupation");
  const military = t("domain:eventType.military");
  await button(
    events,
    t("persons:edit.events.remove", { event: occupation })
  ).click();
  await button(
    events,
    t("persons:edit.events.remove", { event: military })
  ).click();
  await button(
    events,
    t("persons:edit.events.restore", { event: military })
  ).click();
  await saveButton(page).click();

  await expect(pageTitle(page, WALTER)).toBeVisible();
  await app.reopen();
  await expect(
    page.getByRole("button").filter({ hasText: "Infanterie-Regiment 102" })
  ).toBeVisible();
  await expect(page.getByText("Schriftsetzer")).toHaveCount(0);
});

e2e("the kind of an event is changed", async (app) => {
  const page = await openEdit(app);
  const events = region(page, t("persons:edit.events.title"));
  const occupation = events.getByRole("group", {
    exact: true,
    name: t("domain:eventType.occupation"),
  });
  await choose(
    combobox(occupation, t("persons:eventEditor.type")),
    t("domain:eventType.education")
  );
  await saveButton(page).click();

  await expect(pageTitle(page, WALTER)).toBeVisible();
  await app.reopen();
  await expect(
    page.getByRole("button").filter({ hasText: "Schriftsetzer" })
  ).toContainText(t("domain:eventType.education"));
});

e2e("notes are added, rewritten and removed with the page", async (app) => {
  const page = await openEdit(app, "Johann Christoph Lindner");
  const notes = region(page, t("persons:edit.notes.title"));
  const existing = textbox(notes, t("persons:panels.notes.body"));
  await existing.fill("Zuerst in Lindenthal genannt.");
  await button(notes, t("persons:panels.notes.add")).click();
  await textbox(notes, t("persons:panels.notes.body"))
    .last()
    .fill("Taufpaten noch prüfen.");
  await saveButton(page).click();

  await expect(pageTitle(page, "Johann Christoph Lindner")).toBeVisible();
  await app.reopen();
  await byRoleStarting(page, "tab", t("persons:panels.tab.notes")).click();
  await expect(page.getByText("Zuerst in Lindenthal genannt.")).toBeVisible();
  await expect(page.getByText("Taufpaten noch prüfen.")).toBeVisible();

  await openEdit(app, "Johann Christoph Lindner");
  await button(notes, t("persons:edit.notes.remove")).first().click();
  await expect(notes.getByText(t("persons:edit.notes.staged"))).toBeVisible();
  await saveButton(page).click();
  await expect(pageTitle(page, "Johann Christoph Lindner")).toBeVisible();
  await app.reopen();
  await byRoleStarting(page, "tab", t("persons:panels.tab.notes")).click();
  await expect(page.getByText("Taufpaten noch prüfen.")).toBeVisible();
  await expect(page.getByText("Zuerst in Lindenthal genannt.")).toHaveCount(0);
});

e2e("the relation to a parent is changed", async (app) => {
  const page = await openEdit(app);
  const relation = combobox(
    page,
    t("persons:family.relationTo", { name: "Hermann Otto Lindner" })
  );
  await choose(relation, t("domain:parentRelation.adopted"));
  await saveButton(page).click();

  await expect(pageTitle(page, WALTER)).toBeVisible();
  await app.reopen();
  await expect(
    page.getByRole("link").filter({ hasText: "Hermann Otto Lindner" })
  ).toContainText(t("domain:parentRelation.adopted"));
});

e2e("a person is taken out of the parents' family", async (app) => {
  const page = await openEdit(app);
  const family = region(page, t("persons:edit.family.title"));
  await family.getByRole("button", { name: /^Als Kind von/u }).click();
  await expect(family.getByText(t("persons:edit.family.staged"))).toBeVisible();
  await saveButton(page).click();

  await expect(pageTitle(page, WALTER)).toBeVisible();
  await app.reopen();
  await expect(pageTitle(page, WALTER)).toBeVisible();
  await expect(
    page.getByRole("link").filter({ hasText: "Hermann Otto Lindner" })
  ).toHaveCount(0);
});

e2e("cancel asks before changes are dropped, and drops them", async (app) => {
  const page = await openEdit(app);
  await textbox(page, t("persons:name.surname")).fill("Verworfen");
  await button(page, t("common:actions.cancel")).click();
  const question = byRole(
    page,
    "alertdialog",
    t("registers:record.discard.title")
  );
  await button(question, t("common:actions.cancel")).click();
  await expect(textbox(page, t("persons:name.surname"))).toHaveValue(
    "Verworfen"
  );

  await page.keyboard.press("Escape");
  await button(question, t("registers:record.discard.confirm")).click();
  await expect(pageTitle(page, WALTER)).toBeVisible();
  await app.reopen();
  await expect(pageTitle(page, WALTER)).toBeVisible();
});

e2e("a link away from unsaved changes asks first", async (app) => {
  const page = await openEdit(app);
  await textbox(page, t("persons:name.surname")).fill("Verworfen");
  await page
    .getByRole("link", { exact: true, name: t("shell:nav.places") })
    .click();
  const question = byRole(
    page,
    "alertdialog",
    t("registers:record.discard.title")
  );
  await button(question, t("common:actions.cancel")).click();
  await expect(
    pageTitle(page, t("persons:edit.title", { name: WALTER }))
  ).toBeVisible();

  await page
    .getByRole("link", { exact: true, name: t("shell:nav.places") })
    .click();
  await button(question, t("registers:record.discard.confirm")).click();
  await expect(pageTitle(page, t("places:title"))).toBeVisible();
});

e2e(
  "the keyboard saves with Ctrl+S and opens the editor with E",
  async (app) => {
    const { page } = app;
    await app.goto(`/person/${app.demo.personId(WALTER)}`);
    await expect(pageTitle(page, WALTER)).toBeVisible();
    await page.keyboard.press("e");
    await textbox(page, t("persons:name.surname")).fill("Lindener");
    await page.keyboard.press("ControlOrMeta+s");

    await expect(pageTitle(page, "Walter Hermann Lindener")).toBeVisible();
    await app.reopen();
    await expect(pageTitle(page, "Walter Hermann Lindener")).toBeVisible();
  }
);
