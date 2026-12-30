import type { Page } from "@playwright/test";

import { PHONE, routeOf } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import { DEMO_PERSONS } from "./harness/fixtures";
import {
  button,
  byRole,
  linkStarting,
  pageTitle,
  region,
  status,
} from "./harness/query";
import { chooseTreeReach, openRoute, treeReach } from "./harness/steps";
import { t } from "./harness/text";

// "Familie": the list, the trees, the map and the time are ways to look at
// the same persons. What is searched, the person in the centre and the year
// go along from one to the next.

const SABINE = "Sabine Wolf";
const JOHANNA = "Johanna Engelhardt";
const EMILIE = "Emilie Auguste Lindner";

/** How many persons the next change of view lets fly. Their layer is there for less than half a second. */
const personsInFlight = async (page: Page): Promise<number> =>
  await page.evaluate(async () => {
    const { promise, resolve } = Promise.withResolvers<number>();
    new MutationObserver((changes, observer) => {
      for (const node of changes.flatMap(({ addedNodes }) => [...addedNodes])) {
        if (node instanceof Element && node.matches(".urahn-flight")) {
          observer.disconnect();
          resolve(node.querySelectorAll(".urahn-flight-shape").length);
        }
      }
    }).observe(document.body, { childList: true });
    return await promise;
  });

e2e("a marriage among everybody says when it was", async (app) => {
  const page = await openRoute(app, "/family/graph", t("shell:nav.family"));
  await button(
    page,
    "Ehe 1755: Georg Heinrich Richter & Anna Dorothea Lindner"
  ).click();
  // Nobody is chosen: the card is about the two alone.
  await expect(button(page, t("persons:family.openFamily"))).toBeVisible();
  await expect(
    page.getByText("Georg Heinrich Richter ∞ Anna Dorothea Lindner")
  ).toBeVisible();
});

e2e("a search goes along from the list into the tree", async (app) => {
  const page = await openRoute(app, "/family/list", t("shell:nav.family"));
  const search = byRole(page, "searchbox", t("registers:persons.search"));
  await search.fill(EMILIE);
  const row = page.getByRole("row").filter({ hasText: "Lindner, Emilie" });
  await expect(row).toBeVisible();
  await expect(
    status(
      page,
      t("registers:persons.count", { shown: 1, total: DEMO_PERSONS })
    )
  ).toBeVisible();

  await byRole(page, "radio", t("shell:tree.modes.graph")).click();
  await expect(search).toHaveValue(EMILIE);
  // Everybody stays in the tree. The first press chooses somebody among them,
  // the next one on the same person opens their profile.
  const everyone = byRole(
    page,
    "group",
    t("graph:all.label", { count: DEMO_PERSONS })
  );
  await linkStarting(everyone, EMILIE).click();
  await expect
    .poll(() => routeOf(page))
    .toBe(`/family/graph/${app.demo.personId(EMILIE)}?all=1`);
  await expect(treeReach(page, "all")).toBeChecked();
  await linkStarting(everyone, EMILIE).click();
  await expect(pageTitle(page, EMILIE)).toBeVisible();
});

e2e("the family opens with everybody, and nobody is chosen", async (app) => {
  const page = await openRoute(app, "/family/graph", t("shell:nav.family"));
  await expect(
    byRole(page, "group", t("graph:all.label", { count: DEMO_PERSONS }))
  ).toBeVisible();
  const everybody = button(page, t("shell:tree.everybody"));
  await expect(everybody).toHaveCount(0);
  await byRole(page, "radio", t("shell:tree.modes.time")).click();
  const lives = region(page, t("graph:time.label"));
  await expect(linkStarting(lives, EMILIE)).toBeVisible();
  await expect(everybody).toHaveCount(0);
});

e2e(
  "Back from the tree marks the list, and the tree opens anew",
  async (app) => {
    const page = await openRoute(app, "/family/list", t("shell:nav.family"));
    const list = byRole(page, "radio", t("shell:tree.modes.list"));
    const tree = byRole(page, "radio", t("shell:tree.modes.graph"));
    const everyone = byRole(
      page,
      "group",
      t("graph:all.label", { count: DEMO_PERSONS })
    );
    await expect(list).toBeChecked();
    await tree.click();
    await expect(everyone).toBeVisible();
    await expect(tree).toBeChecked();

    await page.goBack();
    await expect(
      page.getByRole("row").filter({ hasText: "Lindner, Emilie" })
    ).toBeVisible();
    await expect(list).toBeChecked();
    await tree.click();
    await expect(everyone).toBeVisible();
    await expect(tree).toBeChecked();
  }
);

