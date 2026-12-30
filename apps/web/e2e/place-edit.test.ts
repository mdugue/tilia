import type { Locator, Page } from "@playwright/test";

import type { App } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import {
  button,
  byRole,
  byRoleStarting,
  combobox,
  dialog,
  menuItem,
  pageTitle,
  question,
  region,
  textbox,
  titleField,
} from "./harness/query";
import {
  askToDelete,
  choose,
  clearPicker,
  openEditPage,
  openRoute,
  pickFiles,
  saveRecord,
} from "./harness/steps";
import { t } from "./harness/text";

const LINDENTHAL = "Lindenthal";

const placeRoute = (app: App, name = LINDENTHAL): string =>
  `/places/${app.demo.placeId(name)}`;

const openEdit = async (app: App, name = LINDENTHAL): Promise<Page> =>
  await openEditPage(app, placeRoute(app, name), name);

/** The place's own name: the field in the page's heading. */
const nameField = (page: Page) => titleField(page, t("places:fields.name"));

const furtherNames = (page: Page) => region(page, t("places:names.title"));

e2e("name, kind and parent of a place are saved", async (app) => {
  const page = await openEdit(app);
  await nameField(page).fill("Lindenthal an der Elbe");
  await choose(
    combobox(page, t("places:fields.type")),
    t("domain:placeType.city")
  );
  await choose(combobox(page, t("places:fields.parent")), "Sachsen", "Sachsen");
  await expect(
    page.getByText(t("registers:record.changes", { count: 3 }))
  ).toBeVisible();
  await saveRecord(page, "Lindenthal an der Elbe");

  await app.reload();
  await expect(pageTitle(page, "Lindenthal an der Elbe")).toBeVisible();
  const path = page.getByRole("paragraph").filter({ hasText: "›" });
  await expect(path).toContainText(t("domain:placeType.city"));
  await expect(path.getByRole("link")).toHaveText(["Sachsen", "Deutschland"]);
});

e2e("pasted coordinates and the GOV id are saved", async (app) => {
  const page = await openEdit(app, "Leipzig");
  await textbox(page, t("places:fields.position")).fill("51,34° N 12,37° E");
  await textbox(page, t("places:fields.govId")).fill("LEIZIGJO61BI");
  await saveRecord(page, "Leipzig");

  await app.reopen();
  const details = region(page, t("places:sections.details"));
  await expect(details.getByRole("definition")).toHaveText([
    "51.34, 12.37",
    "LEIZIGJO61BI",
  ]);
});

e2e("coordinates that do not read are not saved", async (app) => {
  const page = await openEdit(app);
  await textbox(page, t("places:fields.position")).fill("123, 13");
  await button(page, t("registers:record.done")).click();
  await expect(page.getByText(t("places:problems.position"))).toBeVisible();
  await expect(button(page, t("registers:record.done"))).toBeVisible();
});

/** Wrocław as the lookup service answers. */
const WROCLAW = {
  address: {
    city: "Breslau",
    country: "Polen",
    country_code: "pl",
    state: "Woiwodschaft Niederschlesien",
  },
  addresstype: "city",
  category: "boundary",
  display_name: "Breslau, Woiwodschaft Niederschlesien, Polen",
  lat: "51.1089776",
  lon: "17.0326689",
  name: "Breslau",
  namedetails: { name: "Wrocław", "name:de": "Breslau" },
};

/** Answers for the two hosts a lookup asks; returns what was looked up. */
const answerLookup = async (page: Page): Promise<string[]> => {
  const asked: string[] = [];
  const headers = { "access-control-allow-origin": "*" };
  await page
    .context()
    .route("https://urahn.app/place-lookup.json", async (route) => {
      await route.fulfill({
        headers,
        json: { endpoint: "https://nominatim.openstreetmap.org/search" },
      });
    });
  await page
    .context()
    .route("https://nominatim.openstreetmap.org/**", async (route) => {
      asked.push(new URL(route.request().url()).searchParams.get("q") ?? "");
      await route.fulfill({ headers, json: [WROCLAW] });
    });
  return asked;
};

