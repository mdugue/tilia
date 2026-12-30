import type { Page } from "@playwright/test";

import type { App } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import {
  button,
  byRole,
  dialog,
  linkStarting,
  menuItem,
  pageTitle,
  question,
  status,
  textbox,
} from "./harness/query";
import {
  askToDelete,
  createPerson,
  discardChanges,
  expectChanges,
  expectNoChanges,
  openEditPage,
  openRoute,
  pickPerson,
  saveRecord,
} from "./harness/steps";
import { t } from "./harness/text";

const WALTER = "Walter Hermann Lindner";
const SABINE = "Sabine Wolf";
const JOHANN = "Johann Christoph Lindner";

const openEdit = async (app: App, fullName: string): Promise<Page> =>
  await openEditPage(app, `/person/${app.demo.personId(fullName)}`, fullName);

/** The register's count of shown and existing rows, below the table. */
const registerCount = (page: Page, count: number) =>
  status(page, t("common:count.persons", { count }));

const fillNewPerson = async (page: Page, given: string, surname: string) => {
  await expect(pageTitle(page, t("persons:edit.newTitle"))).toBeVisible();
  await textbox(page, t("persons:name.given")).fill(given);
  await textbox(page, t("persons:name.surname")).fill(surname);
  await button(page, t("persons:edit.save")).click();
};

e2e(
  "a new person is created from the register",
  { route: "/family/list" },
  async (app) => {
    const { page } = app;
    await button(page, t("registers:persons.new")).click();
    await fillNewPerson(page, "Greta", "Neuling");

    await expect(pageTitle(page, "Greta Neuling")).toBeVisible();
    await app.reload();
    await expect(pageTitle(page, "Greta Neuling")).toBeVisible();
    await app.goto("/family/list");
    await expect(registerCount(page, 54)).toBeVisible();
  }
);

e2e("a new child is added to a person", async (app) => {
  const page = await openEdit(app, SABINE);
  await button(page, t("persons:family.addChild")).click();
  await createPerson(page, t("families:link.title.child"), "Jonas Wolf");
  await expect(linkStarting(page, "Jonas Wolf")).toBeVisible();
  await saveRecord(page, SABINE);

  await app.reopen();
  await expect(linkStarting(page, "Jonas Wolf")).toBeVisible();
  await app.goto("/family/list");
  await expect(registerCount(page, 54)).toBeVisible();
});

e2e(
  "a child from another relationship gets a family of its own",
  async (app) => {
    const page = await openEdit(app, SABINE);
    await button(page, t("persons:family.addChildApart")).click();
    await createPerson(page, t("families:link.title.child"), "Lena Wolf");
    await expect(linkStarting(page, "Lena Wolf")).toBeVisible();
    await saveRecord(page, SABINE);

    await app.reopen();
    await linkStarting(page, "Lena Wolf").click();
    await expect(pageTitle(page, "Lena Wolf")).toBeVisible();
    await byRole(page, "link", t("persons:family.openFamily")).click();
    await expect(
      pageTitle(page, `${SABINE} ∞ ${t("families:unknownPartner")}`)
    ).toBeVisible();
    await expect(linkStarting(page, "Lena Wolf")).toBeVisible();
    await expect(linkStarting(page, "Johanna Engelhardt")).toHaveCount(0);
  }
);

const WOLF_FAMILY = "Dieter Wolf ∞ Renate Brandt";

e2e("a sibling joins the parents' family", async (app) => {
  const page = await openEdit(app, SABINE);
  await button(page, t("persons:family.addSibling")).click();
  await createPerson(page, t("families:link.title.sibling"), "Thomas Wolf");
  await expect(linkStarting(page, "Thomas Wolf")).toBeVisible();
  await saveRecord(page, SABINE);

  await app.reopen();
  // Her parents come first, before her own union.
  await byRole(page, "link", t("persons:family.openFamily")).first().click();
  await expect(pageTitle(page, WOLF_FAMILY)).toBeVisible();
  await expect(linkStarting(page, "Thomas Wolf")).toBeVisible();
  await expect(linkStarting(page, SABINE).first()).toBeVisible();
});