e2e("a pedigree asks for its person, who can be let go again", async (app) => {
  const page = await openRoute(app, "/family/graph", t("shell:nav.family"));
  await page.keyboard.press("8");
  await expect(byRole(page, "heading", t("shell:tree.choose"))).toBeVisible();
  await page.getByRole("combobox").fill(EMILIE);
  await page.getByRole("option", { name: /Lindner, Emilie/u }).click();
  await expect
    .poll(() => routeOf(page))
    .toBe(`/family/pedigree/${app.demo.personId(EMILIE)}`);

  // The person goes along until somebody wants to see everybody again.
  await byRole(page, "radio", t("shell:tree.modes.time")).click();
  await expect
    .poll(() => routeOf(page))
    .toBe(`/family/time/${app.demo.personId(EMILIE)}`);
  await button(page, t("shell:tree.everybody")).click();
  await expect.poll(() => routeOf(page)).toBe("/family/time");
});

e2e(
  "the time shows a life beside others, and who is searched for alone",
  async (app) => {
    const page = await openRoute(
      app,
      `/family/time/${app.demo.personId(SABINE)}`,
      t("shell:nav.family")
    );
    const lives = region(page, t("graph:time.label"));
    await expect(linkStarting(lives, SABINE)).toBeVisible();
    await expect(linkStarting(lives, JOHANNA)).toBeVisible();
    await byRole(page, "searchbox", t("registers:persons.search")).fill(
      JOHANNA
    );
    await expect(linkStarting(lives, SABINE)).toHaveCount(0);
    await linkStarting(lives, JOHANNA).click();
    await expect
      .poll(() => routeOf(page))
      .toBe(`/family/time/${app.demo.personId(JOHANNA)}`);
  }
);

e2e(
  "the many of a generation are dots until they are asked for",
  async (app) => {
    const page = await openRoute(
      app,
      `/family/time/${app.demo.personId("Tobias Hahn")}`,
      t("shell:nav.family")
    );
    const lives = region(page, t("graph:time.label"));
    await expect(linkStarting(lives, "Tobias Hahn")).toBeVisible();
    await expect(lives.getByRole("link")).toHaveCount(1);
    const heading = t("graph:time.apart", { name: "Tobias Hahn" });
    await lives.getByRole("button", { name: heading }).click();
    await expect(lives.getByRole("link")).not.toHaveCount(1);
    await button(lives, t("graph:time.fewer")).click();
    await expect(lives.getByRole("link")).toHaveCount(1);
  }
);

e2e("going nearer gives everybody a life, going back dots", async (app) => {
  const page = await openRoute(
    app,
    `/family/time/${app.demo.personId("Tobias Hahn")}`,
    t("shell:nav.family")
  );
  const lives = region(page, t("graph:time.label"));
  await expect(lives.getByRole("link")).toHaveCount(1);
  const others = lives.getByRole("button", {
    name: t("graph:time.apart", { name: "Tobias Hahn" }),
  });
  await expect(others).toBeVisible();
  const nearer = button(page, t("common:canvas.zoomIn"));
  for (let step = 0; step < 4; step += 1) {
    await nearer.click();
  }
  await expect(others).toHaveCount(0);
  await expect(lives.getByRole("link")).not.toHaveCount(1);
  // Whoever was in view still is.
  await expect(linkStarting(lives, "Tobias Hahn")).toBeInViewport();

  await button(page, t("common:canvas.fit")).click();
  await expect(others).toBeVisible();
  await expect(lives.getByRole("link")).toHaveCount(1);
});

e2e("the whole family has names close up and none from afar", async (app) => {
  const page = await openRoute(app, "/family/graph", t("shell:nav.family"));
  const everyone = byRole(
    page,
    "group",
    t("graph:all.label", { count: DEMO_PERSONS })
  );
  const fullName = everyone.getByText(SABINE, { exact: true });
  const calledBy = everyone.getByText("Sabine", { exact: true });
  await expect(calledBy).toBeVisible();
  const nearer = button(page, t("common:canvas.zoomIn"));
  for (let step = 0; step < 3; step += 1) {
    await nearer.click();
  }
  await expect(fullName).toBeAttached();
  // Everybody on a phone: there is no room for names.
  await page.setViewportSize(PHONE);
  await button(page, t("common:canvas.fit")).click();
  await expect(calledBy).toHaveCount(0);
  await expect(fullName).toHaveCount(0);
  await expect(linkStarting(everyone, SABINE)).toBeAttached();
});

