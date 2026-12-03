import type { Page } from "@playwright/test";

import type { App } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import {
  button,
  byRole,
  combobox,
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
  choose,
  createPerson,
  openEditPage,
  openRoute,
  pickPerson,
  saveRecord,
} from "./harness/steps";
import { t } from "./harness/text";

const GOTTLIEB = "Johann Gottlieb Lindner";
const MARIA = "Maria Rosina Richter";
const AUGUST = "August Wilhelm Lindner";
const FRIEDERIKE = "Friederike Wilhelmine Lindner";
const FAMILY = `${GOTTLIEB} ∞ ${MARIA}`;

const familyRoute = (app: App): string =>
  `/families/${app.demo.familyId(GOTTLIEB, MARIA)}`;

const openEdit = async (app: App): Promise<Page> =>
  await openEditPage(app, familyRoute(app), FAMILY);

/** Opens the family's read page anew: what it shows was stored. */
const reopenPage = async (app: App, title = FAMILY): Promise<Page> =>
  await openRoute(app, familyRoute(app), title);

const children = (page: Page) => region(page, t("families:detail.children"));
const sharedTime = (page: Page) => region(page, t("families:page.story.title"));
const removeFromFamily = (page: Page, name: string) =>
  button(page, t("families:detail.removeChild.label", { name }));

e2e("the kind of partnership is changed", async (app) => {
  const page = await openEdit(app);
  await choose(
    combobox(page, t("families:detail.type")),
    t("domain:familyType.partnership")
  );
  await expect(
    page.getByText(t("registers:record.changes", { count: 1 }))
  ).toBeVisible();
  await saveRecord(page, FAMILY);

  await app.reopen();
  await expect(
    page.getByRole("paragraph").filter({ hasText: "17. Mai 1785" })
  ).toContainText(t("domain:familyType.partnership"));
});

e2e("the partners swap places", async (app) => {
  const page = await openEdit(app);
  await button(page, t("families:detail.swapPartners")).click();
  await saveRecord(page, `${MARIA} ∞ ${GOTTLIEB}`);
  await app.reopen();
  await expect(pageTitle(page, `${MARIA} ∞ ${GOTTLIEB}`)).toBeVisible();
});

e2e(
  "a partner is removed and the place filled with someone else",
  async (app) => {
    const page = await openEdit(app);
    await removeFromFamily(page, MARIA).click();
    await expect(
      pageTitle(page, `${GOTTLIEB} ∞ ${t("families:unknownPartner")}`)
    ).toBeVisible();
    await button(page, t("families:link.title.partner")).click();
    await pickPerson(
      page,
      t("families:link.title.partner"),
      "Schubert, Henriette Amalie"
    );
    await saveRecord(page, `${GOTTLIEB} ∞ Henriette Amalie Schubert`);

    await app.reopen();
    await expect(
      pageTitle(page, `${GOTTLIEB} ∞ Henriette Amalie Schubert`)
    ).toBeVisible();
    await expect(linkStarting(page.getByRole("main"), MARIA)).toHaveCount(0);
  }
);

e2e("a removed partner can be brought back before saving", async (app) => {
  const page = await openEdit(app);
  await removeFromFamily(page, MARIA).click();
  await button(page, t("persons:edit.family.restore", { name: MARIA })).click();
  await expect(pageTitle(page, FAMILY)).toBeVisible();
  await expect(page.getByText(t("registers:record.noChanges"))).toBeVisible();
});

e2e("a family event is added with date and place", async (app) => {
  const page = await openEdit(app);
  const time = sharedTime(page);
  await button(time, t("families:detail.addEvent")).click();
  await menuItem(page, t("domain:eventType.engagement")).click();
  const engagement = byRole(time, "listitem", t("domain:eventType.engagement"));
  await textbox(engagement, t("domain:date.label")).fill("2.2.1785");
  await choose(
    combobox(engagement, t("persons:eventEditor.place")),
    "Lindenthal",
    "Lindenthal"
  );
  await saveRecord(page, FAMILY);

  await app.reopen();
  await expect(
    time
      .getByRole("listitem")
      .filter({ hasText: t("domain:eventType.engagement") })
  ).toContainText("2. Februar 1785");
  await expect(
    time
      .getByRole("listitem")
      .filter({ hasText: t("domain:eventType.engagement") })
  ).toContainText("Lindenthal");
});

