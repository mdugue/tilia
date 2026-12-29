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
  pageTitle,
  question,
  region,
  status,
  textbox,
  titleField,
  toast,
} from "./harness/query";
import {
  choose,
  clearPicker,
  expectChanges,
  expectNoChanges,
  fromEventMenu,
  openEditPage,
  openRoute,
  saveRecord,
} from "./harness/steps";
import { t } from "./harness/text";

const WALTER = "Walter Hermann Lindner";
const JOHANN = "Johann Christoph Lindner";
const HERMANN = "Hermann Otto Lindner";
const ELSA = "Elsa Marie Lindner";

const openEdit = async (app: App, fullName = WALTER): Promise<Page> =>
  await openEditPage(app, `/person/${app.demo.personId(fullName)}`, fullName);

/** What the title does not hold of the primary name, unfolded under it. */
const openNameParts = async (page: Page): Promise<Locator> => {
  await button(page, t("persons:edit.name.moreParts")).click();
  return byRole(page, "group", t("persons:name.primary"));
};

/** A further name with all its parts, unfolded under the names. */
const furtherName = (page: Page): Locator =>
  byRole(page, "group", t("persons:edit.name.furtherOne"));

const life = (page: Page): Locator => region(page, t("persons:timeline.title"));

/** The row of one of the person's own events, named by the event. */
const eventRow = (page: Page, name: string): Locator =>
  byRole(life(page), "listitem", name);

/** An event of the life as the read page tells it. */
const told = (page: Page, text: string): Locator =>
  life(page).getByRole("button").filter({ hasText: text });

const removeEvent = async (page: Page, event: string): Promise<void> => {
  await fromEventMenu(
    eventRow(page, event),
    event,
    t("persons:edit.events.remove", { event })
  );
};

/** Brings back a removed row, which still shows what it held. */
const bringBack = async (within: Locator, text: string): Promise<void> => {
  await button(
    within.getByRole("listitem").filter({ hasText: text }),
    t("registers:record.restore")
  ).click();
};

const BIRTH = t("domain:eventType.birth");
const DEATH = t("domain:eventType.death");

e2e("a changed name is saved and shown on the profile", async (app) => {
  const page = await openEdit(app);
  await expect(page.getByText(t("registers:record.noChanges"))).toBeVisible();

  await titleField(page, t("persons:name.given")).fill("Walther");
  await titleField(page, t("persons:name.surname")).fill("Lindtner");
  await expect(
    page.getByText(t("registers:record.changes", { count: 1 }))
  ).toBeVisible();
  await saveRecord(page, "Walther Lindtner");

  await app.reload();
  await expect(pageTitle(page, "Walther Lindtner")).toBeVisible();
});

e2e("the call name is picked among the given names", async (app) => {
  const page = await openEdit(app);
  const parts = await openNameParts(page);
  await expect(button(parts, "Hermann")).toHaveAttribute(
    "aria-pressed",
    "false"
  );
  await button(parts, "Hermann").click();
  await saveRecord(page, WALTER);
  const callName = `${t("persons:name.callName")} Hermann`;
  await expect(page.getByText(callName, { exact: true })).toBeVisible();

  // The entry under the title leads to its choice; there is no field to
  // type a call name that is none of the given names.
  await openEdit(app);
  await button(page, callName).click();
  const again = byRole(page, "group", t("persons:name.primary"));
  await expect(button(again, "Hermann")).toBeFocused();
  await expect(textbox(again, t("persons:name.callName"))).toHaveCount(0);
  await expect(button(again, "Hermann")).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await expect(button(again, "Walter")).toHaveAttribute(
    "aria-pressed",
    "false"
  );
});

e2e("title and name suffix become part of the name", async (app) => {
  const page = await openEdit(app);
  const parts = await openNameParts(page);
  await textbox(parts, t("persons:name.prefix")).fill("Dr.");
  await textbox(parts, t("persons:name.suffix")).fill("jun.");
  await textbox(parts, t("persons:name.nickname")).fill("Walli");
  await saveRecord(page, `Dr. ${WALTER} jun.`);

  await app.reopen();
  await expect(pageTitle(page, `Dr. ${WALTER} jun.`)).toBeVisible();
  await expect(
    page.getByText(`${t("persons:name.nickname")} Walli`, { exact: true })
  ).toBeVisible();
});

e2e("a further name is added and can become the main name", async (app) => {
  const page = await openEdit(app);
  await button(page, t("persons:edit.name.add")).click();
  const added = furtherName(page);
  await expect(textbox(added, t("persons:name.given"))).toBeFocused();
  await textbox(added, t("persons:name.given")).fill("Gauthier");
  await textbox(added, t("persons:name.surname")).fill("Tilleul");
  await saveRecord(page, WALTER);
  const married = `${t("domain:nameType.married")} Gauthier Tilleul`;
  await expect(page.getByText(married, { exact: true })).toBeVisible();

  await openEdit(app);
  await button(page, married).click();
  await button(furtherName(page), t("persons:edit.name.usePrimary")).click();
  await saveRecord(page, "Gauthier Tilleul");
  await app.reopen();
  await expect(pageTitle(page, "Gauthier Tilleul")).toBeVisible();
  await expect(
    page.getByText(`${t("domain:nameType.birth")} ${WALTER}`, { exact: true })
  ).toBeVisible();
});

