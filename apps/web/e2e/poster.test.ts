import { readFile } from "node:fs/promises";

import type { Page } from "@playwright/test";
import { DEMO_PROJECT_NAME } from "@urahn/core";

import { PHONE } from "./harness/app";
import type { App } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import {
  button,
  byRole,
  byRoleStarting,
  combobox,
  linkStarting,
  menuItem,
  pageTitle,
  status,
  textbox,
  toast,
} from "./harness/query";
import {
  choose,
  expectPinchZooms,
  openRoute,
  pickPerson,
  saveFile,
} from "./harness/steps";
import { t } from "./harness/text";

/** Opens Gestalten at `route`. */
const openGestalten = async (app: App, route: string) =>
  await openRoute(app, route, t("poster:title"));

/** Opens one of the panel's tabs; only its choices are on the page then. */
const openTab = async (
  page: Page,
  name: "content" | "style" | "text" | "paper"
) => {
  const tab = byRole(page, "tab", t(`poster:sections.${name}`));
  await tab.click();
  await expect(tab).toHaveAttribute("aria-selected", "true");
};

/** Unfolds a line of a tab; what is chosen in it follows its name. */
const unfold = async (page: Page, name: string) => {
  const trigger = byRoleStarting(page, "button", name);
  if ((await trigger.getAttribute("aria-expanded")) !== "true") {
    await trigger.click();
  }
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
};

/** Single persons and families, folded under the kind and the person. */
const openScope = async (page: Page) => {
  await openTab(page, "content");
  await unfold(page, t("poster:sections.scope"));
};

// The poster shows the family in four kinds, each with the parts it can
// show, on a surface that zooms; the panel beside it holds four tabs,
// one open at a time, and the PDF at its foot is always in reach.
e2e(
  "a poster is switched between kinds and parts and saved as SVG",
  { fixture: "lindner-media" },
  async (app) => {
    const page = await openGestalten(app, "/poster?kind=tree");
    const kinds = page.getByRole("radiogroup", {
      name: t("poster:kind.label"),
    });
    const parts = page.getByRole("radiogroup", {
      name: t("poster:part.label"),
    });

    const title = pageTitle(page, t("poster:title"));
    const fan = byRole(kinds, "radio", t("poster:kind.fan"));
    await fan.click();
    // Another kind is another address: wait for it before picking a part.
    await expect(title).toBeVisible();
    await expect(fan).toBeChecked();
    await byRole(parts, "radio", t("poster:part.both")).click();
    const about = button(page, t("poster:sections.about"));
    await about.click();
    await expect(page.getByText(t("poster:about.fan"))).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByText(t("poster:about.fan"))).toHaveCount(0);
    // The fan has no "everyone": that part is not offered.
    await expect(byRole(parts, "radio", t("poster:part.everyone"))).toHaveCount(
      0
    );

    await byRole(kinds, "radio", t("poster:kind.stems")).click();
    await expect(title).toBeVisible();
    await expect(parts).toHaveCount(0);
    await about.click();
    await expect(button(page, t("poster:guide.title"))).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(button(page, t("poster:guide.title"))).toHaveCount(0);
    // Every stem in a colour of its own; who married in keeps theirs.
    await openTab(page, "style");
    const colouring = combobox(page, t("poster:colouring.label"));
    await choose(colouring, t("poster:colouring.stem"));
    await expect(colouring).toHaveText(t("poster:colouring.stem"));

    await openTab(page, "content");
    await byRole(kinds, "radio", t("poster:kind.timeline")).click();
    await expect(title).toBeVisible();
    await expect(
      byRole(parts, "radio", t("poster:part.everyone"))
    ).toBeChecked();

    await byRole(kinds, "radio", t("poster:kind.tree")).click();
    await expect(title).toBeVisible();
    await openTab(page, "paper");
    await expect(pageTitle(page, t("poster:title"))).toBeVisible();
    // Besides the PDF, printing and the other formats sit in its menu.
    await button(page, t("poster:moreWays")).click();
    const file = await saveFile(
      byRoleStarting(page, "menuitem", t("poster:export.svg"))
    );
    const svg = await readFile(file, "utf-8");
    expect(svg).toContain("<svg");
    // Who made it stands small in a corner, unless it is switched off.
    expect(svg).toContain("urahn.app");
    expect(svg).not.toContain("aria-label");
  }
);

// The name register is a document of its own: every name of the poster
// with the square where it stands, the squares drawn on the poster.
e2e(
  "a poster's name register lists its names with their squares",
  { fixture: "lindner-media" },
  async (app) => {
    const page = await openGestalten(app, "/poster?kind=tree");
    await openTab(page, "paper");
    await expect(pageTitle(page, t("poster:title"))).toBeVisible();
    await button(page, t("poster:register.open")).click();
    await expect(pageTitle(page, t("poster:register.title"))).toBeVisible();
    await expect(page.getByText(t("poster:register.howTo"))).toBeVisible();
    await expect(page.getByText("Wolf, Sabine")).toBeVisible();
    await page.goBack();
    await expect(pageTitle(page, t("poster:title"))).toBeVisible();
    await expect(
      page.getByRole("switch", { name: t("poster:register.grid") })
    ).toBeChecked();
    // The register belongs to Urahn Plus later; the panel says so.
    await expect(page.getByText(t("poster:plusNote"))).toBeVisible();
  }
);

// The poster is changed where it is looked at: a press on its legend
// gives that group a colour of its own, a press on its title rewrites it;
// the small "urahn.app" in its corner can be switched off, which says it
// belongs to Urahn Plus later.
e2e(
  "a press on the poster changes a group's colour and the title",
  { drawing: "page", fixture: "lindner-media" },
  async (app) => {
    const page = await openGestalten(app, "/poster?kind=fan&part=both");
    const title = t("poster:defaultTitle.both", { name: "Sabine Wolf" });
    const poster = page.getByRole("img", {
      name: t("poster:previewLabel", { title }),
    });
    const group = t("poster:legend.side", { name: "Ilse Margarete Winkler" });
    await poster.getByText(group, { exact: true }).click();
    const presets = page.getByRole("listbox", {
      name: t("poster:colours.presets"),
    });
    await presets.getByRole("option").first().click();
    const back = button(page, t("poster:pick.setColour"));
    await expect(back).toBeVisible();
    await back.click();
    await expect(back).toHaveCount(0);
    await button(page, t("common:actions.close")).click();
    await expect(presets).toHaveCount(0);

    await poster.getByText(title, { exact: true }).click();
    await textbox(page, t("poster:titleField")).fill("Unsere Familie");
    await expect(
      page.getByRole("img", {
        name: t("poster:previewLabel", { title: "Unsere Familie" }),
      })
    ).toBeVisible();

    const shown = page.getByRole("img", {
      name: t("poster:previewLabel", { title: "Unsere Familie" }),
    });
    const credit = shown.getByText("urahn.app", { exact: true });
    await expect(credit).toHaveCount(1);
    await openTab(page, "text");
    await page.getByRole("switch", { name: t("poster:credit") }).click();
    await expect(credit).toHaveCount(0);
    await expect(page.getByText(t("poster:plusNote"))).toBeVisible();

    // Without its title the drawing has the sheet to itself.
    const written = shown.getByText("Unsere Familie", { exact: true });
    await expect(written).toHaveCount(1);
    await page.getByRole("switch", { name: t("poster:titleShown") }).click();
    await expect(written).toHaveCount(0);
  }
);

