import type { Locator } from "@playwright/test";

import { PHONE, routeOf } from "./harness/app";
import type { App } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import { DEMO_PERSONS } from "./harness/fixtures";
import {
  button,
  dialog,
  byRole,
  byRoleStarting,
  escapeRegExp,
  linkStarting,
  menuItem,
  pageTitle,
  region,
  textbox,
} from "./harness/query";
import {
  chooseTreeReach,
  openEditPage,
  openRoute,
  pickPerson,
  saveRecord,
} from "./harness/steps";
import { t } from "./harness/text";

// Every view of the app, opened by its address on a desktop and walked
// through on a phone, in an empty project and with page transitions.
// The harness fails a test on any uncaught error, `console.error` or
// request to another host, so "the title shows" covers more than it says.
const VIEWS = [
  ["/overview", "shell:nav.overview"],
  ["/family", "shell:nav.family"],
  ["/family/list", "shell:nav.family"],
  ["/family/list?group=families", "shell:nav.family"],
  ["/family/map", "shell:nav.family"],
  ["/family/time", "shell:nav.family"],
  ["/family/graph?all=1", "shell:nav.family"],
  ["/places", "shell:nav.places"],
  ["/sources", "shell:nav.sources"],
  ["/media", "shell:nav.media"],
  ["/kinship", "shell:nav.kinship"],
  ["/numbers", "shell:nav.numbers", "shell:numbers.title"],
  ["/sanity", "shell:nav.sanity"],
  ["/sanity/duplicates", "shell:nav.sanity"],
  ["/settings", "shell:nav.settings"],
] as const;

/** The title a view shows, where it is longer than its name in the sidebar. */
const titleOf = (view: (typeof VIEWS)[number]): string => t(view[2] ?? view[1]);

for (const view of VIEWS) {
  const [route] = view;

  e2e(
    `${route} opens on a desktop`,
    { fixture: "lindner-media", route },
    async (app) => {
      await expect(pageTitle(app.page, titleOf(view))).toBeVisible();
    }
  );
}

const walk = async (app: App): Promise<void> => {
  for (const view of VIEWS) {
    await openRoute(app, view[0], titleOf(view));
  }
};

e2e(
  "every view opens on a phone",
  { fixture: "lindner-media", viewport: PHONE },
  walk
);

e2e("an empty project opens every view", { fixture: "empty" }, walk);

// The only test with the browser's view transitions on: a broken
// transition (two elements under one name, say) shows up as an error.
e2e(
  "every view is reached through the navigation, with page transitions",
  { fixture: "lindner-media", transitions: true },
  async (app) => {
    const sidebar = app.page.getByRole("complementary").first();
    for (const view of VIEWS) {
      await byRole(sidebar, "link", t(view[1])).click();
      await expect(pageTitle(app.page, titleOf(view))).toBeVisible();
    }
  }
);

e2e("a dead link says so instead of breaking", async (app) => {
  await app.goto("/person/00000000-0000-7000-8000-000000000000");
  await expect(pageTitle(app.page, t("persons:detail.notFound"))).toBeVisible();
});

e2e("a profile leads to the person's tree", async (app) => {
  const { page } = app;
  await openRoute(
    app,
    `/person/${app.demo.personId("Johann Gottlieb Lindner")}`,
    "Johann Gottlieb Lindner"
  );
  await button(page, t("persons:detail.showInTree")).click();
  await expect(pageTitle(page, t("shell:nav.family"))).toBeVisible();
});

e2e("a profile leads to the family of the parents", async (app) => {
  const { page } = app;
  await openRoute(
    app,
    `/person/${app.demo.personId("Johann Gottlieb Lindner")}`,
    "Johann Gottlieb Lindner"
  );
  await byRole(
    region(page, t("persons:family.parents")),
    "link",
    t("persons:family.openFamily")
  ).click();
  await expect(
    pageTitle(page, "Johann Gottfried Lindner ∞ Christiana Sophia Berger")
  ).toBeVisible();
});