e2e(
  "a nickname is entered at the main name, not as a further name",
  async (app) => {
    const page = await openEdit(app);
    await button(page, t("persons:edit.name.add")).click();
    const added = furtherName(page);
    await expect(textbox(added, t("persons:name.given"))).toBeFocused();
    await expect(textbox(added, t("persons:name.nickname"))).toHaveCount(0);
    await expect(textbox(added, t("persons:name.callName"))).toHaveCount(0);
  }
);

e2e("a name is written with the family name first", async (app) => {
  const page = await openEdit(app);
  const parts = await openNameParts(page);
  await byRole(parts, "radio", t("persons:name.surnameFirst")).click();
  await saveRecord(page, "Lindner Walter Hermann");

  await app.reopen();
  await expect(pageTitle(page, "Lindner Walter Hermann")).toBeVisible();
});

e2e("a name gets its form in another script", async (app) => {
  const page = await openEdit(app);
  const parts = await openNameParts(page);
  await button(parts, t("persons:nameEditor.formAdd")).click();
  const form = t("persons:name.form");
  await textbox(parts, `${form}: ${t("persons:name.given")}`).fill("Вальтер");
  await textbox(parts, `${form}: ${t("persons:name.surname")}`).fill("Линднер");
  await textbox(parts, t("persons:name.formScript")).fill("ru");
  await saveRecord(page, WALTER);

  await app.reopen();
  await expect(pageTitle(page, WALTER)).toBeVisible();
  await expect(
    page.getByText("Russisch Вальтер Линднер", { exact: true })
  ).toBeVisible();
});

e2e("names in another script are shown in Latin letters", async (app) => {
  const page = await openEdit(app);
  await titleField(page, t("persons:name.given")).fill("Вальтер");
  await titleField(page, t("persons:name.surname")).fill("Линднер");
  const parts = await openNameParts(page);
  await button(parts, t("persons:nameEditor.formAdd")).click();
  const form = t("persons:name.form");
  await textbox(parts, `${form}: ${t("persons:name.given")}`).fill("Walter");
  await textbox(parts, `${form}: ${t("persons:name.surname")}`).fill("Lindner");
  await saveRecord(page, "Вальтер Линднер");

  await openRoute(app, "/settings", t("settings:title"));
  await byRole(page, "radio", t("settings:nameScript.latin")).click();
  await app.goto("/family/list");
  await byRole(page, "searchbox", t("registers:persons.search")).fill("Walter");
  await expect(byRole(page, "cell", "Lindner, Walter")).toBeVisible();
  await expect(byRole(page, "cell", "Линднер, Вальтер")).toHaveCount(0);

  // The person's own record keeps the name as it was entered.
  await app.goto(`/person/${app.demo.personId(WALTER)}`);
  await expect(pageTitle(page, "Walter Lindner")).toBeVisible();
  await expect(byRole(page, "heading", "Вальтер Линднер")).toBeVisible();
});

e2e("a further name keeps its period and stays out of files", async (app) => {
  const page = await openEdit(app);
  await button(page, t("persons:edit.name.add")).click();
  const added = furtherName(page);
  await choose(
    combobox(added, t("persons:name.type")),
    t("domain:nameType.changed")
  );
  await textbox(added, t("persons:name.given")).fill("Gauthier");
  await textbox(added, t("persons:name.surname")).fill("Tilleul");
  await textbox(added, t("persons:name.period")).fill("2019");
  await byRole(added, "radio", t("persons:name.withhold")).click();
  await saveRecord(page, WALTER);

  await app.reopen();
  await openEdit(app);
  await button(
    page,
    `${t("domain:nameType.changed")} Gauthier Tilleul`
  ).click();
  const shown = furtherName(page);
  await expect(textbox(shown, t("persons:name.period"))).toHaveValue("2019");
  await expect(
    byRole(shown, "radio", t("persons:name.withhold"))
  ).toBeChecked();
});

e2e("a name that was added and left empty is not kept", async (app) => {
  const page = await openEdit(app);
  await button(page, t("persons:edit.name.add")).click();
  await expect(furtherName(page)).toBeVisible();
  await saveRecord(page, WALTER);

  await app.reopen();
  await expect(pageTitle(page, WALTER)).toBeVisible();
  await expect(page.getByText(t("domain:nameType.married"))).toHaveCount(0);
});

e2e("a further name is removed", async (app) => {
  const page = await openEdit(app, JOHANN);
  const variant = `${t("domain:nameType.variant")} Hans Christoff Lindtner`;
  await button(page, variant).click();
  await button(furtherName(page), t("common:actions.remove")).click();
  await expect(button(page, variant)).toHaveCount(0);
  await saveRecord(page, JOHANN);

  await app.reopen();
  await expect(pageTitle(page, JOHANN)).toBeVisible();
  await expect(page.getByText(variant, { exact: true })).toHaveCount(0);
});

e2e("sex, living status and privacy are saved", async (app) => {
  const page = await openEdit(app);
  const sex = combobox(page, t("persons:sex"));
  const living = combobox(page, t("persons:basics.living.label"));
  const isPrivate = byRoleStarting(page, "switch", t("persons:basics.private"));
  await choose(sex, t("domain:sex.X"));
  await choose(living, t("persons:basics.livingChoice.unknown"));
  await isPrivate.click();
  await saveRecord(page, WALTER);

  await openEdit(app);
  await expect(sex).toContainText(t("domain:sex.X"));
  await expect(living).toContainText(t("persons:basics.livingChoice.unknown"));
  await expect(isPrivate).toBeChecked();
});