// A poster on the page is pictures a worker paints, not shapes in the
// document: the page stays free however large the family is. A press is
// looked up in what the worker wrote down of the drawing, and a file is
// made from the drawing the worker holds.
e2e(
  "a poster painted apart from the page answers a press and is saved",
  async (app) => {
    const page = await openGestalten(app, "/poster?kind=tree");
    const title = t("poster:defaultTitle.ancestors", { name: "Sabine Wolf" });
    const poster = page.getByRole("img", {
      name: t("poster:previewLabel", { title }),
    });
    await expect(poster).toHaveAttribute("aria-busy", "false");
    // Its names are painted, not text of the page.
    await expect(page.getByText("Dieter Wolf", { exact: true })).toHaveCount(0);

    // The title stands in the band at the head of the drawing.
    const box = await poster.boundingBox();
    expect(box).not.toBeNull();
    await poster.click({
      position: { x: (box?.width ?? 0) / 2, y: (box?.height ?? 0) * 0.14 },
    });
    await textbox(page, t("poster:titleField")).fill("Unsere Familie");
    const renamed = page.getByRole("img", {
      name: t("poster:previewLabel", { title: "Unsere Familie" }),
    });
    await expect(renamed).toHaveAttribute("aria-busy", "false");
    await button(page, t("common:actions.close")).click();

    await button(page, t("poster:moreWays")).click();
    const file = await saveFile(
      byRoleStarting(page, "menuitem", t("poster:export.svg"))
    );
    const svg = await readFile(file, "utf-8");
    expect(svg).toContain("Unsere Familie");
    expect(svg).toContain("Dieter Wolf");
  }
);

// Names on a poster are painted, so the browser's own find sees none of
// them: Cmd/Ctrl+F opens the person search among those on the poster, and
// the view goes to the person and frames them.
e2e(
  "Ctrl+F finds a person on a painted poster and leads to them",
  async (app) => {
    const page = await openGestalten(app, "/poster?kind=stems&part=everyone");
    const poster = page.getByRole("img", {
      name: t("poster:previewLabel", { title: DEMO_PROJECT_NAME }),
    });
    await expect(poster).toHaveAttribute("aria-busy", "false");
    const widthOf = async () => {
      const box = await poster.boundingBox();
      return box?.width ?? 0;
    };
    const whole = await widthOf();

    await page.keyboard.press("ControlOrMeta+f");
    await pickPerson(page, t("poster:find.action"), "Wolf, Dieter");
    const said = page.getByRole("status").filter({ hasText: "Dieter Wolf" });
    await expect(said).toBeVisible();
    // Close enough to read the name.
    await expect.poll(widthOf).toBeGreaterThan(whole * 1.5);

    await button(said, t("poster:mark.clear")).click();
    await expect(said).toHaveCount(0);

    // The poster alone on screen can be searched just as well.
    await button(page, t("common:canvas.fullView")).click();
    await page.keyboard.press("ControlOrMeta+f");
    await pickPerson(page, t("poster:find.action"), "Wolf, Dieter");
    await expect(said).toBeVisible();
  }
);

// A change to a large poster is laid out and then painted: the note that
// it is being made, with its bar, stays until the new picture stands, so
// the one before never stands there without a word in between.
e2e(
  "a changed poster says it is being made until its new picture stands",
  async (app) => {
    const page = await openGestalten(app, "/poster?kind=stems&part=everyone");
    const poster = page.getByRole("img", {
      name: t("poster:previewLabel", { title: DEMO_PROJECT_NAME }),
    });
    await expect(poster).toHaveAttribute("aria-busy", "false");
    const saying = t("poster:updating");
    // Watched in the page: every change of the document is looked at as it
    // happens, which a poll from outside would miss.
    await page.evaluate((note) => {
      const watched = { seen: false, unsaid: false };
      Reflect.set(globalThis, "urahnMaking", watched);
      const look = () => {
        const painting = document.querySelector(
          'canvas[role="img"][aria-busy="true"]'
        );
        const said = [...document.querySelectorAll("output")].some((output) =>
          output.textContent?.includes(note)
        );
        watched.seen ||= said;
        watched.unsaid ||= painting !== null && !said;
      };
      new MutationObserver(look).observe(document.body, {
        attributes: true,
        childList: true,
        subtree: true,
      });
    }, saying);

    await openTab(page, "style");
    const colouring = combobox(page, t("poster:colouring.label"));
    await choose(colouring, t("poster:colouring.stem"));
    await expect(poster).toHaveAttribute("aria-busy", "false");
    // Not `status()`: the note holds its bar too, so its text is more than the words.
    await expect(
      page.getByRole("status").filter({ hasText: saying })
    ).toHaveCount(0);
    const watched = await page.evaluate(() =>
      JSON.stringify(Reflect.get(globalThis, "urahnMaking"))
    );
    expect(watched).toBe(JSON.stringify({ seen: true, unsaid: false }));
  }
);

// A large poster takes a while to become a file. Called off, nothing is
// saved, and the next file can be made at once.
e2e("making a file can be called off", async (app) => {
  const page = await openGestalten(
    app,
    `/poster/${app.demo.personId("Sabine Wolf")}?kind=fan&part=ancestors`
  );
  const savePdf = button(page, t("poster:savePdf"));
  await expect(savePdf).toBeEnabled();
  // The pictures are held back until the test lets them go, so the file
  // cannot be done before it is called off.
  await page.evaluate(() => {
    const held = Promise.withResolvers<null>();
    Reflect.set(globalThis, "urahnAsked", 0);
    globalThis.addEventListener("urahn-let-go", () => {
      held.resolve(null);
    });
    Reflect.set(globalThis, "showSaveFilePicker", async () => {
      const asked = Number(Reflect.get(globalThis, "urahnAsked"));
      Reflect.set(globalThis, "urahnAsked", asked + 1);
      await Promise.resolve();
      throw new DOMException("The user closed the dialog.", "AbortError");
    });
    class HeldCanvas extends OffscreenCanvas {
      override async convertToBlob(options?: ImageEncodeOptions) {
        await held.promise;
        return await super.convertToBlob(options);
      }
    }
    Reflect.set(globalThis, "OffscreenCanvas", HeldCanvas);
  });
  const making = byRole(page, "progressbar", t("poster:export.making"));
  const asked = async () =>
    await page.evaluate(() => Number(Reflect.get(globalThis, "urahnAsked")));
  await savePdf.click();
  await expect(making).toBeVisible();
  await button(page, t("common:actions.cancel")).click();
  await expect(making).toHaveCount(0);
  await expect(savePdf).toBeEnabled();
  await page.evaluate(() => {
    globalThis.dispatchEvent(new Event("urahn-let-go"));
  });
  // The next file is made, and it is the only one offered for saving.
  await savePdf.click();
  await expect.poll(asked).toBe(1);
  await expect(savePdf).toBeEnabled();
  expect(await asked()).toBe(1);
});