const lookUp = async (scope: Page | Locator): Promise<void> => {
  await byRoleStarting(scope, "button", t("places:geocode.search")).click();
  await byRole(scope, "list", t("places:geocode.results"))
    .getByRole("button")
    .click();
};

e2e(
  "a new place is looked up and gets kind, parents, coordinates and names",
  { route: "/places" },
  async (app) => {
    const { page } = app;
    const asked = await answerLookup(page);
    await button(page, t("places:new.action")).click();
    const creator = dialog(page, t("places:new.title"));
    await textbox(creator, t("places:fields.name")).fill("Breslau");
    await lookUp(creator);
    await expect(
      creator.getByText(
        t("places:new.around", {
          places: "Woiwodschaft Niederschlesien, Polen",
        })
      )
    ).toBeVisible();
    // Another hit replaces the first one, and is asked for without it.
    await lookUp(creator);
    await button(creator, t("common:actions.create")).click();

    await expect(pageTitle(page, "Breslau")).toBeVisible();
    await app.reopen();
    await expect(pageTitle(page, "Breslau")).toBeVisible();
    const path = page.getByRole("paragraph").filter({ hasText: "›" });
    await expect(path).toContainText(t("domain:placeType.city"));
    await expect(path.getByRole("link")).toHaveText([
      "Woiwodschaft Niederschlesien",
      "Polen",
    ]);
    await expect(
      region(page, t("places:sections.details")).getByText("51.10898, 17.03267")
    ).toBeVisible();
    await expect(
      byRole(furtherNames(page), "listitem", "Wrocław")
    ).toBeVisible();
    expect(asked).toStrictEqual(["Breslau", "Breslau"]);
  }
);

e2e(
  "another name for a new place drops what was looked up",
  { route: "/places" },
  async (app) => {
    const { page } = app;
    await answerLookup(page);
    await button(page, t("places:new.action")).click();
    const creator = dialog(page, t("places:new.title"));
    const name = textbox(creator, t("places:fields.name"));
    const kind = combobox(creator, t("places:fields.type"));
    await name.fill("Breslau");
    await lookUp(creator);
    await expect(kind).toContainText(t("domain:placeType.city"));

    await name.fill("Liegnitz");
    await expect(kind).toContainText(t("domain:placeType.village"));
    await button(creator, t("common:actions.create")).click();
    await expect(pageTitle(page, "Liegnitz")).toBeVisible();
    await expect(page.getByText("51.10898, 17.03267")).toHaveCount(0);
    await expect(byRole(page.getByRole("main"), "link", "Polen")).toHaveCount(
      0
    );
  }
);

e2e("what a lookup has just filled is not offered again", async (app) => {
  const page = await openEdit(app);
  await answerLookup(page);
  const parent = combobox(page, t("places:fields.parent"));
  await clearPicker(parent);
  await lookUp(page);
  await expect(parent).toHaveValue(/Niederschlesien/u);
  const offer = (field: string) =>
    button(page, t("places:geocode.takeNamed", { field: t(field) }));
  await expect(offer("places:fields.position")).toBeVisible();
  await expect(offer("places:fields.parent")).toBeHidden();
});

e2e("a lookup keeps what is entered and offers the rest", async (app) => {
  const page = await openEdit(app);
  await answerLookup(page);
  const position = textbox(page, t("places:fields.position"));
  const before = await position.inputValue();
  await lookUp(page);
  await expect(byRole(furtherNames(page), "listitem", "Wrocław")).toBeVisible();
  await expect(position).toHaveValue(before);

  await button(
    page,
    t("places:geocode.takeNamed", { field: t("places:fields.position") })
  ).click();
  await expect(position).toHaveValue("51.10898, 17.03267");
  await saveRecord(page, LINDENTHAL);

  await app.reopen();
  await expect(
    region(page, t("places:sections.details")).getByText("51.10898, 17.03267")
  ).toBeVisible();
  await expect(
    page.getByRole("main").getByRole("link", { exact: true, name: "Sachsen" })
  ).toBeVisible();
});

e2e("a place without a name is not saved", async (app) => {
  const page = await openEdit(app);
  await nameField(page).fill("  ");
  await button(page, t("registers:record.done")).click();
  await expect(page.getByText(t("places:problems.name"))).toBeVisible();
  await expect(button(page, t("registers:record.done"))).toBeVisible();
});