e2e("a family event is changed and gets a witness", async (app) => {
  const page = await openEdit(app);
  const marriage = byRole(
    sharedTime(page),
    "listitem",
    t("domain:eventType.marriage")
  );
  await textbox(marriage, t("domain:date.label")).fill("18.5.1785");
  await button(
    marriage,
    t("persons:edit.events.details", {
      event: t("domain:eventType.marriage"),
    })
  ).click();
  await textbox(marriage, t("persons:eventEditor.description")).fill(
    "Haustrauung"
  );
  // People and citations of an event are entered once its fields are stored.
  await expect(
    button(marriage, t("persons:edit.events.participants"))
  ).toBeDisabled();
  await saveRecord(page, FAMILY);

  await openEdit(app);
  await button(
    marriage,
    t("persons:edit.events.details", {
      event: t("domain:eventType.marriage"),
    })
  ).click();
  await expect(
    textbox(marriage, t("persons:eventEditor.description"))
  ).toHaveValue("Haustrauung");
  await button(marriage, t("persons:edit.events.participants")).click();
  const editor = dialog(page, t("persons:eventEditor.editTitle"));
  await textbox(editor, t("persons:eventEditor.participants.phrase")).fill(
    "Pfarrer Roth"
  );
  await button(editor, t("persons:eventEditor.participants.addPhrase")).click();
  await expect(editor.getByText("Pfarrer Roth")).toBeVisible();
  await button(editor, t("common:actions.apply")).click();
  await expect(editor).toBeHidden();
  await saveRecord(page, FAMILY);

  await app.reload();
  await expect(pageTitle(page, FAMILY)).toBeVisible();
  await expect(
    sharedTime(page).getByRole("listitem").filter({ hasText: "18. Mai 1785" })
  ).toContainText(t("domain:eventType.marriage"));
});

e2e("a row that was typed in keeps what its dialog writes", async (app) => {
  const page = await openEdit(app);
  const marriage = byRole(
    sharedTime(page),
    "listitem",
    t("domain:eventType.marriage")
  );
  const details = button(
    marriage,
    t("persons:edit.events.details", {
      event: t("domain:eventType.marriage"),
    })
  );
  await details.click();
  // Typed and taken back: the row reads as it is stored, so its dialog opens.
  const description = textbox(marriage, t("persons:eventEditor.description"));
  const before = await description.inputValue();
  await description.fill("Haustrauung");
  await description.fill(before);
  await button(marriage, t("persons:edit.events.participants")).click();
  const editor = dialog(page, t("persons:eventEditor.editTitle"));
  await textbox(editor, t("persons:eventEditor.description")).fill(
    "Trauung im Pfarrhaus"
  );
  await button(editor, t("common:actions.apply")).click();
  await expect(editor).toBeHidden();
  await expect(description).toHaveValue("Trauung im Pfarrhaus");
  await saveRecord(page, FAMILY);

  await openEdit(app);
  await details.click();
  await expect(description).toHaveValue("Trauung im Pfarrhaus");
});

e2e("a family event is removed, or kept after all", async (app) => {
  const page = await openEdit(app);
  const time = sharedTime(page);
  const remove = button(
    time,
    t("persons:edit.events.remove", { event: t("domain:eventType.marriage") })
  );
  await remove.click();
  await button(time, t("registers:record.restore")).click();
  await expect(page.getByText(t("registers:record.noChanges"))).toBeVisible();
  await remove.click();
  await saveRecord(page, FAMILY);

  await app.reopen();
  await expect(time.getByText("7. Juli 1788")).toBeVisible();
  await expect(page.getByText("17. Mai 1785")).toHaveCount(0);
});

e2e("children are reordered", async (app) => {
  const page = await openEdit(app);
  const rows = children(page).getByRole("listitem");
  await expect(rows).toContainText([AUGUST, FRIEDERIKE]);
  await button(page, t("families:detail.moveDown", { name: AUGUST })).click();
  await expect(rows).toContainText([FRIEDERIKE, AUGUST]);
  await saveRecord(page, FAMILY);

  await app.reopen();
  await expect(rows).toContainText([FRIEDERIKE, AUGUST]);
});

e2e("a child's relation to one parent is changed", async (app) => {
  const page = await openEdit(app);
  const relation = combobox(
    page,
    t("families:detail.relationTo", { child: AUGUST, parent: MARIA })
  );
  await choose(relation, t("domain:parentRelation.step"));
  await expect(relation).toHaveText(t("domain:parentRelation.step"));
  await saveRecord(page, FAMILY);

  await app.reopen();
  await expect(
    children(page).getByRole("listitem").filter({ hasText: AUGUST })
  ).toContainText(t("domain:parentRelation.step"));
});

e2e("a child is removed from the family and stays a person", async (app) => {
  const page = await openEdit(app);
  await removeFromFamily(page, AUGUST).click();
  await saveRecord(page, FAMILY);

  await app.reopen();
  await expect(linkStarting(children(page), FRIEDERIKE)).toBeVisible();
  await expect(linkStarting(page.getByRole("main"), AUGUST)).toHaveCount(0);
  await app.goto(`/person/${app.demo.personId(AUGUST)}`);
  await expect(pageTitle(page, AUGUST)).toBeVisible();
});

e2e("an existing person is added as a child", async (app) => {
  const page = await openEdit(app);
  await button(children(page), t("families:detail.addChild")).click();
  await pickPerson(page, t("families:link.title.child"), "Sommer, Michael");
  await expect(linkStarting(children(page), "Michael Sommer")).toBeVisible();
  await saveRecord(page, FAMILY);

  await app.reopen();
  await expect(linkStarting(children(page), "Michael Sommer")).toBeVisible();
});

