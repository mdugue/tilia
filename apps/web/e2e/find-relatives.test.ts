import type { RecordPerson, ResearchResult } from "@urahn/core";

import { e2e, expect } from "./harness/e2e";
import {
  button,
  byRole,
  linkStarting,
  pageTitle,
  region,
  toast,
} from "./harness/query";
import { openRoute } from "./harness/steps";
import { t } from "./harness/text";

const JOHANN = "Johann Christoph Lindner";

const entry = (id: string, facts: Partial<RecordPerson>): RecordPerson => ({
  birth: { date: null, place: null },
  death: { date: null, place: null },
  given: null,
  id,
  sex: "U",
  surname: "Lindner",
  url: `https://www.wikitree.com/wiki/${id}`,
  ...facts,
});

const OBJECTION = "Im selben Dorf gab es zwei Schmiede dieses Namens.";
const PAPER = "Dresdner Anzeiger";
const WITNESS = "Auch die Anzeige nennt ihn Schmied in Lindenau.";
const NOTICE_TEXT =
  "Lindenau. Allhier verschied der Schmied Johann Chriftoph Lindner.";

const FOUND: ResearchResult = {
  matches: [
    {
      agrees: ["Beide waren Schmied in Lindenau."],
      confidence: "likely",
      differs: ["Der Todestag fehlt im Eintrag."],
      objections: [OBJECTION],
      witnesses: [
        { passageId: "AB12-1", reason: WITNESS, verdict: "supports" },
      ],
      record: {
        person: entry("Lindner-42", { given: "Johann Christoph", sex: "M" }),
        relatives: [
          {
            coParentId: null,
            person: entry("Lindner-41", {
              birth: { date: "ABT 1670", place: "Lindenau" },
              given: "Hans Adam",
              sex: "M",
            }),
            relation: "parent",
          },
          {
            coParentId: null,
            person: entry("Kühn-7", {
              given: "Maria Elisabeth",
              sex: "F",
              surname: "Kühn",
            }),
            relation: "partner",
          },
        ],
        site: "WikiTree",
      },
    },
  ],
  notices: [
    {
      agrees: ["Name, Beruf und Ort stimmen überein."],
      confidence: "likely",
      differs: [],
      objections: [],
      passage: {
        date: "14 DEC 1761",
        id: "AB12-1",
        page: "4",
        paper: PAPER,
        text: NOTICE_TEXT,
        url: "https://www.deutsche-digitale-bibliothek.de/newspaper/item/AB12?issuepage=4",
      },
      site: "DDB-Zeitungsportal",
    },
  ],
  unreachable: [],
};

e2e(
  "a father found at WikiTree is taken over with his source",
  { research: FOUND },
  async (app) => {
    const route = `/person/${app.demo.personId(JOHANN)}`;
    const page = await openRoute(app, route, JOHANN);
    const find = region(page, t("persons:find.title"));
    // The search runs on the user's own key, asked for once.
    await find.getByLabel(t("persons:find.key.label")).fill("vck_own-key");
    await button(find, t("persons:find.key.save")).click();
    await button(find, t("persons:find.start")).click();

    const missing = byRole(find, "list", t("persons:find.missing"));
    // His wife is in the tree already, so only the father is missing.
    await expect(missing.getByRole("listitem")).toHaveCount(1);
    await expect(find.getByText(OBJECTION)).toBeVisible();
    await button(
      missing,
      t("persons:find.adoptLabel", { name: "Hans Adam Lindner" })
    ).click();
    await expect(
      toast(page, t("persons:find.adopted", { name: "Hans Adam Lindner" }))
    ).toBeVisible();
    await expect(find.getByText(t("persons:find.complete"))).toBeVisible();

    await app.reopen();
    await expect(button(page, t("persons:find.key.remove"))).toBeVisible();
    await linkStarting(page, "Hans Adam Lindner").first().click();
    await expect(pageTitle(page, "Hans Adam Lindner")).toBeVisible();
    await expect(
      region(page, t("persons:panels.tab.sources")).getByText("WikiTree")
    ).toBeVisible();
  }
);

e2e(
  "a notice in a newspaper is held against the entry and cited",
  { research: FOUND },
  async (app) => {
    const route = `/person/${app.demo.personId(JOHANN)}`;
    const page = await openRoute(app, route, JOHANN);
    const find = region(page, t("persons:find.title"));
    await find.getByLabel(t("persons:find.key.label")).fill("vck_own-key");
    await button(find, t("persons:find.key.save")).click();
    await button(find, t("persons:find.start")).click();

    await expect(
      byRole(find, "list", t("persons:find.notice.supports"))
    ).toContainText(WITNESS);
    const notice = find.getByRole("region", { name: PAPER });
    await expect(notice.getByText(NOTICE_TEXT)).toBeVisible();
    await notice.getByRole("button", { name: new RegExp(PAPER, "u") }).click();
    await expect(toast(page, t("persons:find.notice.adopted"))).toBeVisible();
    await expect(
      notice.getByText(t("persons:find.notice.cited"))
    ).toBeVisible();

    await app.reopen();
    await expect(
      region(page, t("persons:panels.tab.sources")).getByText(PAPER)
    ).toBeVisible();
  }
);

e2e(
  "a worthwhile search is started from the list",
  { research: FOUND },
  async (app) => {
    const title = t("shell:nav.leads");
    const page = await openRoute(app, "/leads", title);
    const row = byRole(page, "table", title)
      .getByRole("row")
      .filter({ hasText: JOHANN });
    await expect(row).toContainText(t("persons:leads.missing.both"));
    await row.getByRole("link").click();
    await expect(pageTitle(page, JOHANN)).toBeVisible();
    const find = region(page, t("persons:find.title"));
    await find.getByLabel(t("persons:find.key.label")).fill("vck_own-key");
    await button(find, t("persons:find.key.save")).click();
    await button(find, t("persons:find.start")).click();
    await expect(byRole(find, "list", t("persons:find.missing"))).toBeVisible();
    await app.goto("/leads");
    await expect(row).toContainText(
      t("persons:leads.search.found", { count: 2 })
    );
  }
);

e2e("Urahn itself offers no search for relatives", async (app) => {
  const route = `/person/${app.demo.personId(JOHANN)}`;
  const page = await openRoute(app, route, JOHANN);
  await expect(region(page, t("persons:research.title"))).toBeVisible();
  await expect(region(page, t("persons:find.title"))).toHaveCount(0);
  await expect(linkStarting(page, t("shell:nav.leads"))).toHaveCount(0);
  await app.goto("/leads");
  await expect(pageTitle(page, t("shell:nav.overview"))).toBeVisible();
});
