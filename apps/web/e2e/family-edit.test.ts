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
  fromEventMenu,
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
/** While editing: the places of the union's start and end. */
const frame = (page: Page) => region(page, t("families:detail.frame.title"));
const removeFromFamily = (page: Page, name: string) =>
  button(page, t("families:detail.removeChild.label", { name }));

e2e("the kind of partnership is changed", async (app) => {
  const page = await openEdit(app);
  // Four kinds are few enough to stand side by side as radio buttons.
  await byRole(
    byRole(page, "radiogroup", t("families:detail.type")),
    "radio",
    t("domain:familyType.unmarried")
  ).click();
  await expect(
    page.getByText(t("registers:record.changes", { count: 1 }))
  ).toBeVisible();
  await saveRecord(page, FAMILY);

  await app.reopen();
  await expect(
    page
      .getByRole("definition")
      .filter({ hasText: t("domain:familyType.unmarried") })
  ).toBeVisible();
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
    frame(page),
    "listitem",
    t("domain:eventType.marriage")
  );
  await textbox(marriage, t("domain:date.label")).fill("18.5.1785");
  await fromEventMenu(
    marriage,
    t("domain:eventType.marriage"),
    t("persons:edit.events.addDescription")
  );
  await textbox(marriage, t("persons:eventEditor.description")).fill(
    "Haustrauung"
  );
  // Witnesses are added right under the wedding, in the same draft.
  const adding = t("persons:edit.events.addRole", {
    role: t("domain:role.witnessWedding"),
  });
  await fromEventMenu(marriage, t("domain:eventType.marriage"), adding);
  const picker = dialog(page, adding);
  await picker.getByRole("combobox").fill("Pfarrer Roth");
  await byRole(
    picker,
    "option",
    t("common:personPicker.asName", { name: "Pfarrer Roth" })
  ).click();
  await expect(
    marriage.getByText("„Pfarrer Roth“", { exact: true })
  ).toBeVisible();
  await saveRecord(page, FAMILY);

  await app.reload();
  await expect(pageTitle(page, FAMILY)).toBeVisible();
  const read = sharedTime(page)
    .getByRole("listitem")
    .filter({ hasText: "18. Mai 1785" });
  await expect(read).toContainText(t("domain:eventType.marriage"));
  await expect(read.getByText("„Pfarrer Roth“")).toBeVisible();
});

e2e("a family event is removed, or kept after all", async (app) => {
  const page = await openEdit(app);
  const time = sharedTime(page);
  const marriage = t("domain:eventType.marriage");
  const remove = async () => {
    await fromEventMenu(
      byRole(frame(page), "listitem", marriage),
      marriage,
      t("persons:edit.events.remove", { event: marriage })
    );
  };
  await remove();
  // The start's place is empty again and offers a new one.
  await expect(
    button(frame(page), t("domain:eventType.marriage"))
  ).toBeVisible();
  await button(time, t("registers:record.restore")).click();
  await expect(page.getByText(t("registers:record.noChanges"))).toBeVisible();
  await remove();
  await saveRecord(page, FAMILY);

  await app.reopen();
  await expect(time.getByText("7. Juli 1788")).toBeVisible();
  await expect(page.getByText("17. Mai 1785")).toHaveCount(0);
});

// How a union ends has its place under "Beginn und Ende": the menu of
// further events does not offer it a second time.
e2e("the further events do not offer the end a second time", async (app) => {
  const page = await openEdit(app);
  await button(sharedTime(page), t("families:detail.addEvent")).click();
  await expect(menuItem(page, t("domain:eventType.engagement"))).toBeVisible();
  await expect(menuItem(page, t("domain:eventType.separation"))).toHaveCount(0);
  await expect(menuItem(page, t("domain:eventType.divorce"))).toHaveCount(0);
});

e2e("the end of a marriage is added in its place", async (app) => {
  const page = await openEdit(app);
  await button(frame(page), t("families:detail.frame.addEnd")).click();
  const divorce = byRole(
    frame(page),
    "listitem",
    t("domain:eventType.divorce")
  );
  await textbox(divorce, t("domain:date.label")).fill("3.3.1786");
  await saveRecord(page, FAMILY);

  await app.reopen();
  const end = page
    .getByRole("definition")
    .filter({ hasText: t("domain:eventType.divorce") });
  await expect(end).toContainText("3. März 1786");
  // The years together now end with the divorce, not with a death.
  await expect(
    page.getByText(t("families:page.figures.until.married.divorce"))
  ).toBeVisible();
});