e2e("a person is edited on a phone", { viewport: PHONE }, async (app) => {
  const { page } = app;
  await button(page, t("shell:sidebar.open")).click();
  await byRole(page, "link", t("shell:nav.family")).click();
  await expect(pageTitle(page, t("shell:nav.family"))).toBeVisible();

  await openEditPage(
    app,
    `/person/${app.demo.personId("Sabine Wolf")}`,
    "Sabine Wolf"
  );
  await textbox(
    page.getByRole("heading", { level: 2 }),
    t("persons:name.given")
  ).fill("Sabina");
  await saveRecord(page, "Sabina Wolf");
  await app.reload();
  await expect(pageTitle(page, "Sabina Wolf")).toBeVisible();
});

e2e(
  "a phone changes the lens with one tap, and a fan asks whom it is about",
  { viewport: PHONE },
  async (app) => {
    const { page } = app;
    await openRoute(app, "/family", t("shell:nav.family"));
    const time = byRole(page, "radio", t("shell:tree.modes.time"));
    await time.click();
    await expect(time).toBeChecked();
    await expect.poll(() => routeOf(page)).toBe("/family/time");
    await byRole(page, "radio", t("shell:tree.modes.graph")).click();
    await page.keyboard.press("7");
    await expect(byRole(page, "heading", t("shell:tree.choose"))).toBeVisible();
    await expect.poll(() => routeOf(page)).toBe("/family/fan");
  }
);

e2e("a fan and a pedigree show every ancestor who is known", async (app) => {
  // Nobody in the demo is further from her: seven times "great".
  const furthest = "Johann Christoph Lindner";
  for (const lens of ["fan", "pedigree"]) {
    const page = await openRoute(
      app,
      `/family/${lens}/${app.demo.personId("Sabine Wolf")}`,
      t("shell:nav.family")
    );
    // He is among them twice, by two of his children.
    await expect(page.getByRole("link", { name: furthest })).toHaveCount(2);
  }
});

e2e(
  "the check offers only the views that find something",
  { route: "/sanity" },
  async (app) => {
    const { page } = app;
    await expect(pageTitle(page, t("sanity:title"))).toBeVisible();
    // Missing citations give the demo family hints, and only of one kind.
    await button(page, t("sanity:options.title")).click();
    await byRole(page, "switch", t("sanity:filter.missingSources")).click();
    await page.keyboard.press("Escape");

    const views = byRole(page, "group", t("registers:filters.presets"));
    const hints = byRoleStarting(
      views,
      "button",
      t("sanity:severityTitle.info")
    );
    await expect(
      byRoleStarting(views, "button", t("sanity:severityTitle.error"))
    ).toHaveCount(0);
    await hints.click();
    await expect(hints).toHaveAttribute("aria-pressed", "true");
  }
);

e2e("two persons are compared on the kinship page", async (app) => {
  const { page } = app;
  await openRoute(
    app,
    `/kinship/${app.demo.personId("Johann Gottlieb Lindner")}`,
    t("shell:nav.kinship")
  );
  await byRoleStarting(page, "button", t("kinship:personB")).click();
  await pickPerson(page, t("kinship:personB"), "Richter, Maria Rosina");
  await expect(
    page.getByText(
      t("kinship:headline", {
        a: "Johann Gottlieb Lindner",
        b: "Maria Rosina Richter",
        term: "Ehefrau",
      }),
      { exact: true }
    )
  ).toBeVisible();

  // The two are cousins as well; that way runs through their grandparents.
  const ways = page.getByRole("group", {
    exact: true,
    name: t("kinship:relationships.label"),
  });
  await byRoleStarting(ways, "button", "Cousine").click();
  const path = page.getByRole("list", {
    exact: true,
    name: t("kinship:path.label", {
      a: "Johann Gottlieb Lindner",
      b: "Maria Rosina Richter",
    }),
  });
  await expect(linkStarting(path, "Johann Lindner")).toBeVisible();
  await expect(linkStarting(path, "Anna Vogel")).toBeVisible();
});