e2e("a place can be moved to the top level", async (app) => {
  const page = await openEdit(app);
  await clearPicker(combobox(page, t("places:fields.parent")));
  await saveRecord(page, LINDENTHAL);

  await app.reopen();
  await expect(pageTitle(page, LINDENTHAL)).toBeVisible();
  await expect(
    page.getByRole("main").getByRole("link", { exact: true, name: "Sachsen" })
  ).toHaveCount(0);
});

e2e("a historical name is added and another one changed", async (app) => {
  const page = await openEdit(app);
  const names = furtherNames(page);
  await button(names, t("places:names.add")).click();
  const added = byRole(names, "listitem", t("places:names.name"));
  await textbox(added, t("places:names.name")).fill("Lipová");
  const lipova = byRole(names, "listitem", "Lipová");
  await textbox(lipova, t("places:names.language")).fill("cs");
  await textbox(lipova, t("places:names.period")).fill("von 1650 bis 1700");
  await textbox(
    byRole(names, "listitem", "Lyndental"),
    t("places:names.name")
  ).fill("Lyndenthal");
  await saveRecord(page, LINDENTHAL);

  await app.reopen();
  await expect(byRole(names, "listitem", "Lipová")).toContainText("1650");
  await expect(byRole(names, "listitem", "Lipová")).toContainText("cs");
  await expect(byRole(names, "listitem", "Lyndenthal")).toBeVisible();
});

e2e("a historical name is removed, or kept after all", async (app) => {
  const page = await openEdit(app);
  const names = furtherNames(page);
  const remove = button(
    names,
    t("places:names.removeNamed", { name: "Lyndental" })
  );
  await remove.click();
  await button(names, t("registers:record.restore")).click();
  await expect(page.getByText(t("registers:record.noChanges"))).toBeVisible();
  await remove.click();
  await saveRecord(page, LINDENTHAL);

  await app.reopen();
  await expect(
    region(page, t("places:sections.details")).getByText("51.03")
  ).toBeVisible();
  await expect(page.getByText("Lyndental")).toHaveCount(0);
});

e2e("a further name without text is not saved", async (app) => {
  const page = await openEdit(app);
  await button(furtherNames(page), t("places:names.add")).click();
  await button(page, t("registers:record.done")).click();
  await expect(page.getByText(t("places:problems.emptyName"))).toBeVisible();
  await expect(button(page, t("registers:record.done"))).toBeVisible();
});

e2e("a note on a place is added and removed again", async (app) => {
  const page = await openEdit(app);
  const notes = region(page, t("registers:panels.notes"));
  await textbox(notes, t("persons:panels.notes.new")).fill(
    "Kirchenbücher ab 1650 erhalten."
  );
  await saveRecord(page, LINDENTHAL);
  await app.reopen();
  await expect(
    notes.getByText("Kirchenbücher ab 1650 erhalten.")
  ).toBeVisible();

  await openEdit(app);
  await button(notes, t("persons:panels.notes.delete")).click();
  await saveRecord(page, LINDENTHAL);
  await app.reopen();
  await expect(
    region(page, t("places:sections.details")).getByText("51.03")
  ).toBeVisible();
  await expect(page.getByText("Kirchenbücher ab 1650 erhalten.")).toHaveCount(
    0
  );
});

e2e(
  "a new place is created inside another",
  { route: "/places" },
  async (app) => {
    const { page } = app;
    await button(page, t("places:new.action")).click();
    const creator = dialog(page, t("places:new.title"));
    await textbox(creator, t("places:fields.name")).fill("Meißen");
    await choose(
      combobox(creator, t("places:fields.type")),
      t("domain:placeType.city")
    );
    await choose(
      combobox(creator, t("places:fields.parent")),
      "Sachsen",
      "Sachsen"
    );
    await button(creator, t("common:actions.create")).click();

    await expect(pageTitle(page, "Meißen")).toBeVisible();
    await app.reopen();
    await expect(pageTitle(page, "Meißen")).toBeVisible();
    await expect(
      page.getByRole("main").getByRole("link", { exact: true, name: "Sachsen" })
    ).toBeVisible();
  }
);