e2e("a new person is added as a child by typing a name", async (app) => {
  const page = await openEdit(app);
  await button(children(page), t("families:detail.addChild")).click();
  await createPerson(page, t("families:link.title.child"), "Ernst Lindner");
  await expect(linkStarting(children(page), "Ernst Lindner")).toBeVisible();
  await saveRecord(page, FAMILY);

  await app.reopen();
  await expect(linkStarting(children(page), "Ernst Lindner")).toBeVisible();
  await openRoute(app, "/persons", t("registers:persons.title"));
  await expect(
    status(page, t("registers:persons.count", { shown: 35, total: 35 }))
  ).toBeVisible();
});

e2e("a note on a family is added", async (app) => {
  const page = await openEdit(app);
  const notes = region(page, t("registers:panels.notes"));
  await textbox(notes, t("persons:panels.notes.new")).fill(
    "Dispens im Kirchenbuch suchen."
  );
  await saveRecord(page, FAMILY);

  await app.reopen();
  await expect(page.getByText("Dispens im Kirchenbuch suchen.")).toBeVisible();
});

e2e("a note on a family is rewritten", async (app) => {
  const page = await openEdit(app);
  const notes = region(page, t("registers:panels.notes"));
  await textbox(notes, t("persons:panels.notes.body")).fill(
    "Cousin und Cousine, Dispens nötig."
  );
  await saveRecord(page, FAMILY);

  await app.reopen();
  await expect(
    page.getByText("Cousin und Cousine, Dispens nötig.")
  ).toBeVisible();
});

e2e("a note on a family is removed", async (app) => {
  const page = await openEdit(app);
  const notes = region(page, t("registers:panels.notes"));
  await button(notes, t("persons:panels.notes.delete")).click();
  await expect(textbox(notes, t("persons:panels.notes.body"))).toHaveCount(0);
  await saveRecord(page, FAMILY);

  await app.reopen();
  await expect(children(page)).toBeVisible();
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
  await button(editor, t("common:actions.apply")).click();
  await expect(editor).toBeHidden();
  await saveRecord(page, FAMILY);

  await app.reopen();
  await expect(
    region(page, t("registers:panels.citations")).getByText(
      "Traubuch Lindenthal 1785"
    )
  ).toBeVisible();
  await expect(
    region(page, t("registers:panels.citations")).getByText("S. 12, Nr. 3")
  ).toBeVisible();
  await openRoute(app, "/sources", t("shell:nav.sources"));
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
  await button(editor, t("common:actions.apply")).click();
  await expect(editor).toBeHidden();
  await saveRecord(page, FAMILY);
  // Stored first: an empty list at the end is then the detaching, not the start.
  await app.reopen();
  await expect(citations.getByText("Familienbibel Lindner")).toBeVisible();

  await openEdit(app);
  await button(
    citations,
    t("persons:panels.citations.unlink", { name: "Familienbibel Lindner" })
  ).click();
  await saveRecord(page, FAMILY);
  await app.reopen();
  await expect(children(page)).toBeVisible();
  await expect(page.getByText("Familienbibel Lindner")).toHaveCount(0);
});

e2e(
  "a new family is created from two existing persons",
  { route: "/families" },
  async (app) => {
    const { page } = app;
    await button(page, t("families:new.action")).click();
    const creator = dialog(page, t("families:new.title"));
    await button(creator, t("families:new.partner1")).click();
    await pickPerson(page, t("families:new.partner1"), "Wolf, Sabine");
    await button(creator, t("families:new.partner2")).click();
    await pickPerson(page, t("families:new.partner2"), "Sommer, Michael");
    await button(creator, t("common:actions.create")).click();

    await expect(pageTitle(page, "Sabine Wolf ∞ Michael Sommer")).toBeVisible();
    await app.reopen();
    await expect(pageTitle(page, "Sabine Wolf ∞ Michael Sommer")).toBeVisible();
    await app.goto("/families");
    await expect(
      status(page, t("registers:table.count", { count: 15 }))
    ).toBeVisible();
  }
);

e2e("a family is deleted and its members stay", async (app) => {
  const page = await reopenPage(app);
  await askToDelete(page);
  const asked = question(page, t("families:detail.delete.title"));
  await button(asked, t("common:actions.delete")).click();
  await expect(pageTitle(page, t("families:title"))).toBeVisible();

  await app.goto(familyRoute(app));
  await expect(pageTitle(page, t("registers:record.missing"))).toBeVisible();
  await app.goto(`/person/${app.demo.personId(AUGUST)}`);
  await expect(pageTitle(page, AUGUST)).toBeVisible();
  await expect(linkStarting(page, GOTTLIEB)).toHaveCount(0);
});

e2e("the family register finds a family by a note on it", async (app) => {
  const page = await openRoute(app, "/families", t("families:title"));
  await byRole(page, "searchbox", t("families:register.search")).fill(
    "Cousine"
  );

  // No partner is called that: the row says where the word stands.
  await expect(
    page.getByText(
      `${t("registers:search.origin.note")} · Ehe zwischen Cousin und Cousine`
    )
  ).toBeVisible();
  await expect(
    page.getByText(t("registers:filters.count", { shown: 1, total: 14 }), {
      exact: true,
    })
  ).toBeVisible();
});