// Birth and death are what a person is known by: while editing they stand
// under the name, not only far down in the life.
e2e("the birth is changed under the name", async (app) => {
  const page = await openEdit(app);
  await textbox(page, t("persons:header.vitalDate.birth")).fill("um 1880");
  await expect(
    textbox(eventRow(page, BIRTH), t("domain:date.label"))
  ).toHaveValue("um 1880");
  await saveRecord(page, WALTER);

  await app.reopen();
  await expect(told(page, BIRTH)).toContainText("um 1880");
});

e2e("a day without a year is understood and kept as text", async (app) => {
  const page = await openEdit(app);
  const birth = eventRow(page, BIRTH);
  await textbox(birth, t("domain:date.label")).fill("12.5.");
  await expect(
    status(birth, t("domain:date.withoutYear", { value: "12. Mai" }))
  ).toBeVisible();
  await saveRecord(page, WALTER);

  await app.reopen();
  await expect(told(page, BIRTH)).toContainText("12.5.");
});

e2e("a life before Christ is written as one", async (app) => {
  const page = await openEdit(app);
  const dateIn = (type: string) =>
    textbox(eventRow(page, type), t("domain:date.label"));
  await dateIn(BIRTH).fill("44 v. Chr.");
  await dateIn(DEATH).fill("10 v. Chr.");
  await saveRecord(page, WALTER);

  await app.reopen();
  await expect(told(page, BIRTH)).toContainText("44 v. Chr.");
  // A sister's page names Walter with the years of the life.
  await openRoute(app, `/person/${app.demo.personId(ELSA)}`, ELSA);
  await expect(linkStarting(page, WALTER)).toContainText("44–10 v. Chr.");
});

e2e("birth date and place are changed, the death is removed", async (app) => {
  const page = await openEdit(app);
  const birth = eventRow(page, BIRTH);
  await textbox(birth, t("domain:date.label")).fill("um 1880");
  await choose(
    combobox(birth, t("persons:eventEditor.place")),
    "Leipzig",
    "Leip"
  );
  await removeEvent(page, DEATH);
  await expect(eventRow(page, DEATH)).toHaveCount(0);
  await saveRecord(page, WALTER);

  await app.reopen();
  await expect(told(page, BIRTH)).toContainText("Leipzig");
  await expect(told(page, BIRTH)).toContainText("1880");
  await expect(told(page, DEATH)).toHaveCount(0);
});

e2e(
  "a place the tree does not know yet is made right in the field",
  async (app) => {
    const page = await openEdit(app);
    const place = combobox(
      eventRow(page, BIRTH),
      t("persons:eventEditor.place")
    );
    await place.fill("Neustadt, Sachsen");
    // The known Sachsen becomes the parent; Enter takes the offer.
    await expect(
      byRoleStarting(
        page,
        "option",
        t("places:picker.create", { name: "Neustadt" })
      )
    ).toBeVisible();
    await place.press("Enter");
    await expect(place).toHaveValue("Neustadt, Sachsen, Deutschland");
    await saveRecord(page, WALTER);

    await app.reopen();
    await expect(told(page, BIRTH)).toContainText("Neustadt");
  }
);

e2e("a birth without its date and place keeps its citation", async (app) => {
  const page = await openEdit(app);
  const birth = eventRow(page, BIRTH);
  await textbox(birth, t("domain:date.label")).fill("");
  await clearPicker(combobox(birth, t("persons:eventEditor.place")));
  await saveRecord(page, WALTER);
  await app.reopen();
  await expect(told(page, BIRTH)).toContainText(
    t("persons:timeline.sourceCount", { count: 1 })
  );
  await expect(told(page, BIRTH)).not.toContainText("1878");

  // Only removing it takes it away.
  await openEdit(app);
  await removeEvent(page, BIRTH);
  await saveRecord(page, WALTER);
  await app.reopen();
  await expect(told(page, DEATH)).toBeVisible();
  await expect(told(page, BIRTH)).toHaveCount(0);
});

e2e("a removed death can be brought back before saving", async (app) => {
  const page = await openEdit(app);
  await removeEvent(page, DEATH);
  await bringBack(life(page), DEATH);
  await expect(
    textbox(eventRow(page, DEATH), t("domain:date.label"))
  ).toHaveValue("März 1916");
  await expect(page.getByText(t("registers:record.noChanges"))).toBeVisible();
});

e2e("a death that is not known yet is offered as a suggestion", async (app) => {
  const page = await openEdit(app);
  await removeEvent(page, DEATH);
  await saveRecord(page, WALTER);

  await openEdit(app);
  await expect(eventRow(page, DEATH)).toHaveCount(0);
  await button(life(page), DEATH).click();
  await textbox(eventRow(page, DEATH), t("domain:date.label")).fill("1917");
  await saveRecord(page, WALTER);

  await app.reopen();
  await expect(told(page, DEATH)).toContainText("1917");
});

e2e("a death before the birth is pointed out", async (app) => {
  const page = await openEdit(app);
  await textbox(eventRow(page, DEATH), t("domain:date.label")).fill("1870");
  await expect(
    page.getByText(t("persons:edit.vitals.deathBeforeBirth"))
  ).toBeVisible();
});

/** Walter's death already tells a story; this death tells nothing yet. */
const PAUL_RICHARD = "Paul Richard Lindner";