// Nobody knows any more in which year: it still did not last until a death.
e2e("a divorce without a year stands among what has no date", async (app) => {
  const page = await openEdit(app);
  await button(frame(page), t("families:detail.frame.addEnd")).click();
  await expect(
    byRole(frame(page), "listitem", t("domain:eventType.divorce"))
  ).toBeVisible();
  await saveRecord(page, FAMILY);

  await app.reopen();
  await expect(
    byRole(page, "list", t("persons:timeline.undated"))
  ).toContainText(t("domain:eventType.divorce"));
  await expect(page.getByText(/^verheiratet, bis/u)).toHaveCount(0);
});

// Many couples live together for years before they marry: both have a place.
e2e("a married couple was together before the wedding", async (app) => {
  const page = await openEdit(app);
  const start = t("domain:eventType.partnership");
  await button(frame(page), start).click();
  await textbox(
    byRole(frame(page), "listitem", start),
    t("domain:date.label")
  ).fill("1779");
  await saveRecord(page, FAMILY);

  await app.reopen();
  const began = page.getByRole("definition").filter({ hasText: start });
  await expect(began).toContainText("1779");
  await expect(began).toContainText(t("domain:eventType.marriage"));

  // The profile of either says it beside the wedding.
  await linkStarting(page, GOTTLIEB).first().click();
  await expect(pageTitle(page, GOTTLIEB)).toBeVisible();
  const partner = region(
    page,
    t("graph:circle.kin.partner", { context: "female" })
  );
  await expect(partner).toContainText(
    `${t("persons:family.togetherFrom", { year: 1779 })} · ∞`
  );
});

e2e("a civil union begins and ends in its own words", async (app) => {
  const page = await openEdit(app);
  await byRole(
    byRole(page, "radiogroup", t("families:detail.type")),
    "radio",
    t("domain:familyType.civil_union")
  ).click();
  await expect(
    byRole(
      frame(page),
      "listitem",
      t("domain:eventType.marriage", { context: "civil_union" })
    )
  ).toBeVisible();
  await button(frame(page), t("families:detail.frame.addEnd")).click();
  const dissolution = byRole(
    frame(page),
    "listitem",
    t("domain:eventType.divorce", { context: "civil_union" })
  );
  await textbox(dissolution, t("domain:date.label")).fill("1786");
  await saveRecord(page, FAMILY);

  await app.reopen();
  await expect(
    page.getByRole("definition").filter({
      hasText: t("domain:eventType.divorce", { context: "civil_union" }),
    })
  ).toContainText("1786");
});

const ERNST = "Ernst Lindner";

/** Adds a child without a date: the one whose place a hand decides. */
const addUndatedChild = async (page: Page): Promise<void> => {
  await button(children(page), t("families:detail.addChild")).click();
  await createPerson(page, t("families:link.title.child"), ERNST);
  await expect(linkStarting(children(page), ERNST)).toBeVisible();
};

e2e(
  "children stand by birth, one without a date is moved with the keyboard",
  async (app) => {
    const page = await openEdit(app);
    const rows = children(page).getByRole("listitem");
    await expect(rows).toContainText([AUGUST, FRIEDERIKE]);
    // Their births decide their places, so nothing moves them by hand.
    await expect(
      button(page, t("families:detail.move", { name: AUGUST }))
    ).toHaveCount(0);
    await addUndatedChild(page);
    await expect(rows).toContainText([AUGUST, FRIEDERIKE, ERNST]);
    await button(page, t("families:detail.move", { name: ERNST })).focus();
    await page.keyboard.press("Space");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Space");
    await expect(rows).toContainText([AUGUST, ERNST, FRIEDERIKE]);
    await saveRecord(page, FAMILY);

    await app.reopen();
    await expect(rows).toContainText([AUGUST, ERNST, FRIEDERIKE]);
  }
);