e2e(
  "a person given both parents one by one joins their family",
  { route: "/family/list" },
  async (app) => {
    const { page } = app;
    await button(page, t("registers:persons.new")).click();
    await fillNewPerson(page, "Thomas", "Wolf");
    await expect(pageTitle(page, "Thomas Wolf")).toBeVisible();
    await button(page, t("registers:record.edit")).click();
    await button(page, t("persons:family.addParent")).click();
    await pickPerson(page, t("families:link.title.parent"), "Wolf, Dieter");
    await expect(dialog(page, t("families:link.title.parent"))).toBeHidden();
    await button(page, t("persons:family.addParent")).click();
    await pickPerson(page, t("families:link.title.parent"), "Brandt, Renate");
    await expect(dialog(page, t("families:link.title.parent"))).toBeHidden();
    await saveRecord(page, "Thomas Wolf");

    await app.reopen();
    await byRole(page, "link", t("persons:family.openFamily")).click();
    await expect(pageTitle(page, WOLF_FAMILY)).toBeVisible();
    await expect(linkStarting(page, SABINE).first()).toBeVisible();
    await expect(linkStarting(page, "Thomas Wolf")).toBeVisible();
  }
);

e2e("a new partner is added to a person", async (app) => {
  const page = await openEdit(app, SABINE);
  await button(page, t("persons:family.addPartner")).click();
  await createPerson(page, t("families:link.title.partner"), "Tom Hartwig");
  await expect(linkStarting(page, "Tom Hartwig")).toBeVisible();
  await saveRecord(page, SABINE);

  await app.reopen();
  await expect(linkStarting(page, "Tom Hartwig")).toBeVisible();
});

e2e("a new partner typed with geb. gets the birth name first", async (app) => {
  const page = await openEdit(app, SABINE);
  await button(page, t("persons:family.addPartner")).click();
  await createPerson(
    page,
    t("families:link.title.partner"),
    "Maria Schröder geb. Müller"
  );
  await expect(linkStarting(page, "Maria Müller")).toBeVisible();
  await saveRecord(page, SABINE);

  await linkStarting(page, "Maria Müller").click();
  await expect(pageTitle(page, "Maria Müller")).toBeVisible();
  await expect(
    page.getByText(`${t("domain:nameType.married")} Maria Schröder`, {
      exact: true,
    })
  ).toBeVisible();
});

