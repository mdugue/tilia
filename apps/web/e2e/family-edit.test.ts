import type { Page } from "@playwright/test";

import type { App } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import {
  button,
  byRole,
  combobox,
  dialog,
  pageTitle,
  region,
  textbox,
} from "./harness/query";
import { choose, pickPerson } from "./harness/steps";
import { t } from "./harness/text";

const GOTTLIEB = "Johann Gottlieb Lindner";
const MARIA = "Maria Rosina Richter";
const AUGUST = "August Wilhelm Lindner";
const FRIEDERIKE = "Friederike Wilhelmine Lindner";
const FAMILY = `${GOTTLIEB} ∞ ${MARIA}`;

const familyRoute = (app: App): string =>
  `/families/${app.demo.familyId(GOTTLIEB, MARIA)}`;

const openEdit = async (app: App): Promise<Page> => {
  await app.goto(`${familyRoute(app)}/edit`);
  await expect(
    pageTitle(app.page, t("registers:record.editTitle", { name: FAMILY }))
  ).toBeVisible();
  return app.page;
};

/** Opens the family's read page anew: what it shows was stored. */
const reopenPage = async (app: App, title = FAMILY): Promise<Page> => {
  await app.goto(familyRoute(app));
  await expect(pageTitle(app.page, title)).toBeVisible();
  return app.page;
};

e2e("the kind of partnership is changed", async (app) => {
  const page = await openEdit(app);
  await choose(
    combobox(page, t("families:detail.type")),
    t("domain:familyType.partnership")
  );
  await expect(combobox(page, t("families:detail.type"))).toHaveText(
    t("domain:familyType.partnership")
  );

  await reopenPage(app);
  await expect(
    page.getByRole("paragraph").filter({ hasText: "17. Mai 1785" })
  ).toContainText(t("domain:familyType.partnership"));
});

e2e("the partners swap places", async (app) => {
  const page = await openEdit(app);
  await button(page, t("families:detail.swapPartners")).click();
  await expect(
    pageTitle(
      page,
      t("registers:record.editTitle", { name: `${MARIA} ∞ ${GOTTLIEB}` })
    )
  ).toBeVisible();
  await reopenPage(app, `${MARIA} ∞ ${GOTTLIEB}`);
});

e2e(
  "a partner is removed and the place filled with someone else",
  async (app) => {
    const page = await openEdit(app);
    const partners = region(page, t("families:detail.partners"));
    await button(
      partners,
      t("families:detail.partnerActions", { name: MARIA })
    ).click();
    await page
      .getByRole("menuitem", { exact: true, name: t("common:actions.remove") })
      .click();
    const question = byRole(
      page,
      "alertdialog",
      t("families:detail.removePartner.title", { name: MARIA })
    );
    await button(question, t("common:actions.remove")).click();
    await expect(
      partners.getByRole("link").filter({ hasText: MARIA })
    ).toHaveCount(0);

    await button(partners, t("families:detail.addPartner")).click();
    await byRole(page, "menuitem", t("families:link.existingPerson")).click();
    await pickPerson(
      page,
      t("families:link.title.partner"),
      "Schubert Henriette"
    );
    await expect(
      partners
        .getByRole("link")
        .filter({ hasText: "Henriette Amalie Schubert" })
    ).toBeVisible();

    await reopenPage(app, `${GOTTLIEB} ∞ Henriette Amalie Schubert`);
  }
);

e2e("a partner is replaced by another person", async (app) => {
  const page = await openEdit(app);
  await button(
    page,
    t("families:detail.partnerActions", { name: MARIA })
  ).click();
  await byRole(page, "menuitem", t("families:detail.replacePartner")).click();
  await pickPerson(
    page,
    t("families:detail.replacePartner"),
    "Schubert Henriette"
  );
  await expect(
    pageTitle(
      page,
      t("registers:record.editTitle", {
        name: `${GOTTLIEB} ∞ Henriette Amalie Schubert`,
      })
    )
  ).toBeVisible();
  await reopenPage(app, `${GOTTLIEB} ∞ Henriette Amalie Schubert`);
});