// A painted poster is saved from the pictures its workers paint, not from
// its thousands of shapes read in the page; while the file is made, a bar
// under the buttons says how far it is, and the buttons wait for it.
e2e("a poster saved as a file says how far the file is", async (app) => {
  const name = "Sabine Wolf";
  const page = await openGestalten(
    app,
    `/poster/${app.demo.personId(name)}?kind=fan&part=ancestors`
  );
  const poster = page.getByRole("img", {
    name: t("poster:previewLabel", {
      title: t("poster:defaultTitle.ancestors", { name }),
    }),
  });
  // On A4, so the files are small enough to be made at once anywhere.
  await openTab(page, "paper");
  const a4 = byRoleStarting(page, "button", t("poster:paper.A4"));
  await a4.click();
  await expect(a4).toHaveAttribute("aria-pressed", "true");
  await expect(poster).toHaveAttribute("aria-busy", "false");
  const making = t("poster:export.making");
  // Watched in the page: the bar may come and go between two polls.
  await page.evaluate((label) => {
    const watched = { seen: false };
    Reflect.set(globalThis, "urahnSaving", watched);
    new MutationObserver(() => {
      watched.seen ||=
        document.querySelector(
          `[role="progressbar"][aria-label="${label}"]`
        ) !== null;
    }).observe(document.body, { childList: true, subtree: true });
  }, making);
  // A save dialog closed without saving says nothing was exported.
  const exported = toast(page, t("poster:export.done"));
  await page.evaluate(() => {
    Reflect.set(globalThis, "showSaveFilePicker", async () => {
      await Promise.resolve();
      Reflect.set(globalThis, "urahnClosed", true);
      throw new DOMException("The user closed the dialog.", "AbortError");
    });
  });
  const savePdf = button(page, t("poster:savePdf"));
  await savePdf.click();
  await expect
    .poll(
      async () =>
        await page.evaluate(
          () => Reflect.get(globalThis, "urahnClosed") === true
        )
    )
    .toBe(true);
  await expect(savePdf).toBeEnabled();
  await expect(exported).toHaveCount(0);
  await page.evaluate(() => {
    Reflect.deleteProperty(globalThis, "showSaveFilePicker");
  });
  // The picture first: the toast that says a file is saved lies over the menu.
  await button(page, t("poster:moreWays")).click();
  const png = await readFile(
    await saveFile(byRoleStarting(page, "menuitem", t("poster:export.png")))
  );
  expect(png.subarray(1, 4).toString()).toBe("PNG");
  // Its toast stays while the pointer rests near it, and may lie over the
  // button: closed as a person would.
  await button(page.getByRole("region"), "×").click();
  await expect(exported).toHaveCount(0);
  await expect(savePdf).toBeEnabled();
  const pdf = await readFile(await saveFile(savePdf));
  expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
  expect(pdf.toString("latin1")).toContain("/DCTDecode");
  expect(
    await page.evaluate(() =>
      JSON.stringify(Reflect.get(globalThis, "urahnSaving"))
    )
  ).toBe(JSON.stringify({ seen: true }));
  await expect(byRole(page, "progressbar", making)).toHaveCount(0);
});

// Stems follow the father unless the mother is chosen; a press on a person
// marks their descendants on the whole poster until the mark is taken off.
e2e(
  "stems follow the chosen line and mark a person's descendants",
  { drawing: "page", fixture: "lindner-media" },
  async (app) => {
    const page = await openGestalten(app, "/poster?kind=stems&part=everyone");
    await openTab(page, "style");
    const descent = page.getByRole("radiogroup", {
      name: t("poster:descent.label"),
    });
    await expect(
      byRole(descent, "radio", t("poster:descent.father"))
    ).toBeChecked();
    const poster = page.getByRole("img", {
      name: t("poster:previewLabel", { title: DEMO_PROJECT_NAME }),
    });
    await poster.getByText("Hans Friedrich", { exact: true }).click();
    await button(
      page,
      t("poster:pick.descendants", { name: "Hans Brandt" })
    ).click();
    const clear = button(page.getByRole("status"), t("poster:mark.clear"));
    await clear.click();
    await expect(clear).toHaveCount(0);

    const mother = byRole(descent, "radio", t("poster:descent.mother"));
    await mother.click();
    await expect(mother).toBeChecked();
    await expect(
      poster.getByText("Sabine Wolf", { exact: true })
    ).toBeVisible();
  }
);

// A timeline of everyone can follow both parents alike; stems need one line.
e2e(
  "a timeline can follow both parents, stems only one line",
  { fixture: "lindner-media" },
  async (app) => {
    const page = await openGestalten(
      app,
      "/poster?kind=timeline&part=everyone"
    );
    await openTab(page, "style");
    const descent = page.getByRole("radiogroup", {
      name: t("poster:descent.label"),
    });
    const both = byRole(descent, "radio", t("poster:descent.both"));
    await both.click();
    await expect(both).toBeChecked();

    await openGestalten(app, "/poster?kind=stems&part=everyone");
    await openTab(page, "style");
    await expect(
      byRole(descent, "radio", t("poster:descent.father"))
    ).toBeChecked();
    await expect(
      descent.getByRole("radio", { name: t("poster:descent.both") })
    ).toHaveCount(0);
  }
);

// A card is the other format: a greeting over a small drawing, printed on
// one A4 sheet that is folded once; its front alone goes out as a picture.
// Gestalten is in the sidebar for everyone.
e2e(
  "a card gets a greeting and is saved as a PDF and a picture",
  { drawing: "page", fixture: "lindner-media" },
  async (app) => {
    await openRoute(app, "/overview", t("shell:nav.overview"));
    await expect(
      app.page.getByRole("link", { exact: true, name: t("shell:nav.poster") })
    ).toHaveCount(1);

    const page = await openGestalten(app, "/poster?kind=fan&part=ancestors");
    await openTab(page, "paper");
    const formats = page.getByRole("radiogroup", {
      name: t("poster:format.label"),
    });
    const card = byRole(formats, "radio", t("poster:format.card"));
    await card.click();
    await expect(card).toBeChecked();
    await openTab(page, "text");
    await textbox(page, t("poster:card.greetingField")).fill(
      "Grüße aus Leipzig"
    );
    const title = t("poster:defaultTitle.ancestors", { name: "Sabine Wolf" });
    const front = page.getByRole("img", {
      name: t("poster:previewLabel", { title }),
    });
    await expect(
      front.getByText("Grüße aus Leipzig", { exact: true })
    ).toBeVisible();

    await openTab(page, "paper");
    await expect(pageTitle(page, t("poster:title"))).toBeVisible();
    // Opened, "Format" still shows the front as it was designed, not the sheet.
    await expect(
      front.getByText("Grüße aus Leipzig", { exact: true })
    ).toBeVisible();
    const savePdf = button(page, t("poster:savePdf"));
    // The file is named for what it shows and around whom, not the greeting.
    // (Headless Chromium reports a blob's download as "download", so the
    // name is read where the app hands it to the browser.)
    await page.evaluate(() => {
      document.addEventListener(
        "click",
        (event) => {
          if (event.target instanceof HTMLAnchorElement) {
            Reflect.set(globalThis, "urahnOffered", event.target.download);
          }
        },
        { capture: true }
      );
    });
    const saved = await saveFile(savePdf);
    const name = await page.evaluate(() =>
      String(Reflect.get(globalThis, "urahnOffered"))
    );
    expect(name.startsWith(`${t("poster:file.card")} – `)).toBe(true);
    expect(name).toContain(
      `– ${t("poster:file.ancestors", { name: "Sabine Wolf" })}.pdf`
    );
    const pdf = await readFile(saved);
    expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
    // Not folded, the PDF is the front alone, in A5 (420 × 595 points).
    const folded = byRole(page, "switch", t("poster:card.fold.title"));
    await expect(folded).toBeChecked();
    await folded.click();
    await expect(folded).not.toBeChecked();
    const single = await readFile(await saveFile(savePdf));
    expect(single.toString("latin1")).toContain(
      "/MediaBox [0 0 420.945 595.276]"
    );
    const png = await readFile(
      await saveFile(
        byRoleStarting(page, "button", t("poster:card.files.picture"))
      )
    );
    expect(png.subarray(1, 4).toString()).toBe("PNG");
  }
);