e2e(
  "a place is deleted; its events lose the place, places below move up",
  async (app) => {
    const page = await openRoute(app, placeRoute(app), LINDENTHAL);
    await askToDelete(page);
    const asked = question(
      page,
      t("places:delete.title", { name: LINDENTHAL })
    );
    await expect(asked).toContainText(
      t("places:delete.children", { count: 1 })
    );
    await button(asked, t("common:actions.delete")).click();
    await expect(pageTitle(page, LINDENTHAL)).toBeHidden();

    await app.goto(placeRoute(app));
    await expect(pageTitle(page, t("registers:record.missing"))).toBeVisible();
    await app.goto(placeRoute(app, "Kirche St. Nikolai"));
    await expect(
      page
        .getByRole("main")
        .getByRole("link", { exact: true, name: "Amt Lindenthal" })
    ).toBeVisible();
  }
);

e2e("the place register says which older name it found", async (app) => {
  const page = await openRoute(app, "/places", t("places:title"));
  await byRole(page, "searchbox", t("places:search")).fill("Lyndental");

  await expect(
    page.getByText(`${t("registers:search.origin.name")} · Lyndental`, {
      exact: true,
    })
  ).toBeVisible();
  await expect(
    page.getByText(t("places:matches", { count: 1 }), { exact: true })
  ).toBeVisible();
});

e2e(
  "the place register opens every branch, down to the churches",
  async (app) => {
    const page = await openRoute(app, "/places", t("places:title"));
    const tree = byRole(page, "tree", t("places:tree.label"));
    // Four levels down, without a click: country, state, village, church.
    const church = byRoleStarting(tree, "treeitem", "Kirche St. Nikolai");
    await expect(church).toBeVisible();

    await church.getByText("Kirche St. Nikolai", { exact: true }).click();
    await expect(pageTitle(page, "Kirche St. Nikolai")).toBeVisible();
  }
);

e2e(
  "the place register shows a flat list from its options and keeps it",
  async (app) => {
    const page = await openRoute(app, "/places", t("places:title"));
    await expect(byRole(page, "tree", t("places:tree.label"))).toBeVisible();
    await byRole(page, "searchbox", t("places:search")).fill("Lyndental");

    await button(page, t("common:actions.options")).click();
    await byRole(page, "radio", t("places:mode.list")).click();
    await page.keyboard.press("Escape");
    const table = byRole(page, "table", t("places:tree.label"));
    const found = table.getByRole("row").filter({ hasText: LINDENTHAL });
    // Until the search has narrowed the list, "Amt Lindenthal" is in it too.
    await expect(found).toHaveCount(1);

    await found.click();
    await expect(pageTitle(page, LINDENTHAL)).toBeVisible();
    await page.goBack();
    await expect(pageTitle(page, t("places:title"))).toBeVisible();
    await expect(byRole(page, "searchbox", t("places:search"))).toHaveValue(
      "Lyndental"
    );
    await expect(byRole(page, "table", t("places:tree.label"))).toBeVisible();
  }
);

e2e(
  "the searches at other websites follow the name being typed",
  async (app) => {
    const page = await openEdit(app);
    const searches = region(page, t("places:research.title"));
    const matricula = byRole(searches, "link", t("places:research.matricula"));
    await expect(matricula).toHaveAttribute(
      "href",
      "https://data.matricula-online.eu/de/suchen/?place=Lindenthal"
    );

    await nameField(page).fill("Lindenau");
    await expect(matricula).toHaveAttribute(
      "href",
      "https://data.matricula-online.eu/de/suchen/?place=Lindenau"
    );
  }
);

// A place without coordinates is on no map: the register marks it and can
// show only those.
e2e(
  "the place register is narrowed to places without coordinates",
  async (app) => {
    const page = await openRoute(app, "/places", t("places:title"));
    const tree = byRole(page, "tree", t("places:tree.label"));
    await expect(byRoleStarting(tree, "treeitem", "Leipzig")).toBeVisible();

    await byRoleStarting(
      byRole(page, "group", t("registers:filters.presets")),
      "button",
      t("places:list.unlocated")
    ).click();
    await expect(
      byRoleStarting(tree, "treeitem", "Kirche St. Nikolai")
    ).toBeVisible();
    await expect(byRoleStarting(tree, "treeitem", "Kreuzkirche")).toBeVisible();
    // Leipzig has coordinates and nothing below it that lacks them.
    await expect(byRoleStarting(tree, "treeitem", "Leipzig")).toHaveCount(0);
  }
);