e2e(
  "Enter in the person search links nobody before a name is typed",
  async (app) => {
    const page = await openEdit(app, SABINE);
    await button(page, t("persons:family.addPartner")).click();
    const picker = dialog(page, t("families:link.title.partner"));
    await expect(picker.getByRole("combobox")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(picker).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(picker).toBeHidden();
    await expectNoChanges(page);
  }
);

e2e(
  "Enter after a name that only begins someone's creates a new person",
  async (app) => {
    const page = await openEdit(app, SABINE);
    await button(page, t("persons:family.addSibling")).click();
    const picker = dialog(page, t("families:link.title.sibling"));
    // "Johann Gottlieb Lindner" is found, but is not who was typed.
    await picker.getByRole("combobox").fill("Johann Lindner");
    await expect(
      byRole(
        picker,
        "option",
        t("common:personPicker.create", { name: "Johann Lindner" })
      )
    ).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("Enter");
    await expect(picker).toBeHidden();
    await expect(linkStarting(page, "Johann Lindner")).toBeVisible();
  }
);

e2e("Enter after a whole name links that person", async (app) => {
  const page = await openEdit(app, JOHANN);
  await button(page, t("persons:family.addParent")).click();
  const picker = dialog(page, t("families:link.title.parent"));
  await picker.getByRole("combobox").fill("Michael Sommer");
  await page.keyboard.press("Enter");
  await expect(picker).toBeHidden();
  await expect(linkStarting(page, "Michael Sommer")).toBeVisible();
  await expectChanges(page, 1);
});

e2e("an existing person is linked as a parent", async (app) => {
  const page = await openEdit(app, JOHANN);
  await button(page, t("persons:family.addParent")).click();
  await pickPerson(page, t("families:link.title.parent"), "Sommer, Michael");
  await expect(dialog(page, t("families:link.title.parent"))).toBeHidden();
  await expect(linkStarting(page, "Michael Sommer")).toBeVisible();
  await saveRecord(page, JOHANN);

  await app.reopen();
  await expect(linkStarting(page, "Michael Sommer")).toBeVisible();
});

e2e("a relative and a typed name are saved in one go", async (app) => {
  const page = await openEdit(app, SABINE);
  await textbox(
    page.getByRole("heading", { level: 2 }),
    t("persons:name.surname")
  ).fill("Wolff");
  await button(page, t("persons:family.addChild")).click();
  await createPerson(page, t("families:link.title.child"), "Jonas Wolff");
  await expect(
    page.getByText(t("registers:record.changes", { count: 2 }))
  ).toBeVisible();
  await saveRecord(page, "Sabine Wolff");

  await app.reopen();
  await expect(pageTitle(page, "Sabine Wolff")).toBeVisible();
  await expect(linkStarting(page, "Jonas Wolff")).toBeVisible();
});

e2e("a relative added by mistake is gone with Cancel", async (app) => {
  const page = await openEdit(app, SABINE);
  await button(page, t("persons:family.addChild")).click();
  await createPerson(page, t("families:link.title.child"), "Jonas Wolf");
  await expect(linkStarting(page, "Jonas Wolf")).toBeVisible();
  await button(page, t("registers:record.discard.confirm")).click();
  await discardChanges(page);
  await expect(button(page, t("registers:record.edit"))).toBeVisible();
  await expect(linkStarting(page, "Jonas Wolf")).toHaveCount(0);

  // The person who was created on the way is not in the tree either.
  await app.goto("/family/list");
  await expect(registerCount(page, 53)).toBeVisible();
});

e2e("a person is deleted from the profile", async (app) => {
  const page = await openRoute(
    app,
    `/person/${app.demo.personId(WALTER)}`,
    WALTER
  );
  await askToDelete(page);
  const asked = question(
    page,
    t("persons:header.deleteTitle", { name: WALTER })
  );
  await button(asked, t("common:actions.delete")).click();

  await expect(pageTitle(page, t("shell:nav.family"))).toBeVisible();
  await expect(registerCount(page, 52)).toBeVisible();
  await app.goto(`/person/${app.demo.personId(WALTER)}`);
  await expect(pageTitle(page, t("persons:detail.notFound"))).toBeVisible();
});

e2e("another person becomes the home person, and back", async (app) => {
  const page = await openRoute(
    app,
    `/person/${app.demo.personId(WALTER)}`,
    WALTER
  );
  await button(page, t("common:actions.more")).click();
  await menuItem(page, t("persons:header.setHome")).click();
  // No question: nothing in the data changes. The toast, not the line
  // ui-sdk reads out to screen readers with the same text.
  const toasts = page.getByRole("region");
  await expect(
    toasts.getByText(t("persons:header.homeSet", { name: WALTER }))
  ).toBeVisible();
  await button(page, t("common:actions.more")).click();
  await expect(menuItem(page, t("persons:header.isHome"))).toBeVisible();
  await page.keyboard.press("Escape");

  await button(
    toasts,
    t("persons:header.homeBack", { name: "Sabine Wolf" })
  ).click();
  await button(page, t("common:actions.more")).click();
  await expect(menuItem(page, t("persons:header.setHome"))).toBeVisible();
});

e2e(
  "a relationship outside the family is added, named and saved",
  async (app) => {
    const page = await openEdit(app, JOHANN);
    await button(page, t("persons:ties.add")).click();
    await pickPerson(page, t("persons:ties.pickTitle"), "Sommer, Michael");
    await textbox(
      page,
      t("persons:ties.words", { name: "Michael Sommer" })
    ).fill("Pflegekind");
    await saveRecord(page, JOHANN);

    await app.reopen();
    // Ties in words of their own make a group under those words.
    const group = page.getByRole("region", { exact: true, name: "Pflegekind" });
    await expect(linkStarting(group, "Michael Sommer")).toBeVisible();

    // The other side reads it too.
    await linkStarting(page, "Michael Sommer").click();
    await expect(pageTitle(page, "Michael Sommer")).toBeVisible();
    await expect(
      page.getByText(t("persons:ties.of", { relation: "Pflegekind" }), {
        exact: true,
      })
    ).toBeVisible();
  }
);

e2e("the circle names a witness, who then becomes a person", async (app) => {
  const gottlieb = "Johann Gottlieb Lindner";
  const page = await openEdit(app, gottlieb);
  // Carl Friedrich stood godfather at the baptism; not close family.
  const godparents = page.getByRole("region", {
    exact: true,
    name: t("persons:circle.groups.godparent"),
  });
  await expect(
    linkStarting(godparents, "Carl Friedrich Lindner")
  ).toBeVisible();

  const krause = "Johann Samuel Krause";
  await button(page, t("persons:circle.createNamed", { name: krause })).click();
  await saveRecord(page, gottlieb);

  await app.reopen();
  // He stood at the wedding, so he is among its witnesses.
  const witnesses = page.getByRole("region", {
    exact: true,
    name: t("persons:circle.groups.witnessWedding"),
  });
  await linkStarting(witnesses, krause).click();
  await expect(pageTitle(page, krause)).toBeVisible();
});

// Renate married Jürgen Peschel in 1975, when Sabine was nine. Whether she
// grew up with them is said in the same words on all three pages.
const RENATE = "Renate Brandt";
const JURGEN = "Jürgen Peschel";

const raisedSwitch = (page: Page, words: string) =>
  byRole(
    page,
    "switch",
    t("persons:family.raisedWithLabel", { name: SABINE, words })
  );

e2e(
  "where a step-child grew up is set and taken back on every page",
  async (app) => {
    const words = t("persons:family.raisedWith", {
      names: `${JURGEN} und ${RENATE}`,
    });
    const page = await openEdit(app, SABINE);
    await raisedSwitch(page, words).click();
    await expect(raisedSwitch(page, words)).toBeChecked();
    await saveRecord(page, SABINE);

    // The step-father: the same words, and the same switch.
    await app.goto(`/person/${app.demo.personId(JURGEN)}`);
    await expect(pageTitle(page, JURGEN)).toBeVisible();
    await expect(page.getByText(words, { exact: true })).toBeVisible();

    // The mother: Sabine stands among her children once.
    await app.goto(`/person/${app.demo.personId(RENATE)}`);
    await expect(pageTitle(page, RENATE)).toBeVisible();
    await expect(page.getByText(words, { exact: true })).toBeVisible();
    await openEdit(app, RENATE);
    await expect(raisedSwitch(page, words)).toHaveCount(1);
    await expect(raisedSwitch(page, words)).toBeChecked();
    await raisedSwitch(page, words).click();
    await expect(raisedSwitch(page, words)).not.toBeChecked();
    await saveRecord(page, RENATE);

    await app.reopen();
    await expect(pageTitle(page, RENATE)).toBeVisible();
    await expect(page.getByText(words, { exact: true })).toHaveCount(0);
    await openEdit(app, SABINE);
    await expect(raisedSwitch(page, words)).not.toBeChecked();
  }
);

// Whoever leaves a union adds nobody to it in the same step.
e2e("a union being left offers no step-child", async (app) => {
  const words = t("persons:family.raisedWith", {
    names: `${JURGEN} und ${RENATE}`,
  });
  const page = await openEdit(app, RENATE);
  await expect(raisedSwitch(page, words)).toBeVisible();
  await button(
    page,
    t("persons:edit.family.leaveUnion", { name: JURGEN })
  ).click();
  await expect(raisedSwitch(page, words)).toHaveCount(0);
});

// A brother or sister is most likely called like the family: a given name
// alone is offered with the parents' surnames, the father's first.
e2e("a new sibling is offered the family's surnames", async (app) => {
  const page = await openEdit(app, SABINE);
  await button(page, t("persons:family.addSibling")).click();
  const picker = dialog(page, t("families:link.title.sibling"));
  await picker.getByRole("combobox").fill("Emil");
  await expect(
    byRole(
      picker,
      "option",
      t("common:personPicker.create", { name: "Emil Wolf" })
    )
  ).toHaveAttribute("aria-selected", "true");
  await expect(
    byRole(picker, "option", t("common:personPicker.create", { name: "Emil" }))
  ).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(picker).toBeHidden();
  await expect(linkStarting(page, "Emil Wolf")).toBeVisible();
});

// Who stands with a group is added there: a further godparent beside the
// godparents, at the baptism they belong to.
e2e("a godparent is added where the godparents stand", async (app) => {
  const page = await openEdit(app, "Felix Engelhardt");
  const group = t("persons:circle.groups.godparent");
  const add = t("persons:ties.addTo", { group });
  await button(page, add).click();
  await pickPerson(page, add, "Sommer, Michael");
  await saveRecord(page, "Felix Engelhardt");

  await app.reopen();
  const godparents = page.getByRole("region", { exact: true, name: group });
  await expect(linkStarting(godparents, "Michael Sommer")).toBeVisible();
  await expect(linkStarting(godparents, "Stefan Peschel")).toBeVisible();
});
