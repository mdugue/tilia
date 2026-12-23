import type { App } from "@urahn/web/e2e/app";
import { e2e, expect } from "@urahn/web/e2e/e2e";
import {
  button,
  byRole,
  linkStarting,
  pageTitle,
  region,
  toast,
} from "@urahn/web/e2e/query";
import { openRoute } from "@urahn/web/e2e/steps";
import { t } from "@urahn/web/e2e/text";

import type { ResearchLine } from "../src/protocol";
import type { RecordPerson, ResearchResult } from "../src/research/types";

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
const ARCHIVE = "Sächsisches Staatsarchiv";
const FONDS = "Amt Tannberg";
const REFERENCE = "20118 Nr. 7";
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
        archive: null,
        date: "14 DEC 1761",
        id: "AB12-1",
        kind: "newspaper",
        page: "4",
        text: NOTICE_TEXT,
        title: PAPER,
        url: "https://www.deutsche-digitale-bibliothek.de/newspaper/item/AB12?issuepage=4",
      },
      site: "DDB-Zeitungsportal",
    },
    {
      agrees: ["Name und Ort stimmen überein."],
      confidence: "possible",
      differs: [],
      objections: [],
      passage: {
        archive: ARCHIVE,
        date: "FROM 1740 TO 1765",
        id: "FILE1",
        kind: "archive",
        page: REFERENCE,
        text: "Lindner, Johann Christoph, Schmied: Erbteilung",
        title: FONDS,
        url: "https://www.deutsche-digitale-bibliothek.de/item/FILE1",
      },
      site: "Deutsche Digitale Bibliothek",
    },
  ],
  unreachable: [],
};

/** The server of Atelier answers with `FOUND`, in the lines it writes. */
const answer = async ({ page }: App): Promise<void> => {
  const lines: ResearchLine[] = [
    { step: { kind: "review" }, type: "step" },
    { result: FOUND, type: "result" },
  ];
  await page.route("**/api/research", async (route) => {
    await route.fulfill({
      body: lines.map((line) => `${JSON.stringify(line)}\n`).join(""),
      contentType: "application/x-ndjson",
    });
  });
};

e2e("a father found at WikiTree is taken over with his source", async (app) => {
  await answer(app);
  const route = `/person/${app.demo.personId(JOHANN)}`;
  const page = await openRoute(app, route, JOHANN);
  const find = region(page, t("atelier:find.title"));
  // The search runs on the user's own key, asked for once.
  await find.getByLabel(t("atelier:find.key.label")).fill("vck_own-key");
  await button(find, t("atelier:find.key.save")).click();
  await button(find, t("atelier:find.start")).click();

  const missing = byRole(find, "list", t("atelier:find.missing"));
  // His wife is in the tree already, so only the father is missing.
  await expect(missing.getByRole("listitem")).toHaveCount(1);
  await expect(find.getByText(OBJECTION)).toBeVisible();
  await button(
    missing,
    t("atelier:find.adoptLabel", { name: "Hans Adam Lindner" })
  ).click();
  await expect(
    toast(page, t("atelier:find.adopted", { name: "Hans Adam Lindner" }))
  ).toBeVisible();
  await expect(find.getByText(t("atelier:find.complete"))).toBeVisible();

  await app.reopen();
  await expect(button(page, t("atelier:find.key.remove"))).toBeVisible();
  await linkStarting(page, "Hans Adam Lindner").first().click();
  await expect(pageTitle(page, "Hans Adam Lindner")).toBeVisible();
  await expect(
    region(page, t("persons:panels.tab.sources")).getByText("WikiTree")
  ).toBeVisible();
});

e2e(
  "a notice in a newspaper is held against the entry and cited",
  async (app) => {
    await answer(app);
    const route = `/person/${app.demo.personId(JOHANN)}`;
    const page = await openRoute(app, route, JOHANN);
    const find = region(page, t("atelier:find.title"));
    await find.getByLabel(t("atelier:find.key.label")).fill("vck_own-key");
    await button(find, t("atelier:find.key.save")).click();
    await button(find, t("atelier:find.start")).click();

    await expect(
      byRole(find, "list", t("atelier:find.notice.supports"))
    ).toContainText(WITNESS);
    const notice = find.getByRole("region", { name: PAPER });
    await expect(notice.getByText(NOTICE_TEXT)).toBeVisible();
    await notice.getByRole("button", { name: new RegExp(PAPER, "u") }).click();
    await expect(toast(page, t("atelier:find.notice.adopted"))).toBeVisible();
    await expect(
      notice.getByText(t("atelier:find.notice.cited"))
    ).toBeVisible();

    await app.reopen();
    await expect(
      region(page, t("persons:panels.tab.sources")).getByText(PAPER)
    ).toBeVisible();
  }
);

e2e("a file in an archive is cited with its reference", async (app) => {
  await answer(app);
  const route = `/person/${app.demo.personId(JOHANN)}`;
  const page = await openRoute(app, route, JOHANN);
  const find = region(page, t("atelier:find.title"));
  await find.getByLabel(t("atelier:find.key.label")).fill("vck_own-key");
  await button(find, t("atelier:find.key.save")).click();
  await button(find, t("atelier:find.start")).click();

  const file = find.getByRole("region", { name: ARCHIVE });
  await expect(
    file.getByText(t("atelier:find.notice.archive.possible"))
  ).toBeVisible();
  await expect(file.getByRole("link")).toContainText(REFERENCE);
  await file.getByRole("button", { name: new RegExp(ARCHIVE, "u") }).click();
  await expect(file.getByText(t("atelier:find.notice.cited"))).toBeVisible();

  await app.reopen();
  await expect(
    region(page, t("persons:panels.tab.sources")).getByText(FONDS)
  ).toBeVisible();
});

e2e("a worthwhile search is started from the list", async (app) => {
  await answer(app);
  const title = t("atelier:leads.title");
  const page = await openRoute(app, "/extra/leads", title);
  const row = byRole(page, "table", title)
    .getByRole("row")
    .filter({ hasText: JOHANN });
  await expect(row).toContainText(t("atelier:leads.missing.both"));
  await row.getByRole("link").click();
  await expect(pageTitle(page, JOHANN)).toBeVisible();
  const find = region(page, t("atelier:find.title"));
  await find.getByLabel(t("atelier:find.key.label")).fill("vck_own-key");
  await button(find, t("atelier:find.key.save")).click();
  await button(find, t("atelier:find.start")).click();
  await expect(byRole(find, "list", t("atelier:find.missing"))).toBeVisible();
  await app.goto("/extra/leads");
  await expect(row).toContainText(
    t("atelier:leads.search.found", { count: 3 })
  );
});