e2e("the circle of a person is a kind of tree", async (app) => {
  const { page } = app;
  const name = "Johann Gottlieb Lindner";
  await openRoute(
    app,
    `/family/graph/${app.demo.personId(name)}`,
    t("shell:nav.family")
  );
  // In the graph, "Umfeld" puts dots under the cards of whoever has one.
  await button(page, t("graph:toolbar.options")).click();
  await button(page, t("graph:toolbar.circle")).click();
  await expect(button(page, t("graph:toolbar.circle"))).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await page.keyboard.press("Escape");
  await expect(
    page.getByText(t("graph:circle.size", { count: 3 })).first()
  ).toBeAttached();

  await chooseTreeReach(page, "circle");
  const circle = byRole(page, "group", t("graph:circle.label", { name }));
  await expect(circle).toBeVisible();
  // The neighbour of the marriage entry has no person yet: a name only.
  await expect(
    byRoleStarting(
      circle,
      "note",
      t("persons:circle.phrase", { name: "Johann Samuel Krause" })
    )
  ).toBeVisible();
  await linkStarting(circle, "Carl Friedrich Lindner").click();
  await expect(
    byRole(
      page,
      "group",
      t("graph:circle.label", { name: "Carl Friedrich Lindner" })
    )
  ).toBeVisible();
});

e2e(
  "a phone reads the circle's person from the pill on the canvas",
  { viewport: PHONE },
  async (app) => {
    const { page } = app;
    const name = "Johann Gottlieb Lindner";
    await openRoute(
      app,
      `/family/circle/${app.demo.personId(name)}`,
      t("shell:nav.family")
    );
    await byRoleStarting(page, "button", t("graph:panel.title")).click();
    await expect(dialog(page, t("graph:panel.title"))).toBeVisible();
  }
);

e2e("the figures page counts the family and names its oldest", async (app) => {
  const page = await openRoute(app, "/numbers", t("shell:numbers.title"));
  /** A figure's line: its name (the term) and its value beside it. */
  const row = (label: string) =>
    page.getByText(label, { exact: true }).locator("xpath=..");
  await expect(
    row(t("shell:numbers.persons")).getByRole("definition")
  ).toHaveText(String(DEMO_PERSONS));
  await linkStarting(
    row(t("shell:numbers.longestLife")),
    "Ilse Margarete Winkler"
  ).click();
  await expect(pageTitle(page, "Ilse Margarete Winkler")).toBeVisible();
});

e2e("a name on the figures page shows its bearers", async (app) => {
  const page = await openRoute(app, "/numbers", t("shell:numbers.title"));
  const surnames = page.getByRole("list", {
    exact: true,
    name: t("shell:numbers.surnames"),
  });
  const first = surnames.getByRole("listitem").first();
  const link = first.getByRole("link");
  // The row reads the name, then how many bear it.
  const name = (await link.textContent()) ?? "";
  const row = (await first.textContent()) ?? "";
  const count = Number(row.slice(name.length));
  await link.click();
  await expect(pageTitle(page, t("shell:nav.family"))).toBeVisible();
  await expect(
    page
      .getByText(
        t("registers:persons.count", { shown: count, total: DEMO_PERSONS }),
        { exact: true }
      )
      .first()
  ).toBeVisible();
});

e2e("find in page reaches persons the register has not drawn", async (app) => {
  const page = await openRoute(app, "/family/list", t("shell:nav.family"));
  // A person far down the register stands in for the browser's find in
  // page, though no row of theirs is drawn yet.
  const standIn = page
    .locator('[hidden="until-found"]:not(:has([hidden]))')
    .last();
  const name = (await standIn.textContent()) ?? "";
  expect(name).not.toBe("");
  const row = page.getByRole("row").filter({ hasText: name });
  await expect(row).toHaveCount(0);
  // What the browser does when its find bar matches that text.
  await standIn.dispatchEvent("beforematch");
  await expect(row).toBeInViewport();
  await expect(row).toHaveAttribute("data-found", "");
});