e2e("a family event is added with a new place", async (app) => {
  const page = await openEdit(app);
  await button(page, t("families:detail.addEvent")).click();
  await byRole(page, "menuitem", t("domain:eventType.engagement")).click();
  const editor = dialog(page, t("persons:eventEditor.newTitle"));
  await textbox(editor, t("domain:date.label")).fill("2.2.1785");
  await button(editor, t("persons:eventEditor.newPlace")).click();
  await textbox(editor, t("persons:eventEditor.newPlaceName")).fill(
    "Gasthof zur Linde"
  );
  await choose(
    combobox(editor, t("persons:eventEditor.newPlaceParent")),
    "Lindenthal",
    "Lindenthal"
  );
  await button(editor, t("common:actions.create")).click();
  await expect(editor).toBeHidden();

  await reopenPage(app);
  await expect(
    page
      .getByRole("listitem")
      .filter({ hasText: t("domain:eventType.engagement") })
  ).toContainText("Gasthof zur Linde");
  // Searched for: which branches of the place tree are open is not ours to say.
  await app.goto("/places");
  await byRole(page, "searchbox", t("places:search")).fill("Gasthof");
  await expect(
    page.getByRole("main").getByText("Gasthof zur Linde")
  ).toBeVisible();
});

e2e("a family event is changed and gets a witness", async (app) => {
  const page = await openEdit(app);
  await page.getByRole("button").filter({ hasText: "17.05.1785" }).click();
  const editor = dialog(page, t("persons:eventEditor.editTitle"));
  await textbox(editor, t("domain:date.label")).fill("18.5.1785");
  await textbox(editor, t("persons:eventEditor.description")).fill(
    "Haustrauung"
  );
  await textbox(editor, t("persons:eventEditor.participants.phrase")).fill(
    "Pfarrer Roth"
  );
  await button(editor, t("persons:eventEditor.participants.addPhrase")).click();
  await expect(editor.getByText("Pfarrer Roth")).toBeVisible();
  await button(editor, t("common:actions.save")).click();
  await expect(editor).toBeHidden();

  await app.reload();
  await openEdit(app);
  await page.getByRole("button").filter({ hasText: "18.05.1785" }).click();
  await expect(
    textbox(editor, t("persons:eventEditor.description"))
  ).toHaveValue("Haustrauung");
  await expect(editor.getByText("Pfarrer Roth")).toBeVisible();
});

e2e("a family event is deleted", async (app) => {
  const page = await openEdit(app);
  await page.getByRole("button").filter({ hasText: "17.05.1785" }).click();
  const editor = dialog(page, t("persons:eventEditor.editTitle"));
  await button(editor, t("common:actions.delete")).click();
  const question = byRole(
    page,
    "alertdialog",
    t("persons:eventEditor.deleteTitle")
  );
  await button(question, t("common:actions.delete")).click();
  await expect(page.getByText(t("families:detail.noEvents"))).toBeVisible();

  await reopenPage(app);
  await expect(page.getByText("17.05.1785")).toHaveCount(0);
});

e2e("children are reordered", async (app) => {
  const page = await openEdit(app);
  const children = region(page, t("families:detail.children")).getByRole(
    "listitem"
  );
  await expect(children.first()).toContainText(AUGUST);
  await button(page, t("families:detail.moveDown", { name: AUGUST })).click();
  await expect(children.first()).toContainText(FRIEDERIKE);

  await openEdit(app);
  await expect(children.first()).toContainText(FRIEDERIKE);
  await expect(children.last()).toContainText(AUGUST);
});

e2e("a child's relation to one parent is changed", async (app) => {
  const page = await openEdit(app);
  const relation = combobox(
    page,
    t("families:detail.relationTo", { child: AUGUST, parent: MARIA })
  );
  await choose(relation, t("domain:parentRelation.step"));
  await expect(relation).toHaveText(t("domain:parentRelation.step"));

  await app.goto(`/person/${app.demo.personId(AUGUST)}`);
  await expect(
    page.getByRole("complementary").getByRole("link").filter({ hasText: MARIA })
  ).toContainText(t("domain:parentRelation.step"));
});