e2e("description and cause of death are saved", async (app) => {
  const page = await openEdit(app, PAUL_RICHARD);
  const death = eventRow(page, DEATH);
  // Cause and description are added from the row's menu.
  await fromEventMenu(death, DEATH, t("persons:edit.events.addCause.death"));
  await fromEventMenu(death, DEATH, t("persons:edit.events.addDescription"));
  await textbox(death, t("persons:eventEditor.cause.death")).fill(
    "Lungenentzündung"
  );
  await textbox(death, t("persons:eventEditor.description")).fill(
    "Im Krankenhaus Johannstadt"
  );
  await saveRecord(page, PAUL_RICHARD);

  // Once they hold something, both stand under the row without asking.
  await openEdit(app, PAUL_RICHARD);
  await expect(
    textbox(death, t("persons:eventEditor.cause.death"))
  ).toHaveValue("Lungenentzündung");
  await expect(
    textbox(death, t("persons:eventEditor.description"))
  ).toHaveValue("Im Krankenhaus Johannstadt");
});

e2e("a godparent is added under the baptism and read there", async (app) => {
  const gottlieb = "Johann Gottlieb Lindner";
  const page = await openEdit(app, gottlieb);
  const baptism = eventRow(page, t("domain:eventType.baptism"));
  // Godparents stand under the baptism itself, no dialog between.
  await expect(
    baptism.getByText("Carl Friedrich Lindner", { exact: true })
  ).toBeVisible();
  const adding = t("persons:edit.events.addRole", {
    role: t("domain:role.godparent"),
  });
  await fromEventMenu(baptism, t("domain:eventType.baptism"), adding);
  const picker = dialog(page, adding);
  await picker.getByRole("combobox").fill("Vogel Anna");
  await byRoleStarting(picker, "option", "Vogel, Anna Rosina").click();
  await expect(
    baptism.getByText("Anna Rosina Vogel", { exact: true })
  ).toBeVisible();
  await saveRecord(page, gottlieb);

  await app.reopen();
  // Reading, the baptism names its godparents without unfolding.
  const read = life(page)
    .getByRole("listitem")
    .filter({ hasText: t("domain:eventType.baptism") });
  await expect(linkStarting(read, "Anna Rosina Vogel")).toBeVisible();
});

e2e(
  "a marriage is changed in one partner's life and reads so for both",
  async (app) => {
    const august = "August Wilhelm Lindner";
    const henriette = "Henriette Amalie Schubert";
    const page = await openEdit(app, august);
    // The wedding of a couple is edited in each partner's life (ADR 014).
    const marriage = eventRow(page, t("domain:eventType.marriage"));
    await expect(
      marriage.getByText(
        t("persons:edit.events.shared", { name: "Henriette Schubert" })
      )
    ).toBeVisible();
    await textbox(marriage, t("domain:date.label")).fill("12.6.1815");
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
    await saveRecord(page, august);

    await openRoute(app, `/person/${app.demo.personId(henriette)}`, henriette);
    const read = life(page)
      .getByRole("listitem")
      .filter({ hasText: "12. Juni 1815" });
    await expect(read).toContainText(t("domain:eventType.marriage"));
    await expect(
      read.getByText("„Pfarrer Roth“", { exact: true })
    ).toBeVisible();
  }
);

e2e("a new event takes its people before the page is saved", async (app) => {
  const page = await openEdit(app);
  await button(life(page), t("persons:edit.events.add")).click();
  await byRole(page, "menuitem", t("domain:eventType.confirmation")).click();
  const confirmation = eventRow(page, t("domain:eventType.confirmation"));
  await textbox(confirmation, t("domain:date.label")).fill("1890");
  const adding = t("persons:edit.events.addRole", {
    role: t("domain:role.godparent"),
  });
  await fromEventMenu(confirmation, t("domain:eventType.confirmation"), adding);
  const picker = dialog(page, adding);
  await picker.getByRole("combobox").fill("Onkel Fritz");
  await byRole(
    picker,
    "option",
    t("common:personPicker.asName", { name: "Onkel Fritz" })
  ).click();
  await expect(
    confirmation.getByText("„Onkel Fritz“", { exact: true })
  ).toBeVisible();
  await saveRecord(page, WALTER);

  await app.reopen();
  const read = life(page)
    .getByRole("listitem")
    .filter({ hasText: t("domain:eventType.confirmation") });
  await expect(read.getByText("„Onkel Fritz“", { exact: true })).toBeVisible();
});

e2e("a suggested event is added with date, place and value", async (app) => {
  const page = await openEdit(app);
  const residence = eventRow(page, t("domain:eventType.residence"));
  await button(life(page), t("domain:eventType.residence")).click();
  await textbox(residence, t("domain:date.label")).fill("1905");
  await choose(
    combobox(residence, t("persons:eventEditor.place")),
    "Hamburg",
    "Hamb"
  );
  await textbox(residence, t("persons:eventEditor.value.residence")).fill(
    "Deichstraße 4"
  );
  await saveRecord(page, WALTER);

  await app.reopen();
  await expect(told(page, t("domain:eventType.residence"))).toContainText(
    "Deichstraße 4"
  );
});

e2e("an own event needs a name and is saved under it", async (app) => {
  const page = await openEdit(app);
  await button(life(page), t("persons:edit.events.custom")).click();
  await button(page, t("registers:record.done")).click();
  await expect(
    page.getByText(t("persons:edit.events.labelMissing"))
  ).toBeVisible();

  await textbox(life(page), t("persons:eventEditor.customLabel")).fill(
    "Meisterprüfung"
  );
  await textbox(eventRow(page, "Meisterprüfung"), t("domain:date.label")).fill(
    "12.3.1902"
  );
  await saveRecord(page, WALTER);

  await app.reopen();
  await expect(told(page, "Meisterprüfung")).toContainText("12. März 1902");
});