e2e("a person is found by the new name of a place", async (app) => {
  const page = await openEdit(app, "Görlitz");
  await nameField(page).fill("Zgorzelec");
  await saveRecord(page, "Zgorzelec");

  await page.keyboard.press("ControlOrMeta+k");
  const palette = dialog(page, t("shell:palette.title"));
  const search = palette.getByRole("combobox");
  const found = palette.getByRole("option", { name: "Martha Seidel" });
  await search.fill("Zgorzelec");
  await expect(found).toBeVisible();
  await search.fill("Görlitz");
  await expect(found).toHaveCount(0);
});

e2e("a note found in the search opens its place", async (app) => {
  const page = await openEdit(app);
  const notes = region(page, t("registers:panels.notes"));
  await textbox(notes, t("persons:panels.notes.new")).fill(
    "Kirchenbücher ab 1650 erhalten."
  );
  await saveRecord(page, LINDENTHAL);

  await openRoute(app, "/family/list", t("shell:nav.family"));
  await page.keyboard.press("ControlOrMeta+k");
  const palette = dialog(page, t("shell:palette.title"));
  await palette.getByRole("combobox").fill("Kirchenbücher ab 1650");
  await palette
    .getByRole("option", { name: "Kirchenbücher ab 1650 erhalten." })
    .click();
  await expect(pageTitle(page, LINDENTHAL)).toBeVisible();
});

/** Places as another program writes them: a name and nothing else. */
const PLACES_FILE = {
  buffer: Buffer.from(
    [
      "0 HEAD",
      "1 SOUR Ahnenblatt",
      "1 GEDC",
      "2 VERS 5.5.1",
      "2 FORM LINEAGE-LINKED",
      "1 CHAR UTF-8",
      ...["Freital", "Breslau", "Nirgendwo"].flatMap((place, index) => [
        `0 @I${index}@ INDI`,
        `1 NAME Anna /Tannfeld${index}/`,
        "1 BIRT",
        `2 PLAC ${place}`,
      ]),
      "0 TRLR",
      "",
    ].join("\n")
  ),
  mimeType: "text/plain",
  name: "orte.ged",
};

e2e("places from a file are completed in one step", async (app) => {
  const page = await openRoute(app, "/overview", t("shell:nav.overview"));
  await button(page, t("shell:project.menu")).click();
  await menuItem(page, t("shell:project.all")).click();
  await pickFiles(
    button(dialog(page, t("start:projects.title")), t("start:import.action")),
    [PLACES_FILE]
  );
  // The report offers it; nothing is filled until the button says so.
  await byRole(
    dialog(page, t("transfer:report.title")),
    "link",
    t("transfer:report.placesLink")
  ).click();
  await expect(pageTitle(page, t("places:complete.title"))).toBeVisible();
  const take = (name: string) =>
    byRole(page, "checkbox", t("places:complete.take", { name }));
  await expect(take("Freital")).toBeChecked();
  await expect(take("Breslau")).not.toBeChecked();
  await expect(take("Nirgendwo")).toHaveCount(0);
  // Several are called so: the likeliest is shown and waits for a yes.
  await expect(
    combobox(page, t("places:complete.choose", { name: "Breslau" }))
  ).toHaveText("Wrocław: Stadt · Niederschlesien, Polen");
  await take("Breslau").check();
  await button(page, t("places:complete.action", { count: 2 })).click();
  await expect(take("Freital")).toHaveCount(0);

  await app.reopen();
  await openRoute(app, "/places", t("shell:nav.places"));
  await page.getByText("Breslau", { exact: true }).click();
  await expect(pageTitle(page, "Breslau")).toBeVisible();
  const path = page.getByRole("paragraph").filter({ hasText: "›" });
  await expect(path.getByRole("link")).toHaveText(["Niederschlesien", "Polen"]);
  await expect(page.getByText("Wrocław", { exact: true })).toBeVisible();
});