// The message about a saved file stands beside the panel: the next file does
// not wait until it is gone.
for (const [where, options] of [
  ["on a computer", {}],
  ["on a phone", { viewport: PHONE }],
] as const) {
  e2e(
    `a saved poster's message leaves the save button free ${where}`,
    options,
    async (app) => {
      const page = await openGestalten(app, "/poster?kind=tree&part=ancestors");
      const savePdf = button(page, t("poster:savePdf"));
      await saveFile(savePdf);
      const message = toast(page, t("poster:export.done"));
      await expect(message).toBeVisible();
      await saveFile(savePdf);
      // Both are said: the first message was still there.
      await expect(message).toHaveCount(2);
    }
  );
}

// A plan is folded like a road map: the app works out the sheet that suits
// the tree, and the PDF has the tree on its front and the cover with the
// register of names on its back.
e2e(
  "a tree becomes a plan to fold and is saved as a PDF with a back",
  { drawing: "page", fixture: "lindner-media" },
  async (app) => {
    const page = await openGestalten(app, "/poster?kind=tree&part=ancestors");
    await openTab(page, "paper");
    const plan = byRole(
      page.getByRole("radiogroup", { name: t("poster:format.label") }),
      "radio",
      t("poster:format.plan")
    );
    await plan.click();
    await expect(plan).toBeChecked();
    await expect(
      page.getByText(
        t("poster:plan.pocket", {
          columns: 4,
          height: "7",
          rows: 3,
          width: "7,4",
        })
      )
    ).toBeVisible();

    const title = t("poster:defaultTitle.ancestors", { name: "Sabine Wolf" });
    const sheet = page.getByRole("img", {
      name: t("poster:previewLabel", { title }),
    });
    const register = sheet.getByText(t("poster:register.title"), {
      exact: true,
    });
    const sides = page.getByRole("radiogroup", {
      name: t("poster:plan.side.label"),
    });
    await byRole(sides, "radio", t("poster:plan.side.back")).click();
    await expect(register).toBeVisible();
    await byRole(sides, "radio", t("poster:plan.side.front")).click();
    await expect(register).toHaveCount(0);

    const savePdf = button(page, t("poster:savePdf"));
    const both = await readFile(await saveFile(savePdf));
    expect(both.toString("latin1")).toContain("/Count 2");

    // With nothing on its back, the plan is one page.
    for (const part of [
      "poster:plan.cover",
      "poster:register.title",
    ] as const) {
      const back = byRole(page, "switch", t(part));
      await back.click();
      await expect(back).not.toBeChecked();
    }
    await expect(
      byRole(sides, "radio", t("poster:plan.side.back"))
    ).toHaveCount(0);
    const front = await readFile(await saveFile(savePdf));
    expect(front.toString("latin1")).toContain("/Count 1");
  }
);

// Whatever is open in the panel and whichever side is seen: a name opens the
// choice for its person, and the search leads to the front.
e2e(
  "a plan answers a press and the search on both sides, its cover says what is inside",
  { drawing: "page", fixture: "lindner-media" },
  async (app) => {
    const page = await openGestalten(app, "/poster?kind=timeline");
    await openTab(page, "paper");
    await byRole(
      page.getByRole("radiogroup", { name: t("poster:format.label") }),
      "radio",
      t("poster:format.plan")
    ).click();
    const sides = page.getByRole("radiogroup", {
      name: t("poster:plan.side.label"),
    });
    const front = byRole(sides, "radio", t("poster:plan.side.front"));
    const back = byRole(sides, "radio", t("poster:plan.side.back"));
    const sheet = page.getByRole("img", {
      name: t("poster:previewLabel", {
        title: t("poster:defaultTitle.ancestors", { name: "Sabine Wolf" }),
      }),
    });
    const toPerson = page.getByRole("link", {
      name: t("persons:detail.showProfile"),
    });

    await sheet.getByText(/^Dieter Wolf/u).click();
    await expect(toPerson).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(toPerson).toHaveCount(0);

    await back.click();
    await expect(
      sheet.getByText(t("poster:kind.timeline").toUpperCase(), { exact: true })
    ).toBeVisible();
    await sheet.getByText("Wolf, Dieter", { exact: true }).click();
    await expect(toPerson).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(toPerson).toHaveCount(0);

    await page.keyboard.press("ControlOrMeta+f");
    await pickPerson(page, t("poster:find.action"), "Wolf, Dieter");
    await expect(
      page.getByRole("status").filter({ hasText: "Dieter Wolf" })
    ).toBeVisible();
    await expect(front).toBeChecked();
  }
);

e2e(
  "the back of a plan takes gaps to fill in and a cover for each recipient",
  { drawing: "page", fixture: "lindner-media" },
  async (app) => {
    const page = await openGestalten(app, "/poster?kind=tree&part=ancestors");
    await openTab(page, "paper");
    await byRole(
      page.getByRole("radiogroup", { name: t("poster:format.label") }),
      "radio",
      t("poster:format.plan")
    ).click();
    const sides = page.getByRole("radiogroup", {
      name: t("poster:plan.side.label"),
    });
    await byRole(sides, "radio", t("poster:plan.side.back")).click();
    const sheet = page.getByRole("img", {
      name: t("poster:previewLabel", {
        title: t("poster:defaultTitle.ancestors", { name: "Sabine Wolf" }),
      }),
    });
    await expect(
      sheet.getByText(t("poster:register.title"), { exact: true })
    ).toBeVisible();
    // Nothing but the cover and the register is on it until it is asked for.
    const gaps = sheet.getByText(t("poster:plan.gaps.title"), { exact: true });
    await expect(gaps).toHaveCount(0);
    await byRole(page, "switch", t("poster:plan.gaps.title")).click();
    await expect(gaps).toBeVisible();

    // The cover takes the family's initial in place of the lines.
    const initial = sheet.getByText("W", { exact: true });
    const before = await initial.count();
    await byRole(
      page.getByRole("radiogroup", { name: t("poster:plan.motif.label") }),
      "radio",
      t("poster:plan.motif.letter")
    ).click();
    await expect(initial).toHaveCount(before + 1);

    // Two copies for the same person stay two while another line is changed.
    const dedications = page.getByLabel(t("poster:plan.dedication.label"));
    await dedications.fill("Für Oma\nFür Leonie\nFür Leonie");
    await expect(sheet.getByText("Für Oma", { exact: true })).toBeVisible();
    await dedications.fill("Für Opa\nFür Leonie\nFür Leonie");
    await expect(sheet.getByText("Für Opa", { exact: true })).toBeVisible();
    const pdf = await readFile(
      await saveFile(button(page, t("poster:savePdf")))
    );
    expect(pdf.toString("latin1")).toContain("/Count 6");

    // One file holds twenty; what is left out is said.
    await dedications.fill(
      Array.from({ length: 22 }, (_, index) => `Für ${index}`).join("\n")
    );
    await expect(
      page.getByText(t("poster:plan.dedication.most", { count: 2, most: 20 }))
    ).toBeVisible();

    // The plan is kept as it was left, until its section is taken back.
    await dedications.fill("Für Oma Inge");
    await openRoute(app, "/family/list", t("shell:nav.family"));
    await openGestalten(app, "/poster");
    await linkStarting(page, t("poster:start.resume")).click();
    await openTab(page, "paper");
    await unfold(page, t("poster:plan.back"));
    await expect(dedications).toHaveValue("Für Oma Inge");
    await button(page, t("poster:reset.section")).click();
    await expect(dedications).toHaveValue("");
  }
);