e2e("an event is removed, or kept after all", async (app) => {
  const page = await openEdit(app);
  const military = t("domain:eventType.military");
  await removeEvent(page, t("domain:eventType.occupation"));
  await removeEvent(page, military);
  await bringBack(life(page), military);
  await saveRecord(page, WALTER);

  await app.reopen();
  await expect(told(page, "Infanterie-Regiment 102")).toBeVisible();
  await expect(page.getByText("Schriftsetzer")).toHaveCount(0);
});

e2e("the kind of an event is changed", async (app) => {
  const page = await openEdit(app);
  await choose(
    combobox(
      eventRow(page, t("domain:eventType.occupation")),
      t("persons:eventEditor.type")
    ),
    t("domain:eventType.education")
  );
  await saveRecord(page, WALTER);

  await app.reopen();
  await expect(told(page, "Schriftsetzer")).toContainText(
    t("domain:eventType.education")
  );
});

e2e("notes are added, rewritten and removed with the page", async (app) => {
  const page = await openEdit(app, JOHANN);
  const notes = region(page, t("registers:panels.notes"));
  await textbox(notes, t("persons:panels.notes.body")).fill(
    "Zuerst in Lindenthal genannt."
  );
  await textbox(notes, t("persons:panels.notes.new")).fill(
    "Taufpaten noch prüfen."
  );
  await saveRecord(page, JOHANN);

  await app.reopen();
  await expect(notes.getByText("Zuerst in Lindenthal genannt.")).toBeVisible();
  await expect(notes.getByText("Taufpaten noch prüfen.")).toBeVisible();

  await openEdit(app, JOHANN);
  await button(notes, t("persons:panels.notes.delete")).first().click();
  await saveRecord(page, JOHANN);
  await app.reopen();
  await expect(notes.getByText("Taufpaten noch prüfen.")).toBeVisible();
  await expect(notes.getByText("Zuerst in Lindenthal genannt.")).toHaveCount(0);
});

e2e("the keys take back typing in a note, not the note", async (app) => {
  const page = await openEdit(app, JOHANN);
  const notes = region(page, t("registers:panels.notes"));
  const added = textbox(notes, t("persons:panels.notes.new"));
  await added.fill("Taufpaten noch prüfen.");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(added).toHaveValue("");
  await expect(added).toBeFocused();
  await expectNoChanges(page);

  const body = textbox(notes, t("persons:panels.notes.body"));
  const stored = await body.inputValue();
  await body.fill("Umgeschrieben.");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(body).toHaveValue(stored);
  await expectNoChanges(page);
});

e2e("a note taken back and done again is stored", async (app) => {
  const page = await openEdit(app);
  const text = "Taufpaten noch prüfen.";
  const notes = region(page, t("registers:panels.notes"));
  const added = textbox(notes, t("persons:panels.notes.new"));
  const stored = notes.getByRole("textbox").filter({ hasText: text });
  await added.fill(text);
  await added.press("Tab");
  await expect(added).toHaveValue("");
  await expect(stored).toHaveCount(1);

  // The first step back takes the note, the second one its words.
  await page.keyboard.press("ControlOrMeta+z");
  await expect(added).toHaveValue(text);
  await page.keyboard.press("ControlOrMeta+z");
  await expect(added).toHaveValue("");
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(added).toHaveValue(text);
  await added.press("Tab");
  await expect(added).toHaveValue("");
  await saveRecord(page, WALTER);

  await app.reopen();
  await expect(notes.getByText(text)).toBeVisible();
});

// Nobody is in the field by then, so nobody leaves it either.
e2e("a note taken back into its field is saved with the page", async (app) => {
  const page = await openEdit(app);
  const text = "Taufpaten noch prüfen.";
  const notes = region(page, t("registers:panels.notes"));
  const added = textbox(notes, t("persons:panels.notes.new"));
  await added.fill(text);
  await added.press("Tab");
  await expect(added).toHaveValue("");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(added).toHaveValue(text);
  await saveRecord(page, WALTER);

  await app.reopen();
  await expect(notes.getByText(text)).toBeVisible();
});

e2e("the relation to a parent is changed", async (app) => {
  const page = await openEdit(app);
  const relation = combobox(
    page,
    t("persons:family.relationTo", { name: "Hermann Otto Lindner" })
  );
  await choose(relation, t("domain:parentRelation.adopted"));
  await saveRecord(page, WALTER);

  await app.reopen();
  await expect(
    region(page, t("persons:family.parents"))
      .getByRole("listitem")
      .filter({ has: linkStarting(page, "Hermann Otto Lindner") })
  ).toContainText(t("domain:parentRelation.adopted"));
});

e2e("a person is taken out of the parents' family", async (app) => {
  const page = await openEdit(app);
  const parents = region(page, t("persons:family.parents"));
  // "Als Kind von … entfernen": the name goes on with the parents.
  const [leave = ""] = t("persons:edit.family.leaveParents", {
    names: "\n",
  }).split("\n");
  await byRoleStarting(parents, "button", leave).click();
  await expect(
    page.getByText(t("registers:record.changes", { count: 1 }))
  ).toBeVisible();
  await saveRecord(page, WALTER);

  await app.reopen();
  await expect(pageTitle(page, WALTER)).toBeVisible();
  await expect(linkStarting(page, "Hermann Otto Lindner")).toHaveCount(0);
});

e2e("cancel asks before changes are dropped, and drops them", async (app) => {
  const page = await openEdit(app);
  const surname = titleField(page, t("persons:name.surname"));
  await surname.fill("Verworfen");
  await button(page, t("registers:record.discard.confirm")).click();
  const asked = question(page, t("registers:record.discard.title"));
  await button(asked, t("common:actions.cancel")).click();
  await expect(surname).toHaveValue("Verworfen");

  await page.keyboard.press("Escape");
  await button(asked, t("registers:record.discard.confirm")).click();
  await expect(button(page, t("registers:record.edit"))).toBeVisible();
  await app.reopen();
  await expect(pageTitle(page, WALTER)).toBeVisible();
});