e2e("Enter goes from one match to the next in the tree", async (app) => {
  const page = await openRoute(
    app,
    `/family/graph/${app.demo.personId(SABINE)}`,
    t("shell:nav.family")
  );
  const search = byRole(page, "searchbox", t("registers:persons.search"));
  await search.fill("Engelhardt");
  await expect(button(page, t("graph:found.next"))).toBeEnabled();
  await search.press("Enter");
  await expect
    .poll(() => routeOf(page))
    .not.toContain(app.demo.personId(SABINE));
  const first = routeOf(page);
  await search.press("Enter");
  await expect.poll(() => routeOf(page)).not.toBe(first);
  await search.press("Shift+Enter");
  await expect.poll(() => routeOf(page)).toBe(first);
});

e2e("a year chosen in one lens counts in the list as well", async (app) => {
  const page = await openRoute(
    app,
    `/family/time/${app.demo.personId(EMILIE)}?year=1850`,
    t("shell:nav.family")
  );
  await expect(byRole(page, "slider", t("graph:map.year"))).toHaveAttribute(
    "aria-valuetext",
    "1850"
  );
  await byRole(page, "radio", t("shell:tree.modes.list")).click();
  const rows = page.getByRole("row");
  await expect(rows.filter({ hasText: "Lindner, Emilie" })).toBeVisible();
  await expect(rows.filter({ hasText: "Engelhardt, Johanna" })).toHaveCount(0);
  await button(
    page,
    t("registers:filters.remove", {
      label: t("graph:years.livedIn", { year: "1850" }),
    })
  ).click();
  await expect(rows.filter({ hasText: "Engelhardt, Johanna" })).toBeVisible();
});

e2e("the year stays, whoever is searched for meanwhile", async (app) => {
  const page = await openRoute(
    app,
    "/family/time?year=1850",
    t("shell:nav.family")
  );
  const search = byRole(page, "searchbox", t("registers:persons.search"));
  const lives = region(page, t("graph:time.label"));
  await search.fill("qqqq");
  await expect(page.getByText(t("graph:time.empty"))).toBeVisible();
  // Born long after that year.
  await search.fill(JOHANNA);
  await expect(linkStarting(lives, JOHANNA)).toBeVisible();
  await search.fill("");
  await expect(linkStarting(lives, EMILIE)).toBeVisible();
  expect(routeOf(page)).toBe("/family/time?year=1850");
});

e2e("whoever was read is chosen in the lens the palette opens", async (app) => {
  const page = await openRoute(
    app,
    `/person/${app.demo.personId(EMILIE)}`,
    EMILIE
  );
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByRole("combobox").fill(t("shell:tree.modes.time"));
  await byRole(
    page,
    "option",
    `${t("shell:nav.family")}: ${t("shell:tree.modes.time")}`
  ).click();
  await expect
    .poll(() => routeOf(page))
    .toBe(`/family/time/${app.demo.personId(EMILIE)}`);
});

e2e("the families are the same list, grouped", async (app) => {
  const page = await openRoute(app, "/family/list", t("shell:nav.family"));
  await byRole(page, "searchbox", t("registers:persons.search")).fill(SABINE);
  await byRole(page, "radio", t("shell:nav.families")).click();
  const row = page.getByRole("row").filter({ hasText: "Engelhardt, Martin" });
  await expect(row).toBeVisible();
  await row.getByRole("link").first().click();
  await expect(pageTitle(page, `Martin Engelhardt ∞ ${SABINE}`)).toBeVisible();
});

e2e("whoever goes on before the persons have landed arrives", async (app) => {
  const { page } = app;
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await openRoute(app, "/family/list", t("shell:nav.family"));
  await expect(page.getByRole("row").nth(1)).toBeVisible();
  const flew = personsInFlight(page);
  for (const lens of ["map", "time", "graph", "list", "graph"] as const) {
    await byRole(page, "radio", t(`shell:tree.modes.${lens}`)).click();
  }
  expect(await flew).toBeGreaterThan(5);
  await byRole(page, "radio", t("shell:tree.modes.list")).click();
  // Everybody is there again, and nobody is left in the air.
  await expect(page.locator(".urahn-flight")).toHaveCount(0);
  await expect(page.locator("[data-flies]")).toHaveCount(0);
  await expect(linkStarting(page, "Berger, Christiana").first()).toBeVisible();
});