e2e(
  "a fan becomes a plan that unfolds on the page",
  { fixture: "lindner-media" },
  async (app) => {
    const page = await openGestalten(app, "/poster?kind=fan&part=ancestors");
    await openTab(page, "paper");
    await byRole(
      page.getByRole("radiogroup", { name: t("poster:format.label") }),
      "radio",
      t("poster:format.plan")
    ).click();
    await byRole(
      page.getByRole("radiogroup", { name: t("poster:plan.side.label") }),
      "radio",
      t("poster:plan.side.folded")
    ).click();
    const closed = button(page, t("poster:plan.unfold.closed"));
    const open = button(page, t("poster:plan.unfold.open"));
    await expect(closed).toHaveAttribute("aria-pressed", "true");
    await open.click();
    await expect(open).toHaveAttribute("aria-pressed", "true");
    await expect(closed).toHaveAttribute("aria-pressed", "false");
    // The arrow keys fold it on from there.
    const way = page.getByRole("slider", {
      name: t("poster:plan.unfold.label"),
    });
    await way.press("End");
    await expect(button(page, t("poster:plan.unfold.back"))).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  }
);

// Whole, a drag opens the plan; brought closer, it moves the plan instead.
e2e(
  "a folded plan is zoomed and moved without opening it",
  { fixture: "lindner-media" },
  async (app) => {
    const page = await openGestalten(app, "/poster?kind=fan&part=ancestors");
    await openTab(page, "paper");
    await byRole(
      page.getByRole("radiogroup", { name: t("poster:format.label") }),
      "radio",
      t("poster:format.plan")
    ).click();
    await byRole(
      page.getByRole("radiogroup", { name: t("poster:plan.side.label") }),
      "radio",
      t("poster:plan.side.folded")
    ).click();
    const title = t("poster:defaultTitle.ancestors", { name: "Sabine Wolf" });
    const plan = page.getByRole("img", {
      name: t("poster:plan.unfold.preview", { title }),
    });
    const closed = button(page, t("poster:plan.unfold.closed"));
    await expectPinchZooms(page, plan);

    const box = await plan.boundingBox();
    const middle = {
      x: (box?.x ?? 0) + (box?.width ?? 0) / 2,
      y: (box?.y ?? 0) + (box?.height ?? 0) / 2,
    };
    const drag = async () => {
      await page.mouse.move(middle.x, middle.y);
      await page.mouse.down();
      await page.mouse.move(middle.x + 120, middle.y, { steps: 6 });
      await page.mouse.up();
    };
    await button(page, t("common:canvas.zoomIn")).click();
    await button(page, t("common:canvas.zoomIn")).click();
    const left = async () => {
      const now = await plan.boundingBox();
      return now?.x ?? 0;
    };
    const width = async () => {
      const now = await plan.boundingBox();
      return now?.width ?? 0;
    };
    // Both steps of the zoom have arrived (ZOOM_STEP of the canvas).
    await expect.poll(width).toBeCloseTo((box?.width ?? 0) * 1.6 ** 2, 0);
    const before = await left();
    await drag();
    await expect.poll(left).toBeGreaterThan(before + 50);
    await expect(closed).toHaveAttribute("aria-pressed", "true");

    // The full view shows more of it, at the same size.
    const close = await width();
    await button(page, t("common:canvas.fullView")).click();
    await expect(closed).toBeVisible();
    await expect(pageTitle(page, t("poster:title"))).toBeHidden();
    await button(page, t("common:canvas.leaveFullView")).click();
    await expect(pageTitle(page, t("poster:title"))).toBeVisible();
    await expect.poll(width).toBeCloseTo(close, 0);

    // A stop shows the whole plan again, and then a drag opens it.
    await closed.click();
    await expect.poll(left).toBeCloseTo(box?.x ?? 0, 0);
    await drag();
    await expect(closed).toHaveAttribute("aria-pressed", "false");

    // Whole before the full view, whole in it and after it.
    const whole = await width();
    await button(page, t("common:canvas.fullView")).click();
    await expect.poll(width).toBeGreaterThan(whole + 20);
    await button(page, t("common:canvas.leaveFullView")).click();
    await expect.poll(width).toBeCloseTo(whole, 0);
  }
);

// Short names make the names larger: the name a person went by and the
// surname, in place of every given name.
e2e(
  "a poster shows short names when asked to",
  { drawing: "page", fixture: "lindner-media" },
  async (app) => {
    const page = await openGestalten(app, "/poster?kind=tree&part=ancestors");
    await openTab(page, "text");
    const title = t("poster:defaultTitle.ancestors", { name: "Sabine Wolf" });
    const poster = page.getByRole("img", {
      name: t("poster:previewLabel", { title }),
    });
    const short = poster.getByText("Hans Brandt", { exact: true });
    await expect(short).toHaveCount(0);
    await byRole(page, "switch", t("poster:shortNames.label")).click();
    // In his box, and as his side in the legend at the foot.
    await expect(short).toHaveCount(2);
    await expect(short.first()).toBeVisible();
  }
);

// Children with more than one partner stand together by union: the
// partners in the parent's box are numbered, each child carries the number.
e2e(
  "a descendant tree shows which partner each child is from",
  { drawing: "page", fixture: "hartmann" },
  async (app) => {
    const stefan = "018cc251-f693-755a-80e2-dd77ec6ed6bd";
    const page = await openGestalten(
      app,
      `/poster/${stefan}?kind=tree&part=descendants`
    );
    const title = t("poster:defaultTitle.descendants", {
      name: "Stefan Krüger",
    });
    const poster = page.getByRole("img", {
      name: t("poster:previewLabel", { title }),
    });
    await expect(poster.getByText("∞1", { exact: true }).first()).toBeVisible();
    await expect(poster.getByText("∞2", { exact: true }).first()).toBeVisible();
  }
);

e2e("stems can show the ties between them", async (app) => {
  const name = "Johann Gottlieb Lindner";
  const page = await openGestalten(
    app,
    `/poster/${app.demo.personId(name)}?kind=stems&part=everyone`
  );
  await openTab(page, "style");
  const ties = page.getByRole("switch", { name: t("poster:ties.label") });
  await expect(ties).not.toBeChecked();
  await ties.click();
  await expect(ties).toBeChecked();
});

e2e(
  "someone's descendants are left out on the poster and come back",
  { drawing: "page" },
  async (app) => {
    const name = "Johann Gottlieb Lindner";
    const page = await openGestalten(
      app,
      `/poster/${app.demo.personId(name)}?kind=tree&part=descendants`
    );
    const title = t("poster:defaultTitle.descendants", { name });
    const poster = page.getByRole("img", {
      name: t("poster:previewLabel", { title }),
    });
    const branch = t("poster:kin.branch.down", {
      name: "Wilhelm Lindner",
    });
    const families = byRoleStarting(page, "button", t("poster:sections.scope"));
    // His box comes first; the legend at the foot names his branch as well.
    await poster
      .getByText("August Wilhelm Lindner", { exact: true })
      .first()
      .click();
    const leave = t("poster:kin.leave.down", { name: "Wilhelm Lindner" });
    // His father is whom the poster is about: that way is not offered.
    await expect(byRoleStarting(page, "button", leave)).toBeVisible();
    await expect(
      byRoleStarting(
        page,
        "button",
        t("poster:kin.leave.up", { name: "Wilhelm Lindner" })
      )
    ).toHaveCount(0);
    await byRoleStarting(page, "button", leave).click();
    // The popover fades out with the same words the toast says. Its button
    // is no button any more while it does, so wait for the words to go.
    await expect(
      byRole(page, "region", t("poster:title")).getByText(leave, {
        exact: true,
      })
    ).toHaveCount(0);
    await expect(toast(page, leave)).toBeVisible();
    await expect(families).toContainText(branch);
    // The panel lists what was left out, each with its way back.
    await openScope(page);
    const chip = button(page, t("poster:kin.showAgain", { name: branch }));
    await expect(poster.getByText("Carl August Lindner")).toHaveCount(0);
    await chip.click();
    await expect(poster.getByText("Carl August Lindner").first()).toBeVisible();
    await expect(families).not.toContainText(branch);
  }
);