e2e(
  "a link to a page without an edit state saves and ends editing",
  async (app) => {
    const page = await openEdit(app);
    await titleField(page, t("persons:name.surname")).fill("Lindemann");
    await page
      .getByRole("link", { exact: true, name: t("shell:nav.places") })
      .click();
    await expect(pageTitle(page, t("places:title"))).toBeVisible();

    await app.goto(`/person/${app.demo.personId(WALTER)}`);
    await expect(pageTitle(page, "Walter Hermann Lindemann")).toBeVisible();
  }
);

/** Changes Walter's surname and goes on to his father by a link. */
const renameAndGoOn = async (app: App): Promise<Page> => {
  const page = await openEdit(app);
  await titleField(page, t("persons:name.surname")).fill("Lindemann");
  await linkStarting(page.getByRole("main"), HERMANN).click();
  return page;
};

e2e("a link to another person saves and goes on editing there", async (app) => {
  const page = await renameAndGoOn(app);

  await expect(pageTitle(page, HERMANN)).toBeVisible();
  await expect(button(page, t("registers:record.done"))).toBeVisible();
  await expectNoChanges(page);
  await expect(toast(page, t("common:feedback.saved"))).toBeVisible();
  await button(page, t("registers:record.done")).click();
  await expect(button(page, t("registers:record.edit"))).toBeVisible();
  await app.goto(`/person/${app.demo.personId(WALTER)}`);
  await expect(pageTitle(page, "Walter Hermann Lindemann")).toBeVisible();
});

e2e("what was saved on the way on is taken back from its note", async (app) => {
  const page = await renameAndGoOn(app);
  await expect(pageTitle(page, HERMANN)).toBeVisible();

  await button(page, t("common:actions.undo")).click();
  await expect(toast(page, t("common:feedback.undone"))).toBeVisible();
  await app.goto(`/person/${app.demo.personId(WALTER)}`);
  await expect(pageTitle(page, WALTER)).toBeVisible();
});

e2e("Ctrl+Z on the page arrived at takes the page before back", async (app) => {
  const page = await renameAndGoOn(app);
  await expect(pageTitle(page, HERMANN)).toBeVisible();
  await expect(
    linkStarting(page, "Walter Hermann Lindemann").first()
  ).toBeVisible();

  await page.keyboard.press("ControlOrMeta+z");
  await expect(toast(page, t("common:feedback.undone"))).toBeVisible();
  await expect(linkStarting(page, WALTER).first()).toBeVisible();
});

// Only "Verwerfen" drops what a page holds; Back is a way out like a link.
e2e("Back saves the page and leads back to reading", async (app) => {
  const { page } = app;
  await app.goto(`/person/${app.demo.personId(WALTER)}`);
  await expect(pageTitle(page, WALTER)).toBeVisible();
  await button(page, t("registers:record.edit")).click();
  await titleField(page, t("persons:name.surname")).fill("Lindemann");
  await page.goBack();

  await expect(pageTitle(page, "Walter Hermann Lindemann")).toBeVisible();
  await expect(button(page, t("registers:record.edit"))).toBeVisible();
  await expect(toast(page, t("common:feedback.saved"))).toBeVisible();
  await app.reopen();
  await expect(pageTitle(page, "Walter Hermann Lindemann")).toBeVisible();
});

e2e(
  "the browser's Back leaves an edit page nothing was done on",
  async (app) => {
    const { page } = app;
    await app.goto(`/person/${app.demo.personId(WALTER)}`);
    await expect(pageTitle(page, WALTER)).toBeVisible();
    await button(page, t("registers:record.edit")).click();
    await expect(button(page, t("registers:record.done"))).toBeVisible();
    await page.goBack();

    await expect(button(page, t("registers:record.edit"))).toBeVisible();
    // The app is where the address is: the next step is taken at once.
    await page.goBack();
    await expect(pageTitle(page, t("shell:nav.overview"))).toBeVisible();
  }
);

// Steps of the page that were taken back can be redone: such a page still
// stands in front of what was stored before it.
e2e("Ctrl+Z stops at the first step of the page", async (app) => {
  const page = await renameAndGoOn(app);
  await expect(pageTitle(page, HERMANN)).toBeVisible();
  const surname = titleField(page, t("persons:name.surname"));
  const stored = await surname.inputValue();
  await surname.fill("Umbenannt");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(surname).toHaveValue(stored);
  await page.keyboard.press("ControlOrMeta+z");

  await expect(
    linkStarting(page, "Walter Hermann Lindemann").first()
  ).toBeVisible();
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(surname).toHaveValue("Umbenannt");
});

e2e("Discard is offered only once something changed", async (app) => {
  const page = await openEdit(app);
  const discard = button(page, t("registers:record.discard.confirm"));
  await expect(discard).toHaveCount(0);
  await titleField(page, t("persons:name.surname")).fill("Lindemann");
  await expect(discard).toBeVisible();
});