e2e("a child is removed from the family and stays a person", async (app) => {
  const page = await openEdit(app);
  await button(
    page,
    t("families:detail.removeChild.label", { name: AUGUST })
  ).click();
  const question = byRole(
    page,
    "alertdialog",
    t("families:detail.removeChild.title", { name: AUGUST })
  );
  await button(question, t("common:actions.remove")).click();
  const children = region(page, t("families:detail.children"));
  await expect(
    children.getByRole("link").filter({ hasText: AUGUST })
  ).toHaveCount(0);

  await reopenPage(app);
  await expect(
    page.getByRole("main").getByRole("link").filter({ hasText: AUGUST })
  ).toHaveCount(0);
  await app.goto(`/person/${app.demo.personId(AUGUST)}`);
  await expect(pageTitle(page, AUGUST)).toBeVisible();
});

e2e("an existing person is added as a child", async (app) => {
  const page = await openEdit(app);
  const children = region(page, t("families:detail.children"));
  await button(children, t("families:detail.addChild")).click();
  await byRole(page, "menuitem", t("families:link.existingPerson")).click();
  await pickPerson(page, t("families:link.title.child"), "Sommer Michael");
  await expect(
    children.getByRole("link").filter({ hasText: "Michael Sommer" })
  ).toBeVisible();

  await reopenPage(app);
  await expect(
    page
      .getByRole("complementary")
      .getByRole("link")
      .filter({ hasText: "Michael Sommer" })
  ).toBeVisible();
});

e2e("a new person is added as a child", async (app) => {
  const page = await openEdit(app);
  await button(
    region(page, t("families:detail.children")),
    t("families:detail.addChild")
  ).click();
  await byRole(page, "menuitem", t("families:link.newPerson")).click();
  await expect(pageTitle(page, t("persons:edit.newTitle"))).toBeVisible();
  await textbox(page, t("persons:name.given")).fill("Ernst");
  await textbox(page, t("persons:name.surname")).fill("Lindner");
  await button(page, t("persons:edit.save")).click();
  await expect(
    pageTitle(page, t("registers:record.editTitle", { name: FAMILY }))
  ).toBeVisible();

  await reopenPage(app);
  await expect(
    page
      .getByRole("complementary")
      .getByRole("link")
      .filter({ hasText: "Ernst Lindner" })
  ).toBeVisible();
});

e2e("a note on a family is added", async (app) => {
  const page = await openEdit(app);
  const notes = region(page, t("registers:panels.notes"));
  await textbox(notes, t("persons:panels.notes.new")).fill(
    "Dispens im Kirchenbuch suchen."
  );
  await button(notes, t("persons:panels.notes.add")).click();
  await expect(textbox(notes, t("persons:panels.notes.new"))).toHaveValue("");

  await reopenPage(app);
  await expect(page.getByText("Dispens im Kirchenbuch suchen.")).toBeVisible();
});

// The reported bug: a note that was typed but not added used to be lost.
e2e(
  "a note typed on a family is kept when the page is left with Done",
  async (app) => {
    const page = await openEdit(app);
    const notes = region(page, t("registers:panels.notes"));
    await textbox(notes, t("persons:panels.notes.new")).fill(
      "Noch nicht hinzugefügt."
    );
    await button(page, t("registers:record.done")).click();
    await expect(pageTitle(page, FAMILY)).toBeVisible();

    await reopenPage(app);
    await expect(page.getByText("Noch nicht hinzugefügt.")).toBeVisible();
  }
);

e2e("a note on a family is rewritten", async (app) => {
  const page = await openEdit(app);
  const notes = region(page, t("registers:panels.notes"));
  await textbox(notes, t("persons:panels.notes.body")).fill(
    "Cousin und Cousine, Dispens nötig."
  );
  await button(page, t("registers:record.done")).click();
  await expect(pageTitle(page, FAMILY)).toBeVisible();

  await reopenPage(app);
  await expect(
    page.getByText("Cousin und Cousine, Dispens nötig.")
  ).toBeVisible();
});

e2e("a note on a family is deleted", async (app) => {
  const page = await openEdit(app);
  const notes = region(page, t("registers:panels.notes"));
  await button(notes, t("persons:panels.notes.delete")).click();
  const question = byRole(
    page,
    "alertdialog",
    t("persons:panels.notes.deleteTitle")
  );
  await button(question, t("common:actions.delete")).click();
  await expect(textbox(notes, t("persons:panels.notes.body"))).toHaveCount(0);

  await reopenPage(app);
  await expect(page.getByText("Ahnenschwund")).toHaveCount(0);
});