// Renate was married twice, and both husbands' families are in the tree.
e2e(
  "a partner's family stays off every kind of poster until it is reset",
  async (app) => {
    const husband = { name: "Dieter Wolf" };
    const page = await openGestalten(
      app,
      `/poster/${app.demo.personId("Renate Brandt")}?kind=timeline&part=everyone`
    );
    const families = byRoleStarting(page, "button", t("poster:sections.scope"));
    const without = t("poster:kin.withoutFamily", husband);
    await openScope(page);
    const choice = page.getByRole("radiogroup", {
      name: t("poster:kin.familyOf", husband),
    });
    const alone = byRole(
      choice,
      "radio",
      t("poster:kin.level.children", { name: "Dieter" })
    );
    await alone.click();
    await expect(families).toContainText(without);

    // Another kind of poster of hers leaves them out as well.
    const kinds = page.getByRole("radiogroup", {
      name: t("poster:kind.label"),
    });
    await byRole(kinds, "radio", t("poster:kind.stems")).click();
    await expect(byRole(kinds, "radio", t("poster:kind.stems"))).toBeChecked();
    await expect(families).toContainText(without);

    // After a look at the register, Gestalten leads back to the poster.
    await openRoute(app, "/family/list", t("shell:nav.family"));
    await openGestalten(app, "/poster");
    await linkStarting(page, t("poster:start.resume")).click();
    await expect(byRole(kinds, "radio", t("poster:kind.stems"))).toBeChecked();
    await expect(families).toContainText(without);

    await openScope(page);
    await expect(alone).toBeChecked();
    await button(page, t("poster:reset.section")).click();
    await expect(toast(page, t("poster:reset.done"))).toBeVisible();
    await expect(families).not.toContainText(without);
    // The way back outlives the page it was offered on.
    await openRoute(app, "/family/list", t("shell:nav.family"));
    await button(page, t("common:actions.undo")).click();
    await openGestalten(app, "/poster");
    await linkStarting(page, t("poster:start.resume")).click();
    await expect(families).toContainText(without);
  }
);

// Renate's first husband hangs on her family: his relatives go on their own,
// and with "Renate und Kinder" there is nothing left of them to choose.
e2e("the family of a partner's other partner has its switch", async (app) => {
  const page = await openGestalten(
    app,
    `/poster/${app.demo.personId("Jürgen Peschel")}?kind=timeline&part=everyone`
  );
  const section = byRoleStarting(page, "button", t("poster:sections.scope"));
  const first = { name: "Dieter Wolf" };
  await openScope(page);
  const family = page.getByRole("switch", {
    name: t("poster:kin.familyOf", first),
  });
  await family.click();
  await expect(family).not.toBeChecked();
  await expect(section).toContainText(t("poster:kin.withoutFamily", first));
  await byRole(
    page.getByRole("radiogroup", {
      name: t("poster:kin.familyOf", { name: "Renate Brandt" }),
    }),
    "radio",
    t("poster:kin.level.children", { name: "Renate" })
  ).click();
  await expect(family).toHaveCount(0);
  await expect(section).toContainText(
    t("poster:kin.withoutFamily", { name: "Renate Brandt" })
  );
});

// The toast outlives its page: what was chosen since stays as it is.
e2e("undoing a reset leaves another person's poster alone", async (app) => {
  const route = (name: string) =>
    `/poster/${app.demo.personId(name)}?kind=timeline&part=everyone`;
  const page = await openGestalten(app, route("Renate Brandt"));
  const section = byRoleStarting(page, "button", t("poster:sections.scope"));
  const leaveOut = async (family: string, given: string) => {
    await openScope(page);
    await byRole(
      page.getByRole("radiogroup", {
        name: t("poster:kin.familyOf", { name: family }),
      }),
      "radio",
      t("poster:kin.level.children", { name: given })
    ).click();
    await expect(section).toContainText(
      t("poster:kin.withoutFamily", { name: family })
    );
  };
  await leaveOut("Dieter Wolf", "Dieter");
  await button(page, t("poster:reset.section")).click();
  await expect(toast(page, t("poster:reset.done"))).toBeVisible();

  await openRoute(app, "/family/list", t("shell:nav.family"));
  await openGestalten(app, route("Jürgen Peschel"));
  await leaveOut("Renate Brandt", "Renate");
  await button(page, t("common:actions.undo")).click();
  await expect(section).toContainText(
    t("poster:kin.withoutFamily", { name: "Renate Brandt" })
  );
  await openRoute(app, "/family/list", t("shell:nav.family"));
  await openGestalten(app, route("Renate Brandt"));
  await expect(section).toContainText(
    t("poster:kin.withoutFamily", { name: "Dieter Wolf" })
  );
});

e2e("a poster is held to near relatives", async (app) => {
  const name = "Johann Gottlieb Lindner";
  const page = await openGestalten(
    app,
    `/poster/${app.demo.personId(name)}?kind=fan&part=descendants`
  );
  await openScope(page);
  const reach = combobox(page, t("poster:reach.label"));
  await choose(reach, t("poster:reach.d1"));
  await expect(reach).toHaveText(t("poster:reach.d1"));
});

e2e(
  "a fan carries the circle of its person on a ring",
  { drawing: "page" },
  async (app) => {
    const name = "Johann Gottlieb Lindner";
    const page = await openGestalten(
      app,
      `/poster/${app.demo.personId(name)}?kind=fan&part=both`
    );
    const title = t("poster:defaultTitle.both", { name });
    const poster = page.getByRole("img", {
      name: t("poster:previewLabel", { title }),
    });
    await openTab(page, "style");
    const ring = page.getByRole("switch", { name: t("poster:umfeld.label") });
    await expect(ring).not.toBeChecked();
    await ring.click();
    await expect(ring).toBeChecked();
    // A witness the church book names without a person stands on the ring.
    await expect(
      poster.getByText("Johann Samuel Krause", { exact: true })
    ).toBeVisible();
  }
);

// Painted, the ring's names are in the picture and in the file, not in the
// page: were they in the page, the worker would have given up on the fan.
e2e("a painted fan carries the circle into its file", async (app) => {
  const name = "Johann Gottlieb Lindner";
  const page = await openGestalten(
    app,
    `/poster/${app.demo.personId(name)}?kind=fan&part=both`
  );
  await openTab(page, "style");
  const ring = page.getByRole("switch", { name: t("poster:umfeld.label") });
  await ring.click();
  await expect(ring).toBeChecked();
  const title = t("poster:defaultTitle.both", { name });
  const poster = page.getByRole("img", {
    name: t("poster:previewLabel", { title }),
  });
  // Saving is off until the poster with the ring is the one shown.
  await expect(button(page, t("poster:savePdf"))).toBeEnabled();
  await expect(poster).toHaveAttribute("aria-busy", "false");
  await expect(
    page.getByText("Johann Samuel Krause", { exact: true })
  ).toHaveCount(0);
  await button(page, t("poster:moreWays")).click();
  const file = await saveFile(
    byRoleStarting(page, "menuitem", t("poster:export.svg"))
  );
  expect(await readFile(file, "utf-8")).toContain("Johann Samuel Krause");
});