e2e(
  "the keyboard saves with Ctrl+S and opens the editor with E",
  async (app) => {
    const { page } = app;
    await app.goto(`/person/${app.demo.personId(WALTER)}`);
    await expect(pageTitle(page, WALTER)).toBeVisible();
    await page.keyboard.press("e");
    await titleField(page, t("persons:name.surname")).fill("Lindener");
    await page.keyboard.press("ControlOrMeta+s");

    await expect(pageTitle(page, "Walter Hermann Lindener")).toBeVisible();
    await expect(button(page, t("registers:record.edit"))).toBeVisible();
    await app.reopen();
    await expect(pageTitle(page, "Walter Hermann Lindener")).toBeVisible();
  }
);

e2e(
  "an own event without a name that is removed does not keep the page from saving",
  async (app) => {
    const page = await openEdit(app);
    await choose(
      combobox(
        eventRow(page, t("domain:eventType.occupation")),
        t("persons:eventEditor.type")
      ),
      t("domain:eventType.custom")
    );
    await removeEvent(page, t("domain:eventType.custom"));
    await saveRecord(page, WALTER);

    await app.reopen();
    await expect(told(page, "Infanterie-Regiment 102")).toBeVisible();
    await expect(page.getByText("Schriftsetzer")).toHaveCount(0);
  }
);

const CARL = "Carl August Lindner";

/**
 * A line of the family on the overview, known by its name alone: the
 * legend of the band names it too, followed by its count.
 */
const lineage = (page: Page, name: string): Locator =>
  byRole(page, "link", name);

e2e(
  "a person founds a line, which the overview offers as a way into their tree",
  async (app) => {
    const page = await openEdit(app);
    await button(page, t("persons:lineage.add")).click();
    await textbox(page, t("persons:lineage.name")).fill("Verdun");
    await expectChanges(page, 1);
    await saveRecord(page, WALTER);

    await openRoute(app, "/overview", t("shell:nav.overview"));
    await expect(lineage(page, "Lindenthal")).toBeVisible();
    await lineage(page, "Verdun").click();
    await expect(pageTitle(page, t("shell:nav.family"))).toBeVisible();
    await expect(
      byRole(page, "group", t("graph:canvas.label", { name: WALTER }))
    ).toBeVisible();
  }
);

e2e("a line whose name is taken away is no longer listed", async (app) => {
  const page = await openEdit(app, CARL);
  await textbox(page, t("persons:lineage.name")).fill("");
  await expectChanges(page, 1);
  await saveRecord(page, CARL);

  await openRoute(app, "/overview", t("shell:nav.overview"));
  await expect(lineage(page, "Lindenthal")).toBeVisible();
  await expect(lineage(page, "Dresden")).toHaveCount(0);
});

e2e(
  "the keys go back step by step in the order of the changes",
  async (app) => {
    const page = await openEdit(app);
    const surname = titleField(page, t("persons:name.surname"));
    const storedSurname = await surname.inputValue();
    await surname.fill("Umbenannt");
    const sex = combobox(page, t("persons:sex"));
    await choose(sex, t("domain:sex.X"));
    const date = textbox(eventRow(page, BIRTH), t("domain:date.label"));
    await date.fill("um 1880");
    await expect(date).toBeFocused();

    // Newest first, and focus in the date does not hand the keys to the
    // browser, whose undo would bring the name back out of turn.
    await page.keyboard.press("ControlOrMeta+z");
    await expect(date).toHaveValue("4. Juni 1878");
    await expect(sex).toContainText(t("domain:sex.X"));
    await expect(surname).toHaveValue("Umbenannt");
    await page.keyboard.press("ControlOrMeta+z");
    await expect(sex).toContainText(t("domain:sex.M"));
    await expect(surname).toHaveValue("Umbenannt");
    await page.keyboard.press("ControlOrMeta+z");
    await expect(surname).toHaveValue(storedSurname);
    await expectNoChanges(page);
  }
);

e2e(
  "the searches at other websites follow the name being typed",
  async (app) => {
    const page = await openEdit(app);
    const searches = region(page, t("persons:research.title"));
    const gedbas = byRole(searches, "link", "GEDBAS");
    await expect(gedbas).toHaveAttribute("href", /lastname=Lindner/u);

    await titleField(page, t("persons:name.surname")).fill("Lindtner");
    await expect(gedbas).toHaveAttribute("href", /lastname=Lindtner/u);
  }
);

// The small demo family has no duplicates; the large one has some.
e2e.alone(
  "two records of one person are compared and merged from the check",
  { fixture: "hartmann" },
  async (app) => {
    const { page } = app;
    const search = byRole(page, "searchbox", t("duplicates:search"));
    const compare = button(page, t("sanity:actions.compare"));
    await openRoute(app, "/sanity/duplicates", t("sanity:title"));
    await search.fill("Johann Tobias Behrens");
    // Wait for the search: until then every duplicate offers a comparison.
    await expect(compare).toHaveCount(1);
    await compare.click();

    const comparison = dialog(page, t("sanity:merge.title"));
    await expect(byRole(comparison, "radio", "Tobias Behrens")).toBeVisible();
    const name = byRole(comparison, "radio", "Johann Tobias Behrens");
    await name.click();
    await expect(name).toBeChecked();
    await button(comparison, t("sanity:merge.action")).click();
    await expect(comparison).toHaveCount(0);
    await expect(search).toBeVisible();
    await expect(compare).toHaveCount(0);

    // One record fewer; the name of the other stays with the one kept.
    const left = app.demo.snapshot.persons.size - 1;
    await openRoute(app, "/family/list", t("shell:nav.family"));
    await expect(
      status(page, t("common:count.persons", { count: left }))
    ).toBeVisible();
    await openRoute(
      app,
      `/person/${app.demo.personId("Johann Tobias Behrens")}`,
      "Johann Tobias Behrens"
    );
    await expect(
      region(page, "Johann Tobias Behrens").getByText(
        `${t("domain:nameType.birth")} Tobias Behrens`
      )
    ).toBeVisible();
  }
);