for (const [where, viewport] of [
  ["on a phone", { height: 780, width: 390 }],
  ["in a window", { height: 800, width: 1280 }],
] as const) {
  e2e(
    `the list opens ${where} at whoever is chosen`,
    { viewport },
    async (app) => {
      const { page } = app;
      await page.emulateMedia({ reducedMotion: "no-preference" });
      const sabine = `/family/graph/${app.demo.personId(SABINE)}`;
      await openRoute(app, sabine, t("shell:nav.family"));
      await expect(linkStarting(page, SABINE).first()).toBeVisible();
      await byRole(page, "radio", t("shell:tree.modes.list")).click();
      const line = page.locator("[data-carries][data-chosen]");
      await expect(line).toBeInViewport({ ratio: 0.99 });
      await expect(page.locator("[data-flies]")).toHaveCount(0);
      await expect(line).toContainText("Wolf, Sabine");
    }
  );
}

e2e("persons fly from the list to its families", async (app) => {
  const { page } = app;
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await openRoute(app, "/family/list", t("shell:nav.family"));
  await expect(page.getByRole("row").nth(1)).toBeVisible();
  const flew = personsInFlight(page);
  await byRole(page, "radio", t("shell:nav.families")).click();
  expect(await flew).toBeGreaterThan(5);
  await expect(
    page.getByRole("row").filter({ hasText: "Engelhardt, Martin" })
  ).toBeVisible();
});

e2e("the numbers count whom the filter lets through", async (app) => {
  const page = await openRoute(app, "/family/list", t("shell:nav.family"));
  await byRole(page, "searchbox", t("registers:persons.search")).fill("Wolf");
  await expect(
    page.getByRole("row").filter({ hasText: "Wolf, Sabine" })
  ).toBeVisible();
  await byRole(page, "link", t("shell:nav.numbers")).click();
  await expect(pageTitle(page, t("shell:numbers.title"))).toBeVisible();
  const among = byRole(page, "radiogroup", t("shell:numbers.among"));
  await expect(
    byRole(among, "radio", t("shell:numbers.amongAll"))
  ).toBeChecked();
  await among.getByRole("radio").nth(1).click();
  await expect(among.getByRole("radio").nth(1)).toBeChecked();
});

e2e(
  "persons fly from the list to their place, and a phone keeps its width",
  { viewport: PHONE },
  async (app) => {
    const { page } = app;
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await openRoute(app, "/family/list", t("shell:nav.family"));
    await expect(page.getByRole("listitem").first()).toBeVisible();
    const flew = personsInFlight(page);
    await byRole(page, "radio", t("shell:tree.modes.map")).click();
    expect(await flew).toBeGreaterThan(5);
    await expect(byRole(page, "slider", t("graph:map.year"))).toBeVisible();
    // Wider than the screen, a phone breaks the transition off.
    const width = await page.evaluate(
      () => document.documentElement.scrollWidth
    );
    expect(width).toBe(PHONE.width);
  }
);

e2e("one tree: everybody, the relatives, the ancestors", async (app) => {
  const id = app.demo.personId(SABINE);
  const page = await openRoute(
    app,
    `/family/graph/${id}`,
    t("shell:nav.family")
  );
  await expect(treeReach(page, "relatives")).toBeChecked();
  await chooseTreeReach(page, "ancestors");
  const fan = button(page, t("shell:tree.asFan"));
  await fan.click();
  await expect.poll(() => routeOf(page)).toBe(`/family/fan/${id}`);

  // The ancestors come back the way they were looked at.
  await chooseTreeReach(page, "all");
  await expect(fan).toHaveCount(0);
  await expect(
    byRole(page, "group", t("graph:all.label", { count: DEMO_PERSONS }))
  ).toBeVisible();
  await chooseTreeReach(page, "ancestors");
  await expect(fan).toHaveAttribute("aria-pressed", "true");
});

e2e("zooming out shows the same persons, only smaller", async (app) => {
  const page = await openRoute(
    app,
    `/family/graph/${app.demo.personId(SABINE)}`,
    t("shell:nav.family")
  );
  await button(page, t("common:canvas.fit")).click();
  const farther = button(page, t("common:canvas.zoomOut"));
  for (let step = 0; step < 3; step += 1) {
    await farther.click();
  }
  await expect(treeReach(page, "relatives")).toBeChecked();
  await expect(
    byRole(page, "group", t("graph:all.label", { count: DEMO_PERSONS }))
  ).toHaveCount(0);
});
