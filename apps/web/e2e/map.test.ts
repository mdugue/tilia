import { PHONE, routeOf } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import {
  button,
  byRole,
  linkStarting,
  pageTitle,
  region,
} from "./harness/query";
import { openRoute } from "./harness/steps";
import { t } from "./harness/text";

// The map with time: persons at their places on it, in the tree, on a
// profile, on a family and on a place. The tests run with maps switched
// off, so what stands on the map also has to work without its picture.

const JOHANNA = "Johanna Engelhardt";
const EMILIE = "Emilie Auguste Lindner";

e2e("the tree becomes a map, and the map leads back into it", async (app) => {
  const page = await openRoute(
    app,
    `/family/graph/${app.demo.personId(JOHANNA)}`,
    t("shell:nav.family")
  );
  await page.keyboard.press("5");
  await expect(byRole(page, "radio", t("shell:tree.modes.map"))).toBeChecked();
  const map = byRole(page, "group", t("graph:map.label", { name: JOHANNA }));
  await expect(map).toBeVisible();

  // A person on the map becomes the tree's person, like in every tree.
  await linkStarting(map, "Sabine Wolf").click();
  await expect
    .poll(() => routeOf(page))
    .toBe(`/family/map/${app.demo.personId("Sabine Wolf")}`);
  await page.keyboard.press("1");
  await expect(
    byRole(page, "radio", t("shell:tree.modes.graph"))
  ).toBeChecked();
});

e2e("a year in the address shows who was alive, and where", async (app) => {
  const page = await openRoute(
    app,
    `/family/map/${app.demo.personId(JOHANNA)}?people=all&year=1850`,
    t("shell:nav.family")
  );
  const year = byRole(page, "slider", t("graph:map.year"));
  await expect(year).toHaveAttribute("aria-valuetext", "1850");
  const map = byRole(page, "group", t("graph:map.label", { name: JOHANNA }));
  await expect(linkStarting(map, EMILIE)).toBeVisible();
  await expect(linkStarting(map, JOHANNA)).toHaveCount(0);
  await button(page, t("graph:map.allTimes")).click();
  await expect(linkStarting(map, JOHANNA)).toBeVisible();
  await expect.poll(() => routeOf(page)).not.toContain("year=");
});

e2e("a life can be played on a phone", { viewport: PHONE }, async (app) => {
  const page = await openRoute(
    app,
    `/person/${app.demo.personId(EMILIE)}`,
    EMILIE
  );
  await button(page, t("persons:places.play")).click();
  await expect(button(page, t("common:map.journey.pause"))).toBeVisible();
});

e2e("a family shows two ways that meet", async (app) => {
  await app.goto(
    `/families/${app.demo.familyId("Sabine Wolf", "Martin Engelhardt")}`
  );
  const ways = region(app.page, t("families:page.ways.title"));
  await expect(
    ways.getByRole("button", { name: /Leipzig/u }).first()
  ).toBeVisible();
  await button(ways, t("families:page.ways.play")).click();
  await expect(button(ways, t("common:map.journey.pause"))).toBeVisible();
});

e2e("a place tells where its people came from and went", async (app) => {
  const page = await openRoute(
    app,
    `/places/${app.demo.placeId("Hamburg")}`,
    "Hamburg"
  );
  const moves = region(page, t("places:moves.title"));
  await expect(byRole(moves, "heading", t("places:moves.from"))).toBeVisible();
  await linkStarting(moves, "New York").first().click();
  await expect(pageTitle(page, "New York")).toBeVisible();
});