e2e(
  "an address found elsewhere becomes a citation of that website",
  async (app) => {
    const page = await openEdit(app);
    const parents = t("persons:evidence.claim.parents");
    await button(
      page,
      t("persons:evidence.addFor", { claim: parents })
    ).click();
    await combobox(
      page,
      t("persons:evidence.searchFor", { claim: parents })
    ).fill("https://gedbas.genealogy.net/person/show/1234567890");
    await byRole(
      page,
      "option",
      t("persons:evidence.fromLink", { title: "GEDBAS" })
    ).click();
    await expect(
      textbox(page, t("persons:evidence.pageOf", { source: "GEDBAS" }))
    ).toHaveValue("Person 1234567890");
    await saveRecord(page, WALTER);

    await app.reopen();
    const sources = region(page, t("persons:panels.tab.sources"));
    await expect(sources.getByText("GEDBAS")).toBeVisible();
    await expect(
      sources.getByText(`${parents}, Person 1234567890`)
    ).toBeVisible();
  }
);

e2e(
  "a source is cited at the parents and offered again at the birth",
  async (app) => {
    const page = await openEdit(app);
    const parents = t("persons:evidence.claim.parents");
    await button(
      page,
      t("persons:evidence.addFor", { claim: parents })
    ).click();
    await combobox(
      page,
      t("persons:evidence.searchFor", { claim: parents })
    ).fill("Kirchenbuch Testdorf");
    await byRole(
      page,
      "option",
      t("persons:evidence.create", { title: "Kirchenbuch Testdorf" })
    ).click();
    // The new citation waits for its page, with the cursor in the field.
    await expect(
      textbox(
        page,
        t("persons:evidence.pageOf", { source: "Kirchenbuch Testdorf" })
      )
    ).toBeFocused();
    await page.keyboard.type("S. 7");
    // The birth, already cited once, unfolds its citations at its mark and
    // takes the same entry with one press.
    await button(
      eventRow(page, BIRTH),
      t("persons:evidence.mark", { claim: BIRTH, count: 1 })
    ).click();
    await button(
      eventRow(page, BIRTH),
      t("persons:evidence.addFor", { claim: BIRTH })
    ).click();
    await byRoleStarting(
      eventRow(page, BIRTH),
      "button",
      t("persons:evidence.sameAs", { claim: parents })
    ).click();
    await saveRecord(page, WALTER);

    await app.reopen();
    await expect(
      button(page, t("persons:evidence.mark", { claim: parents, count: 1 }))
    ).toBeVisible();
    const sources = region(page, t("persons:panels.tab.sources"));
    await expect(sources.getByText("Kirchenbuch Testdorf")).toBeVisible();
    await expect(sources.getByText(`${parents}, S. 7`)).toBeVisible();
    await expect(sources.getByText(`${BIRTH}, S. 7`)).toBeVisible();
  }
);

e2e("a new death is cited before the page is saved", async (app) => {
  const page = await openEdit(app);
  await removeEvent(page, DEATH);
  await saveRecord(page, WALTER);

  await openEdit(app);
  await button(life(page), DEATH).click();
  const death = eventRow(page, DEATH);
  await textbox(death, t("domain:date.label")).fill("1917");
  // Like every other new event, it can be cited at once (ADR 014).
  await button(death, t("persons:evidence.addFor", { claim: DEATH })).click();
  await combobox(page, t("persons:evidence.searchFor", { claim: DEATH })).fill(
    "Sterbebuch Testdorf"
  );
  await byRole(
    page,
    "option",
    t("persons:evidence.create", { title: "Sterbebuch Testdorf" })
  ).click();
  await saveRecord(page, WALTER);

  await app.reopen();
  await expect(told(page, DEATH)).toContainText("1917");
  await expect(told(page, DEATH)).toContainText(
    t("persons:timeline.sourceCount", { count: 1 })
  );
});

e2e("the citation used last is offered on the next person", async (app) => {
  const page = await openEdit(app);
  const parents = t("persons:evidence.claim.parents");
  await button(page, t("persons:evidence.addFor", { claim: parents })).click();
  await combobox(
    page,
    t("persons:evidence.searchFor", { claim: parents })
  ).fill("Stammbaum Testdorf");
  await byRole(
    page,
    "option",
    t("persons:evidence.create", { title: "Stammbaum Testdorf" })
  ).click();
  await page.keyboard.type("linker Ast");
  await saveRecord(page, WALTER);

  await openEdit(app, "Johann Gottlieb Lindner");
  await button(page, t("persons:evidence.addFor", { claim: parents })).click();
  await byRoleStarting(page, "button", t("persons:evidence.lastUsed")).click();
  await saveRecord(page, "Johann Gottlieb Lindner");

  await app.reopen();
  const sources = region(page, t("persons:panels.tab.sources"));
  await expect(sources.getByText(`${parents}, linker Ast`)).toBeVisible();
  // One entry in the source, proving both.
  await sources
    .getByRole("link", { exact: true, name: "Stammbaum Testdorf" })
    .click();
  await expect(pageTitle(page, "Stammbaum Testdorf")).toBeVisible();
  const entries = region(page, t("sources:citations.title"));
  await expect(byRole(entries, "listitem", "linker Ast")).toHaveCount(1);
  await expect(
    byRole(entries, "listitem", "linker Ast").getByRole("link")
  ).toHaveCount(2);
});
