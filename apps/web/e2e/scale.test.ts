import type { Page } from "@playwright/test";

import type { App } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import { button, byRole, pageTitle, status, textbox } from "./harness/query";
import { openRoute } from "./harness/steps";
import { t } from "./harness/text";

// The large demo family (about 3,000 persons). These tests are a tripwire
// for work that grows with the size of the tree: the budgets are several
// times what a step takes today, so only a change of magnitude trips them.
const LARGE = { fixture: "hartmann" } as const;
const OPEN_BUDGET_MS = 9000;
const STEP_BUDGET_MS = 4000;

const timed = async (step: () => Promise<void>): Promise<number> => {
  const start = performance.now();
  await step();
  return performance.now() - start;
};

/** A person in the middle of the tree, by position rather than by name. */
const somePerson = (app: App): { id: string; name: string } => {
  const ids = [...app.demo.snapshot.persons.keys()];
  const id = ids[Math.floor(ids.length / 2)];
  if (id === undefined) {
    throw new Error("The large fixture has no persons.");
  }
  return { id, name: app.demo.personName(id) };
};

const openRegister = async (app: App): Promise<Page> =>
  await openRoute(app, "/persons", t("shell:nav.persons"));

e2e(
  "the person register of a large tree opens and searches quickly",
  LARGE,
  async (app) => {
    const total = app.demo.snapshot.persons.size;
    const { name } = somePerson(app);
    const { page } = app;
    const opening = await timed(async () => {
      await openRegister(app);
      await expect(
        status(page, t("registers:persons.count", { shown: total, total }))
      ).toBeVisible({ timeout: OPEN_BUDGET_MS });
    });
    expect(opening).toBeLessThan(OPEN_BUDGET_MS);

    const searching = await timed(async () => {
      await byRole(page, "searchbox", t("registers:persons.search")).fill(name);
      // First the list has to have become shorter: the family's name may
      // stand in the first row of the whole register, too.
      await expect(
        status(page, t("registers:persons.count", { shown: total, total }))
      ).toBeHidden();
      await expect(
        byRole(page, "table", t("shell:nav.persons")).getByRole("row").nth(1)
      ).toContainText(name.split(" ").at(-1) ?? name);
    });
    expect(searching).toBeLessThan(STEP_BUDGET_MS);
  }
);

e2e("a person in a large tree is saved quickly", LARGE, async (app) => {
  const { page } = app;
  const { id, name } = somePerson(app);
  await app.goto(`/person/${id}/edit`);
  await expect(
    pageTitle(page, t("registers:record.editTitle", { name }))
  ).toBeVisible();
  await textbox(page, t("persons:name.given")).fill("Theodora");

  const saving = await timed(async () => {
    await button(page, t("common:actions.save")).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Theodora"
    );
  });
  expect(saving).toBeLessThan(STEP_BUDGET_MS);

  const reloading = await timed(async () => {
    await app.reload();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Theodora"
    );
  });
  expect(reloading).toBeLessThan(OPEN_BUDGET_MS);
});

e2e("the tree of a large family opens", LARGE, async (app) => {
  const opening = await timed(async () => {
    await app.goto("/tree");
    await expect(pageTitle(app.page, t("shell:nav.tree"))).toBeVisible();
    await expect(
      app.page.getByRole("main").getByRole("button").first()
    ).toBeVisible({ timeout: OPEN_BUDGET_MS });
  });
  expect(opening).toBeLessThan(OPEN_BUDGET_MS);
});