e2e(
  "a profile offers searches at other websites, filled from the tree",
  async (app) => {
    const page = await openRoute(
      app,
      `/person/${app.demo.personId("Maria Elisabeth Kühn")}`,
      "Maria Elisabeth Kühn"
    );
    const searches = region(page, t("persons:research.title"));
    const gedbas = byRole(searches, "link", "GEDBAS");
    await expect(gedbas).toHaveAttribute(
      "href",
      "https://gedbas.genealogy.net/search/simple?lastname=K%C3%BChn&firstname=Maria&placename=Lindenthal"
    );
    await expect(
      byRole(searches, "link", t("persons:research.sources.compgen"))
    ).toHaveAttribute(
      "href",
      "https://meta.genealogy.net/search?lastname=K%C3%BChn&placename=Lindenthal"
    );

    await gedbas.hover();
    await expect(
      byRole(
        page,
        "tooltip",
        t("common:outbound.opens", {
          fields: "Nachname, Vorname und Geburtsort",
          host: "gedbas.genealogy.net",
        })
      )
    ).toBeVisible();
  }
);

e2e("a place named on a profile leads to the place's page", async (app) => {
  const page = await openRoute(
    app,
    `/person/${app.demo.personId("Johann Christoph Lindner")}`,
    "Johann Christoph Lindner"
  );
  await byRole(page, "link", "Lindenthal, Amt Lindenthal").first().click();
  await expect(pageTitle(page, "Lindenthal")).toBeVisible();
});

// The tab, and with it the browser's history, names the page: the record
// first, then the project and the app; the settings belong to the app.
e2e("the tab names the page and its record", async (app) => {
  const name = "Sabine Wolf";
  await openRoute(app, `/person/${app.demo.personId(name)}`, name);
  await expect(app.page).toHaveTitle(new RegExp(`^${name} – .+ – Urahn$`, "u"));
  await openEditPage(app, `/person/${app.demo.personId(name)}`, name);
  await expect(app.page).toHaveTitle(
    new RegExp(`^${t("shell:pageTitle.edit", { name })} – .+ – Urahn$`, "u")
  );
  await openRoute(app, "/settings", t("shell:nav.settings"));
  await expect(app.page).toHaveTitle(`${t("shell:nav.settings")} – Urahn`);
});

// The rows of the registers, as somebody finds them there by name.
const REGISTER_ROWS: readonly {
  name: string;
  route: string;
  title: "places:title" | "shell:nav.family";
  record: (app: App) => string;
  row: (page: App["page"]) => Locator;
}[] = [
  {
    name: "a person",
    record: ({ demo }) =>
      `#/person/${demo.personId("Friedrich Wilhelm Brandt")}`,
    route: "/family/list",
    row: (page) =>
      page.getByRole("row").filter({ hasText: "Brandt, Friedrich Wilhelm" }),
    title: "shell:nav.family",
  },
  {
    name: "a family",
    record: ({ demo }) =>
      `#/families/${demo.familyId("Friedrich Wilhelm Brandt", "Elsa Marie Lindner")}`,
    route: "/family/list?group=families",
    row: (page) =>
      page.getByRole("row").filter({ hasText: "Brandt, Friedrich Wilhelm" }),
    title: "shell:nav.family",
  },
  {
    name: "a place in the tree",
    record: ({ demo }) => `#/places/${demo.placeId("Leipzig")}`,
    route: "/places",
    row: (page) =>
      byRoleStarting(page, "treeitem", "Leipzig").locator("a").first(),
    title: "places:title",
  },
];