e2e("a citation with a new source is attached to a family", async (app) => {
  const page = await openEdit(app);
  await button(
    region(page, t("registers:panels.citations")),
    t("persons:panels.citations.add")
  ).click();
  const editor = dialog(page, t("persons:citationEditor.newTitle"));
  await button(editor, t("persons:citationEditor.newSource")).click();
  await textbox(editor, t("persons:citationEditor.newSourceTitle")).fill(
    "Traubuch Lindenthal 1785"
  );
  await textbox(editor, t("persons:citationEditor.page")).fill("S. 12, Nr. 3");
  await choose(
    combobox(editor, t("persons:citationEditor.quality")),
    t("domain:quality.3")
  );
  await textbox(editor, t("persons:citationEditor.transcription")).fill(
    "Copuliret den 17. May"
  );
  await button(editor, t("common:actions.create")).click();
  await expect(editor).toBeHidden();

  await openEdit(app);
  await expect(
    region(page, t("registers:panels.citations"))
      .getByRole("button")
      .filter({ hasText: "Traubuch Lindenthal 1785" })
  ).toContainText("S. 12, Nr. 3");
  await app.goto("/sources");
  await expect(page.getByText("Traubuch Lindenthal 1785")).toBeVisible();
});

e2e("a citation is detached from a family again", async (app) => {
  const page = await openEdit(app);
  const citations = region(page, t("registers:panels.citations"));
  await button(citations, t("persons:panels.citations.add")).click();
  const editor = dialog(page, t("persons:citationEditor.newTitle"));
  await choose(
    combobox(editor, t("persons:citationEditor.source")),
    "Familienbibel Lindner",
    "Familienbibel"
  );
  await button(editor, t("common:actions.create")).click();
  await expect(editor).toBeHidden();
  // Stored first: an empty list at the end is then the detaching, not the start.
  await app.reopen();
  await button(
    citations,
    t("persons:panels.citations.unlink", { name: "Familienbibel Lindner" })
  ).click();
  await expect(
    citations.getByText(t("persons:panels.citations.empty"))
  ).toBeVisible();

  await app.reopen();
  await expect(
    citations.getByText(t("persons:panels.citations.empty"))
  ).toBeVisible();
});

e2e(
  "a new family is created from two existing persons",
  { route: "/families" },
  async (app) => {
    const { page } = app;
    await button(page, t("families:new.action")).click();
    const creator = dialog(page, t("families:new.title"));
    await button(creator, t("families:new.partner1")).click();
    await pickPerson(page, t("families:new.partner1"), "Wolf Sabine");
    await button(creator, t("families:new.partner2")).click();
    await pickPerson(page, t("families:new.partner2"), "Sommer Michael");
    await button(creator, t("common:actions.create")).click();

    await expect(pageTitle(page, "Sabine Wolf ∞ Michael Sommer")).toBeVisible();
    await app.reopen();
    await expect(pageTitle(page, "Sabine Wolf ∞ Michael Sommer")).toBeVisible();
    await app.goto("/families");
    await expect(
      page.getByRole("status").filter({ hasText: /\d/u })
    ).toHaveText(t("registers:table.count", { count: 15 }));
  }
);

e2e("a family is deleted and its members stay", async (app) => {
  const { page } = app;
  await app.goto(familyRoute(app));
  await button(page, t("common:actions.more")).click();
  await byRole(page, "menuitem", t("registers:record.delete")).click();
  const question = byRole(
    page,
    "alertdialog",
    t("families:detail.delete.title")
  );
  await button(question, t("common:actions.delete")).click();
  await expect(pageTitle(page, t("families:title"))).toBeVisible();

  await app.goto(familyRoute(app));
  await expect(pageTitle(page, t("registers:record.missing"))).toBeVisible();
  await app.goto(`/person/${app.demo.personId(AUGUST)}`);
  await expect(pageTitle(page, AUGUST)).toBeVisible();
  await expect(
    page.getByRole("link").filter({ hasText: GOTTLIEB })
  ).toHaveCount(0);
});