e2e("the years of the living can be left off a poster", async (app) => {
  const name = "Johann Gottlieb Lindner";
  const page = await openGestalten(
    app,
    `/poster/${app.demo.personId(name)}?kind=tree&part=descendants`
  );
  await openTab(page, "text");
  const living = page.getByRole("switch", {
    name: t("poster:include.livingDates"),
  });
  // The years of the living are shown until they are switched off.
  await expect(living).toBeChecked();
  await living.click();
  await expect(living).not.toBeChecked();
});

// A tree around a person shows their brothers and sisters beside them, the
// generations named in the margin and the year the parents married.
e2e(
  "a tree shows the person's siblings until they are switched off",
  { drawing: "page" },
  async (app) => {
    const name = "Renate Brandt";
    const page = await openGestalten(
      app,
      `/poster/${app.demo.personId(name)}?kind=tree&part=ancestors`
    );
    const title = t("poster:defaultTitle.ancestors", { name });
    const poster = page.getByRole("img", {
      name: t("poster:previewLabel", { title }),
    });
    const brother = poster.getByText("Klaus Brandt", { exact: true });
    await expect(brother).toBeVisible();
    await expect(
      poster.getByText(t("poster:rows.up2"), { exact: true })
    ).toBeVisible();
    await openScope(page);
    const siblings = page.getByRole("radiogroup", {
      exact: true,
      name: t("poster:siblings.label"),
    });
    const none = byRole(siblings, "radio", t("poster:siblings.none"));
    await none.click();
    await expect(none).toBeChecked();
    await expect(brother).toHaveCount(0);
  }
);

// Half-siblings stand on the side of the parent they share, with the parent
// they do not share beside that one, until only full siblings are chosen.
e2e(
  "a tree shows half-siblings and their other parent",
  { drawing: "page" },
  async (app) => {
    const name = "Sabine Wolf";
    const page = await openGestalten(
      app,
      `/poster/${app.demo.personId(name)}?kind=tree&part=ancestors`
    );
    const title = t("poster:defaultTitle.ancestors", { name });
    const poster = page.getByRole("img", {
      name: t("poster:previewLabel", { title }),
    });
    const halfBrother = poster.getByText("Stefan Peschel", { exact: true });
    const otherParent = poster.getByText("Jürgen Peschel", { exact: true });
    await expect(halfBrother).toBeVisible();
    await expect(otherParent).toBeVisible();
    await openScope(page);
    const otherParents = page.getByRole("switch", {
      name: t("poster:siblings.otherParents"),
    });
    await otherParents.click();
    await expect(otherParents).not.toBeChecked();
    await expect(otherParent).toHaveCount(0);
    const full = byRole(
      page.getByRole("radiogroup", {
        exact: true,
        name: t("poster:siblings.label"),
      }),
      "radio",
      t("poster:siblings.full")
    );
    await full.click();
    await expect(full).toBeChecked();
    await expect(halfBrother).toHaveCount(0);
  }
);

e2e(
  "a tree is laid on its side and on arcs",
  { drawing: "page" },
  async (app) => {
    const name = "Sabine Wolf";
    const page = await openGestalten(
      app,
      `/poster/${app.demo.personId(name)}?kind=tree&part=ancestors`
    );
    const title = t("poster:defaultTitle.ancestors", { name });
    const poster = page.getByRole("img", {
      name: t("poster:previewLabel", { title }),
    });
    await openTab(page, "style");
    const forms = page.getByRole("radiogroup", {
      exact: true,
      name: t("poster:treeForm.label"),
    });
    for (const form of ["sideways", "arc", "classic"] as const) {
      const choice = byRole(forms, "radio", t(`poster:treeForm.${form}`));
      await choice.click();
      await expect(choice).toBeChecked();
      await expect(
        poster.getByText("Dieter Wolf", { exact: true })
      ).toBeVisible();
    }
    // On its side the generations are named above their columns.
    await byRole(forms, "radio", t("poster:treeForm.sideways")).click();
    await expect(
      poster.getByText(t("poster:rows.up1"), { exact: true })
    ).toBeVisible();
  }
);

e2e(
  "a fan of ancestors is turned aside and framed",
  { drawing: "page" },
  async (app) => {
    const name = "Sabine Wolf";
    const page = await openGestalten(
      app,
      `/poster/${app.demo.personId(name)}?kind=fan&part=ancestors`
    );
    const title = t("poster:defaultTitle.ancestors", { name });
    const poster = page.getByRole("img", {
      name: t("poster:previewLabel", { title }),
    });
    await openTab(page, "style");
    const forms = page.getByRole("radiogroup", {
      exact: true,
      name: t("poster:fanForm.label"),
    });
    await expect(
      byRole(forms, "radio", t("poster:fanForm.tight"))
    ).toBeChecked();
    const side = byRole(forms, "radio", t("poster:fanForm.side"));
    await side.click();
    await expect(side).toBeChecked();
    // The sheet stays upright until it is turned by hand.
    await openTab(page, "paper");
    const sheet = page.getByRole("radiogroup", {
      exact: true,
      name: t("poster:sheet.label"),
    });
    await expect(
      byRole(sheet, "radio", t("poster:sheet.upright"))
    ).toBeChecked();
    // A poster of ancestors counts its generations at the rim.
    await expect(poster.getByText("II", { exact: true })).toBeVisible();
    await openTab(page, "style");
    const frame = page.getByRole("switch", { name: t("poster:frame") });
    await expect(frame).not.toBeChecked();
    await frame.click();
    await expect(frame).toBeChecked();
  }
);

// Designing changes the poster's entry in the history instead of adding
// one: Back leaves Gestalten at once, however much was tried.
e2e("designing a poster adds no entries to the history", async (app) => {
  await openRoute(app, "/overview", t("shell:nav.overview"));
  const page = await openGestalten(app, "/poster?kind=tree&part=ancestors");
  const kinds = page.getByRole("radiogroup", { name: t("poster:kind.label") });
  const fan = byRole(kinds, "radio", t("poster:kind.fan"));
  await fan.click();
  await expect(fan).toBeChecked();
  const both = byRole(
    page.getByRole("radiogroup", { name: t("poster:part.label") }),
    "radio",
    t("poster:part.both")
  );
  await both.click();
  await expect(both).toBeChecked();
  await openTab(page, "paper");
  await page.goBack();
  await expect(pageTitle(page, t("shell:nav.overview"))).toBeVisible();
});

// Gestalten begins by saying what can be made: a poster, a plan or a card,
// in four kinds with a sentence each, and a first poster only once one is chosen.
e2e("Gestalten begins with the kinds to choose from", async (app) => {
  const page = await openGestalten(app, "/poster");
  await expect(
    page.getByRole("heading", { exact: true, name: t("poster:start.title") })
  ).toBeVisible();
  await expect(page.getByText(t("poster:start.kind.stems"))).toBeVisible();

  // The choice of a card goes along into the drawing.
  const card = byRole(
    page.getByRole("radiogroup", { name: t("poster:format.label") }),
    "radio",
    t("poster:format.card")
  );
  await card.click();
  await expect(page.getByText(t("poster:start.format.card"))).toBeVisible();
  // Cards for many persons are only announced.
  await expect(page.getByText(t("poster:series.title"))).toBeVisible();

  await linkStarting(page.getByRole("main"), t("poster:kind.fan")).click();
  await expect(card).toBeChecked();
  const kinds = page.getByRole("radiogroup", { name: t("poster:kind.label") });
  await expect(byRole(kinds, "radio", t("poster:kind.fan"))).toBeChecked();
  await expect(
    page.getByRole("img", {
      name: t("poster:previewLabel", {
        title: t("poster:defaultTitle.ancestors", { name: "Sabine Wolf" }),
      }),
    })
  ).toBeVisible();
});

