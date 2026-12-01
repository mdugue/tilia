import { PHONE } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import { button, byRole, pageTitle, textbox } from "./harness/query";
import { t } from "./harness/text";

// Every view of the app, opened once on a desktop and once on a phone.
// The harness fails a test on any uncaught error, `console.error` or
// request to another host, so "the title shows" covers more than it says.
const VIEWS = [
  ["/overview", "shell:nav.overview"],
  ["/tree", "shell:nav.tree"],
  ["/persons", "shell:nav.persons"],
  ["/families", "shell:nav.families"],
  ["/places", "shell:nav.places"],
  ["/sources", "shell:nav.sources"],
  ["/media", "shell:nav.media"],
  ["/kinship", "shell:nav.kinship"],
  ["/sanity", "shell:nav.sanity"],
  ["/settings", "shell:nav.settings"],
] as const;

for (const [route, title] of VIEWS) {
  e2e(
    `${route} opens on a desktop`,
    { fixture: "lindner-media", route },
    async (app) => {
      await expect(pageTitle(app.page, t(title))).toBeVisible();
    }
  );

  e2e(
    `${route} opens on a phone`,
    { fixture: "lindner-media", route, viewport: PHONE },
    async (app) => {
      await expect(pageTitle(app.page, t(title))).toBeVisible();
    }
  );
}

e2e(
  "an empty project opens every register",
  { fixture: "empty" },
  async (app) => {
    for (const [route, title] of VIEWS) {
      await app.goto(route);
      await expect(pageTitle(app.page, t(title))).toBeVisible();
    }
  }
);

// The only test with the browser's view transitions on: a broken
// transition (two elements under one name, say) shows up as an error.
e2e(
  "every view is reached through the navigation, with page transitions",
  { fixture: "lindner-media", transitions: true },
  async (app) => {
    const sidebar = app.page.getByRole("complementary").first();
    for (const [, title] of VIEWS) {
      await byRole(sidebar, "link", t(title)).click();
      await expect(pageTitle(app.page, t(title))).toBeVisible();
    }
  }
);

e2e("a dead link says so instead of breaking", async (app) => {
  await app.goto("/person/00000000-0000-7000-8000-000000000000");
  await expect(pageTitle(app.page, t("persons:detail.notFound"))).toBeVisible();
});

e2e("a person is edited on a phone", { viewport: PHONE }, async (app) => {
  const { page } = app;
  await button(page, t("shell:sidebar.open")).click();
  await byRole(page, "link", t("shell:nav.persons")).click();
  await expect(pageTitle(page, t("shell:nav.persons"))).toBeVisible();

  await app.goto(`/person/${app.demo.personId("Sabine Wolf")}/edit`);
  await expect(
    pageTitle(page, t("registers:record.editTitle", { name: "Sabine Wolf" }))
  ).toBeVisible();
  await textbox(page, t("persons:name.given")).fill("Sabina");
  await button(page, t("common:actions.save")).click();
  await expect(pageTitle(page, "Sabina Wolf")).toBeVisible();
  await app.reload();
  await expect(pageTitle(page, "Sabina Wolf")).toBeVisible();
});