e2e("a child without a date is dragged to another place", async (app) => {
  const page = await openEdit(app);
  const rows = children(page).getByRole("listitem");
  await addUndatedChild(page);
  const grip = await button(
    page,
    t("families:detail.move", { name: ERNST })
  ).boundingBox();
  const first = await rows.first().boundingBox();
  if (!(grip && first)) {
    throw new Error("The children are not laid out");
  }
  await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
  await page.mouse.down();
  await page.mouse.move(grip.x + grip.width / 2, first.y + 2, { steps: 8 });
  await page.mouse.up();
  await expect(rows).toContainText([ERNST, AUGUST, FRIEDERIKE]);
  await saveRecord(page, FAMILY);

  await app.reopen();
  await expect(rows).toContainText([ERNST, AUGUST, FRIEDERIKE]);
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
  await openRoute(app, "/family/list", t("shell:nav.family"));
  await expect(
    status(page, t("common:count.persons", { count: 54 }))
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

/** The family's sources, and the way to cite the family there. */
const familySources = (page: Page) =>
  region(page, t("registers:panels.citations"));
const CLAIM = t("domain:targetKind.family");

e2e("a citation with a new source is attached to a family", async (app) => {
  const page = await openEdit(app);
  await button(
    familySources(page),
    t("persons:evidence.addFor", { claim: CLAIM })
  ).click();
  const search = combobox(
    familySources(page),
    t("persons:evidence.searchFor", { claim: CLAIM })
  );
  await search.fill("Traubuch Lindenthal 1785");
  await byRole(
    page,
    "option",
    t("persons:evidence.create", { title: "Traubuch Lindenthal 1785" })
  ).click();
  // The new citation waits for its page, with the cursor in the field.
  await expect(
    textbox(
      familySources(page),
      t("persons:evidence.pageOf", { source: "Traubuch Lindenthal 1785" })
    )
  ).toBeFocused();
  await page.keyboard.type("S. 12, Nr. 3");
  await saveRecord(page, FAMILY);

  await app.reopen();
  await expect(
    familySources(page).getByText("Traubuch Lindenthal 1785")
  ).toBeVisible();
  await expect(familySources(page).getByText("S. 12, Nr. 3")).toBeVisible();
  await openRoute(app, "/sources", t("shell:nav.sources"));
  await expect(page.getByText("Traubuch Lindenthal 1785")).toBeVisible();
});

// Nobody is in the field by then, so nobody leaves it either.
e2e("a page number done again in its field is saved", async (app) => {
  const page = await openEdit(app);
  const entry = "S. 12, Nr. 3";
  await button(
    familySources(page),
    t("persons:evidence.addFor", { claim: CLAIM })
  ).click();
  await combobox(
    familySources(page),
    t("persons:evidence.searchFor", { claim: CLAIM })
  ).fill("Traubuch Lindenthal 1785");
  await byRole(
    page,
    "option",
    t("persons:evidence.create", { title: "Traubuch Lindenthal 1785" })
  ).click();
  const field = textbox(
    familySources(page),
    t("persons:evidence.pageOf", { source: "Traubuch Lindenthal 1785" })
  );
  await expect(field).toBeFocused();
  await field.fill(entry);
  await field.press("Tab");
  await expect(field).not.toBeFocused();

  // The first step back takes the entry off the citation, the second one
  // its words; done again, only the words are there.
  await page.keyboard.press("ControlOrMeta+z");
  await expect(field).toHaveValue("");
  await page.keyboard.press("ControlOrMeta+z");
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(field).toHaveValue(entry);
  await saveRecord(page, FAMILY);

  await app.reopen();
  await expect(familySources(page).getByText(entry)).toBeVisible();
});

e2e("a citation is detached from a family again", async (app) => {
  const page = await openEdit(app);
  await button(
    familySources(page),
    t("persons:evidence.addFor", { claim: CLAIM })
  ).click();
  await choose(
    combobox(
      familySources(page),
      t("persons:evidence.searchFor", { claim: CLAIM })
    ),
    "Familienbibel Lindner",
    "Familienbibel"
  );
  await saveRecord(page, FAMILY);
  // Stored first: an empty list at the end is then the detaching, not the start.
  await app.reopen();
  await expect(
    familySources(page).getByText("Familienbibel Lindner")
  ).toBeVisible();

  await openEdit(app);
  await button(
    familySources(page),
    t("persons:evidence.remove", { name: "Familienbibel Lindner" })
  ).click();
  await saveRecord(page, FAMILY);
  await app.reopen();
  await expect(children(page)).toBeVisible();
  await expect(page.getByText("Familienbibel Lindner")).toHaveCount(0);
});

e2e(
  "a new family is created from two existing persons",
  { route: "/family/list?group=families" },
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
    await app.goto("/family/list?group=families");
    await expect(
      status(page, t("common:count.families", { count: 21 }))
    ).toBeVisible();
  }
);

e2e("a family is deleted and its members stay", async (app) => {
  const page = await reopenPage(app);
  await askToDelete(page);
  const asked = question(page, t("families:detail.delete.title"));
  await button(asked, t("common:actions.delete")).click();
  await expect(pageTitle(page, t("shell:nav.family"))).toBeVisible();

  await app.goto(familyRoute(app));
  await expect(pageTitle(page, t("registers:record.missing"))).toBeVisible();
  await app.goto(`/person/${app.demo.personId(AUGUST)}`);
  await expect(pageTitle(page, AUGUST)).toBeVisible();
  await expect(linkStarting(page, GOTTLIEB)).toHaveCount(0);
});

e2e("the family register finds a family by a note on it", async (app) => {
  const page = await openRoute(
    app,
    "/family/list?group=families",
    t("shell:nav.family")
  );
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
    page.getByText(t("registers:filters.count", { shown: 1, total: 20 }), {
      exact: true,
    })
  ).toBeVisible();
});