for (const { name, record, route, row, title } of REGISTER_ROWS) {
  e2e(`${name} opens from its register in a new tab`, async (app) => {
    const page = await openRoute(app, route, t(title));
    // The project comes first in the address, so the new tab is in it too.
    const address = new RegExp(
      `#/@[^/]+${escapeRegExp(record(app).slice(1))}$`,
      "u"
    );

    const pressed = page.context().waitForEvent("page");
    await row(page).click({ modifiers: ["ControlOrMeta"] });
    await expect(await pressed).toHaveURL(address);

    // Our own menu stands where the browser's would offer it.
    const chosen = page.context().waitForEvent("page");
    await row(page).click({ button: "right" });
    await menuItem(page, t("common:actions.newTab")).click();
    await expect(await chosen).toHaveURL(address);

    // The register is still there, and a plain press opens the record here.
    await expect(pageTitle(page, t(title))).toBeVisible();
    await row(page).click();
    await expect(page).toHaveURL(address);
  });
}

e2e("only a link offers a new tab in the context menu", async (app) => {
  const page = await openRoute(app, "/family/list", t("shell:nav.family"));
  const newTab = menuItem(page, t("common:actions.newTab"));
  // The keyboard opens the menu on the row, which holds its links.
  await page
    .getByRole("row")
    .filter({ hasText: "Brandt, Friedrich Wilhelm" })
    .dispatchEvent("contextmenu");
  await expect(newTab).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(newTab).toBeHidden();

  // The empty space of a tree leads nowhere, though it is full of links.
  const name = "Friedrich Wilhelm Brandt";
  await openRoute(
    app,
    `/family/graph/${app.demo.personId(name)}`,
    t("shell:nav.family")
  );
  await byRole(page, "group", t("graph:canvas.label", { name })).dispatchEvent(
    "contextmenu"
  );
  await expect(menuItem(page, t("common:canvas.zoomIn"))).toBeVisible();
  await expect(newTab).toBeHidden();
});

/** Where something stands on the screen. */
const boxOf = async (what: Locator) => {
  const box = await what.boundingBox();
  if (!box) {
    throw new Error("Nothing to press: it is not on the screen.");
  }
  return box;
};

e2e("a press let go outside the tree does not drag it", async (app) => {
  const { page } = app;
  const name = "Friedrich Wilhelm Brandt";
  await openRoute(
    app,
    `/family/graph/${app.demo.personId(name)}`,
    t("shell:nav.family")
  );
  const canvas = byRole(page, "group", t("graph:canvas.label", { name }));
  const person = linkStarting(canvas, name);
  await expect(person).toBeVisible();
  const before = await boxOf(person);
  const frame = await boxOf(canvas);
  const at = {
    x: before.x + before.width / 2,
    y: before.y + before.height / 2,
  };

  // Over the edge in one go, as a quick hand does it.
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.mouse.move(frame.x + frame.width / 2, frame.y - 20);
  await page.mouse.up();
  await page.mouse.move(at.x + 80, at.y + 60, { steps: 4 });
  await expect.poll(async () => await boxOf(person)).toStrictEqual(before);
});

e2e(
  "a row of the persons on a phone is a link",
  { viewport: PHONE },
  async (app) => {
    const page = await openRoute(app, "/family/list", t("shell:nav.family"));
    await button(page, t("registers:persons.search")).click();
    const search = byRole(page, "searchbox", t("registers:persons.search"));
    await expect(search).toBeFocused();
    await search.fill("Sabine Wolf");
    const row = linkStarting(
      byRole(page, "list", t("shell:nav.persons")),
      "Wolf, Sabine"
    );
    await expect(row).toHaveAttribute(
      "href",
      new RegExp(`^#/@[^/]+/person/${app.demo.personId("Sabine Wolf")}$`, "u")
    );
    await row.click();
    await expect(pageTitle(page, "Sabine Wolf")).toBeVisible();
  }
);
