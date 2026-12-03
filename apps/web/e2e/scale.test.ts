import type { Page } from "@playwright/test";

import type { App } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import { button, byRole, pageTitle, status, textbox } from "./harness/query";
import { openEditPage, openRoute } from "./harness/steps";
import { t } from "./harness/text";

// The large demo family (about 3,000 persons). These tests are a tripwire
// for work that grows with the size of the tree: the budgets are several
// times what a step takes on a runner of the CI, so only a change of
// magnitude trips them. They run one after the other (`e2e.alone`): three
// large families starting at once took the time from each other, and what
// was measured was the neighbours.
const LARGE = { fixture: "hartmann" } as const;
/** Until the project is open and its first page stands. */
const START_BUDGET_MS = 20_000;
const OPEN_BUDGET_MS = 9000;
const STEP_BUDGET_MS = 6000;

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

e2e.alone(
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
    console.log(
      `MEASURE register start=${app.startMs | 0} opening=${opening | 0}`
    );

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
    console.log(`MEASURE searching=${searching | 0}`);
  }
);

e2e.alone("a person in a large tree is saved quickly", LARGE, async (app) => {
  const { page } = app;
  const { id, name } = somePerson(app);
  await openEditPage(app, `/person/${id}`, name);
  await textbox(
    page.getByRole("heading", { level: 2 }),
    t("persons:name.given")
  ).fill("Theodora");

  const saving = await timed(async () => {
    await button(page, t("common:actions.save")).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Theodora"
    );
  });
  expect(saving).toBeLessThan(STEP_BUDGET_MS);
  console.log(`MEASURE save start=${app.startMs | 0} saving=${saving | 0}`);

  const reloading = await timed(async () => {
    await app.reload();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Theodora"
    );
  });
  expect(reloading).toBeLessThan(START_BUDGET_MS);
  console.log(`MEASURE reloading=${reloading | 0}`);
});

e2e.alone("a large family is open in time", LARGE, async (app) => {
  await expect(pageTitle(app.page, t("shell:nav.overview"))).toBeVisible();
  expect(app.startMs).toBeLessThan(START_BUDGET_MS);
});

e2e.alone("the tree of a large family opens", LARGE, async (app) => {
  const opening = await timed(async () => {
    await app.goto("/tree");
    await expect(pageTitle(app.page, t("shell:nav.tree"))).toBeVisible();
    await expect(
      app.page.getByRole("main").getByRole("button").first()
    ).toBeVisible({ timeout: OPEN_BUDGET_MS });
  });
  expect(opening).toBeLessThan(OPEN_BUDGET_MS);
  console.log(`MEASURE tree start=${app.startMs | 0} opening=${opening | 0}`);
});