// The tree of everyone joins the families where they married: Renate Brandt
// and Dieter Wolf both brought theirs, and each person stands there once.
e2e(
  "a tree of everyone joins all families and is coloured by choice",
  { drawing: "page", fixture: "lindner-media" },
  async (app) => {
    const page = await openGestalten(app, "/poster?kind=tree&part=everyone");
    const poster = page.getByRole("img", {
      name: t("poster:previewLabel", { title: DEMO_PROJECT_NAME }),
    });
    for (const name of ["Renate Brandt", "Dieter Wolf", "Max Winkler"]) {
      await expect(poster.getByText(name, { exact: true })).toHaveCount(1);
    }
    await expect(poster.getByText("∞ 1962", { exact: true })).toHaveCount(1);
    await expect(
      poster.getByText(t("poster:rows.apart"), { exact: true })
    ).toHaveCount(1);

    await openTab(page, "style");
    const colouring = combobox(page, t("poster:colouring.label"));
    await expect(colouring).toHaveText(t("poster:colouring.stem"));
    await choose(colouring, t("poster:colouring.surname"));
    await expect(poster.getByText("Winkler", { exact: true })).toHaveCount(1);
  }
);

// Stems draw everyone, and of a few thousand persons that is a cloud of
// dots: the first poster of a large family holds to the close relatives,
// says so, and one press shows everyone.
e2e(
  "stems of a large family begin with the close relatives",
  { fixture: "hartmann" },
  async (app) => {
    const page = await openGestalten(app, "/poster?kind=stems&part=everyone");
    const first = status(
      page,
      // The line and its one way out, read as one text.
      t("poster:reach.first", {
        reach: t("poster:file.reach", { count: 6 }),
      }) + t("poster:reach.all")
    );
    await expect(first).toBeVisible();
    await openScope(page);
    const degree = combobox(page, t("poster:reach.label"));
    await expect(degree).toHaveText(t("poster:reach.d6"));

    await button(first, t("poster:reach.all")).click();
    await expect(first).toHaveCount(0);
    await expect(degree).toHaveText(t("poster:reach.all"));

    // The small picture on the start shows everyone too, as the last one:
    // the worker lays it out while the page can be used.
    await openRoute(app, "/poster", t("poster:title"));
    await expect(page.locator('[data-slot="poster-small"]')).toHaveCount(4);
  }
);

// A right click on the poster opens what a press opens there, not a menu
// that only zooms.
e2e(
  "a right click on the poster opens the choice for what is there",
  { drawing: "page" },
  async (app) => {
    const page = await openGestalten(app, "/poster?kind=fan&part=both");
    const title = t("poster:defaultTitle.both", { name: "Sabine Wolf" });
    const poster = page.getByRole("img", {
      name: t("poster:previewLabel", { title }),
    });
    const group = t("poster:legend.side", { name: "Ilse Margarete Winkler" });
    await poster.getByText(group, { exact: true }).click({ button: "right" });
    await expect(
      page.getByRole("listbox", { name: t("poster:colours.presets") })
    ).toBeVisible();
    await expect(menuItem(page, t("common:canvas.zoomIn"))).toHaveCount(0);
  }
);

// A design is kept with one press, stays as it was kept while something
// else is tried out on it, and waits at the start of Gestalten.
e2e(
  "a poster is kept as a design, changed and found again",
  { fixture: "lindner-media" },
  async (app) => {
    const page = await openGestalten(
      app,
      `/poster/${app.demo.personId("Sabine Wolf")}?kind=fan&part=ancestors`
    );
    const frame = page.getByRole("switch", { name: t("poster:frame") });
    const name = `${t("poster:kind.fan")} – ${t("poster:file.ancestors", { name: "Sabine Wolf" })}`;
    await button(page, t("poster:designs.keep")).click();
    await expect(toast(page, t("poster:designs.kept"))).toBeVisible();
    await expect(button(page, t("poster:designs.isKept"))).toBeDisabled();
    await expect(status(page, name)).toBeVisible();

    // What is tried out is kept as another design; the first stays as it was.
    await openTab(page, "style");
    await frame.click();
    await expect(frame).toBeChecked();
    await expect(button(page, t("poster:designs.update"))).toBeVisible();
    await button(page, t("common:actions.more")).click();
    await menuItem(page, t("poster:designs.keepNew")).click();
    await expect(status(page, `${name} 2`)).toBeVisible();

    // Undone, the first design is open again with what was tried out.
    await button(page, t("common:actions.undo")).first().click();
    await expect(status(page, name)).toBeVisible();
    await expect(frame).toBeChecked();
    await button(page, t("common:actions.more")).click();
    await menuItem(page, t("poster:designs.keepNew")).click();
    await expect(status(page, `${name} 2`)).toBeVisible();

    // The designs outlive the session.
    await app.reload();
    await openGestalten(app, "/poster");
    await page.getByRole("link", { exact: true, name }).click();
    await openTab(page, "style");
    await expect(frame).not.toBeChecked();

    // Taken over, the change is in the design.
    await frame.click();
    await button(page, t("poster:designs.update")).click();
    await expect(toast(page, t("poster:designs.updated"))).toBeVisible();
    await expect(button(page, t("poster:designs.isKept"))).toBeVisible();
    // Another change can be dropped again.
    await frame.click();
    await button(page, t("common:actions.more")).click();
    await menuItem(page, t("poster:designs.revert")).click();
    await expect(frame).toBeChecked();
    await expect(button(page, t("poster:designs.isKept"))).toBeVisible();
  }
);

e2e(
  "a kept design is renamed, duplicated and deleted at the start",
  { fixture: "lindner-media" },
  async (app) => {
    const page = await openGestalten(app, "/poster?kind=tree");
    await button(page, t("poster:designs.keep")).click();
    await expect(toast(page, t("poster:designs.kept"))).toBeVisible();
    await openRoute(app, "/family/list", t("shell:nav.family"));
    await openGestalten(app, "/poster");
    const designs = page
      .getByRole("region", { name: t("poster:designs.title") })
      .getByRole("link");
    await expect(designs).toHaveCount(1);

    const shows = `${t("poster:kind.tree")} – ${t("poster:file.ancestors", { name: "Sabine Wolf" })}`;
    await button(page, t("poster:designs.more", { name: shows })).click();
    await menuItem(page, t("poster:designs.rename")).click();
    const field = textbox(page, t("poster:designs.name"));
    await field.fill("Für den Flur");
    await field.press("Enter");
    await expect(designs).toHaveText("Für den Flur");

    const more = button(
      page,
      t("poster:designs.more", { name: "Für den Flur" })
    );
    await more.click();
    await menuItem(page, t("poster:designs.duplicate")).click();
    await expect(designs).toHaveText(["Für den Flur 2", "Für den Flur"]);
    await more.click();
    await menuItem(page, t("common:actions.delete")).click();
    await expect(designs).toHaveText(["Für den Flur 2"]);
    await expect(toast(page, t("common:feedback.deleted"))).toBeVisible();
    // The newest message stands first.
    await button(page, t("common:actions.undo")).first().click();
    await expect(designs).toHaveCount(2);
  }
);
