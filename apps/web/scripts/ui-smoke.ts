/**
 * End-to-end smoke test of the real UI in a real browser engine: it clicks
 * through the production build like a user would (welcome screen, demo project, every view,
 * creating a person in the editor, language switch, reload persistence, GEDCOM import by
 * drop and GEDCOM export). Run through `ui-smoke.test.ts`.
 */
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { serveDist } from "./smoke";

const POLL_MS = 100;
const STEP_TIMEOUT_MS = 20_000;

/** Helpers installed into the page before every step. */
const PAGE_HELPERS = `(() => {
  if (window.__ui) {
    return true;
  }
  window.__ui = {
    errors: [],
    blobs: [],
    text: () => document.body.innerText,
    byText: (selector, text) =>
      [...document.querySelectorAll(selector)].find((element) =>
        (element.getAttribute("aria-label") ?? element.textContent ?? "")
          .trim()
          .includes(text)
      ),
    click: (selector, text) => {
      const element = window.__ui.byText(selector, text);
      if (!element) {
        throw new Error("Not found: " + selector + " ~ " + text);
      }
      element.click();
      return true;
    },
    type: (element, value) => {
      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value"
      ).set;
      setter.call(element, value);
      element.dispatchEvent(new Event("input", { bubbles: true }));
    },
    drop: (name, content) => {
      const transfer = new DataTransfer();
      transfer.items.add(new File([content], name));
      document
        .querySelector('[data-slot="dialog-content"][data-size="projects"]')
        .dispatchEvent(
          new DragEvent("drop", {
            bubbles: true,
            cancelable: true,
            dataTransfer: transfer,
          })
        );
      return true;
    },
    captureDownloads: () => {
      if (window.__ui.capturing) {
        return true;
      }
      window.__ui.capturing = true;
      delete window.showSaveFilePicker;
      const create = URL.createObjectURL.bind(URL);
      URL.createObjectURL = (blob) => {
        window.__ui.blobs.push(blob);
        return create(blob);
      };
      const click = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () {
        if (!this.hasAttribute("download")) {
          click.call(this);
        }
      };
      return true;
    },
  };
  window.addEventListener("error", (event) => {
    window.__ui.errors.push(String(event.message));
  });
  window.addEventListener("unhandledrejection", (event) => {
    window.__ui.errors.push(String(event.reason));
  });
  return true;
})()`;

export const SAMPLE_GEDCOM = [
  "0 HEAD",
  "1 GEDC",
  "2 VERS 5.5.1",
  "2 FORM LINEAGE-LINKED",
  "1 CHAR UTF-8",
  "0 @I1@ INDI",
  "1 NAME Karl /Müller/",
  "1 SEX M",
  "1 BIRT",
  "2 DATE ABT 1820",
  "2 PLAC Leipzig, Sachsen, Deutschland",
  "1 FAMS @F1@",
  "0 @I2@ INDI",
  "1 NAME Anna /Schmidt/",
  "1 SEX F",
  "1 FAMS @F1@",
  "0 @I3@ INDI",
  "1 NAME Otto /Müller/",
  "1 SEX M",
  "1 BIRT",
  "2 DATE 3 MAR 1850",
  "2 _SHAR @I2@",
  "3 ROLE Witness",
  "1 FAMC @F1@",
  "0 @F1@ FAM",
  "1 HUSB @I1@",
  "1 WIFE @I2@",
  "1 CHIL @I3@",
  "1 MARR",
  "2 DATE 1848",
  "0 TRLR",
].join("\n");

const VIEWS: { route: string; ready: string }[] = [
  {
    ready:
      "document.querySelectorAll('[data-slot=\"canvas-world\"] button[aria-pressed]').length > 3",
    route: "tree",
  },
  {
    ready:
      "document.querySelectorAll('[data-slot=\"canvas-world\"] svg [data-sosa]').length > 5",
    route: "tree/fan",
  },
  // Registers are virtualised: assert on the count and on rendered rows,
  // not on a name that may sit below the fold.
  {
    ready:
      "__ui.text().includes('34 von 34') && document.querySelectorAll('tbody tr[data-index]').length > 3",
    route: "persons",
  },
  {
    ready:
      "__ui.text().includes('14 Familien') && document.querySelectorAll('tbody tr[data-index]').length > 3",
    route: "families",
  },
  { ready: "__ui.text().includes('Deutschland')", route: "places" },
  { ready: "__ui.text().includes('Familienbibel Lindner')", route: "sources" },
  { ready: "document.querySelector('h1') !== null", route: "media" },
  { ready: "document.querySelector('h1') !== null", route: "kinship" },
  {
    ready: "__ui.text().includes('Optionen')",
    route: "sanity",
  },
  { ready: "__ui.text().includes('Sprache')", route: "settings" },
];

const WELCOME =
  'document.querySelector(\'[role="dialog"][data-size="welcome"]\') !== null';
/** The empty project the app makes at the first start, under the welcome. */
const BLANK_PROJECT = `!(${WELCOME}) && __ui.byText('button', 'Meine Familie')`;
const PROJECT_MENU = "__ui.click('button', 'Projektmenü')";

export interface UiSmokeResult {
  steps: string[];
  pageErrors: string[];
  exportedGedcom: string;
}

export const runUiSmoke = async (
  log: (line: string) => void = () => null
): Promise<UiSmokeResult> => {
  const server = serveDist();
  const directory = await mkdtemp(path.join(tmpdir(), "urahn-ui-smoke-"));
  const consoleErrors: string[] = [];
  const view = new Bun.WebView({
    console: (type, ...args) => {
      if (type === "error") {
        consoleErrors.push(args.map(String).join(" "));
      }
    },
    dataStore: { directory },
  });
  const steps: string[] = [];

  const evaluate = async <T>(expression: string): Promise<T> => {
    await view.evaluate(PAGE_HELPERS);
    return await view.evaluate<T>(expression);
  };
  const waitFor = async (label: string, expression: string): Promise<void> => {
    const deadline = Date.now() + STEP_TIMEOUT_MS;
    while (Date.now() < deadline) {
      const done = await evaluate<boolean>(
        `(() => { try { return Boolean(${expression}); } catch { return false; } })()`
      );
      if (done) {
        return;
      }
      await Bun.sleep(POLL_MS);
    }
    const text = await evaluate<string>("__ui.text().slice(0, 600)");
    throw new Error(`Timed out waiting for: ${label}\nPage shows: ${text}`);
  };
  const step = (line: string): void => {
    steps.push(line);
    log(line);
  };
  const reload = async (): Promise<void> => {
    await view.evaluate("(window.__stale = true, 1)");
    await view.reload();
    await waitFor("fresh document", "typeof window.__stale === 'undefined'");
  };

  try {
    await view.navigate(`http://127.0.0.1:${server.port}/`);
    await waitFor("app shell", "document.querySelector('h1') !== null");
    await evaluate("(localStorage.setItem('tilia.locale', 'de'), 1)");
    await reload();
    await waitFor(
      "welcome screen on first start",
      `${WELCOME} && __ui.text().includes('Schön, dass du da bist')`
    );
    await waitFor(
      "storage and backup explained",
      "__ui.text().includes('Alles bleibt auf deinem Gerät') && __ui.byText('button', 'Wo genau?')"
    );
    await evaluate("__ui.click('[role=\"dialog\"] button', 'Schließen')");
    await waitFor("empty first project", BLANK_PROJECT);
    await evaluate("(location.hash = '#/settings', 1)");
    await waitFor("settings", "__ui.byText('button', 'Jetzt zeigen')");
    await evaluate("__ui.click('button', 'Jetzt zeigen')");
    await waitFor("welcome screen reopened", WELCOME);
    step("welcome screen shown over an empty project, dismissed and reopened");

    await evaluate(
      "__ui.click('[role=\"dialog\"] button', 'Beispielfamilie ansehen')"
    );
    await waitFor("demo overview", "/\\b34\\s+Personen/.test(__ui.text())");
    step("demo project loaded");

    for (const target of VIEWS) {
      await evaluate(`(location.hash = '#/${target.route}', 1)`);
      await waitFor(`view ${target.route}`, target.ready);
    }
    step(`rendered ${VIEWS.length} views`);

    await evaluate("(location.hash = '#/persons', 1)");
    await waitFor("persons register", "__ui.byText('button', 'Neue Person')");
    await evaluate("__ui.click('main button', 'Neue Person')");
    await waitFor(
      "new person editor",
      "location.hash === '#/person/new/edit' && document.querySelectorAll('main form input').length >= 2"
    );
    await evaluate(`(() => {
      const inputs = document.querySelectorAll('main form input');
      __ui.type(inputs[0], 'Smoke');
      __ui.type(inputs[1], 'Tester');
      return true;
    })()`);
    await waitFor(
      "save enabled",
      "__ui.byText('main button', 'Speichern').disabled === false"
    );
    await evaluate("__ui.click('main button', 'Speichern')");
    await waitFor(
      "new person page",
      "location.hash.startsWith('#/person/') && !location.hash.startsWith('#/person/new') && __ui.text().includes('Smoke Tester')"
    );
    step("created a person through the editor");

    await evaluate("(location.hash = '#/settings', 1)");
    const trigger = '[data-slot="select-trigger"]';
    const option = '[role="option"]';
    await waitFor("settings", `__ui.byText('${trigger}', 'Deutsch')`);
    await evaluate(`__ui.click('${trigger}', 'Deutsch')`);
    await waitFor("language list", `__ui.byText('${option}', 'Português')`);
    await evaluate(`__ui.click('${option}', 'English')`);
    await waitFor("english navigation", "__ui.text().includes('Family tree')");
    await evaluate(`__ui.click('${trigger}', 'English')`);
    await waitFor("language list", `__ui.byText('${option}', 'Deutsch')`);
    await evaluate(`__ui.click('${option}', 'Deutsch')`);
    await waitFor("german navigation", "__ui.text().includes('Stammbaum')");
    step("switched language at runtime");

    await evaluate("(location.hash = '#/overview', 1)");
    await reload();
    await waitFor(
      "project restored after reload",
      "/\\b35\\s+Personen/.test(__ui.text())"
    );
    step("project and new person survived a reload");

    await evaluate(PROJECT_MENU);
    await evaluate("__ui.click('[role=\"menuitem\"]', 'Alle Projekte')");
    await waitFor(
      "list of projects",
      "document.querySelector('[data-size=\"projects\"]') !== null"
    );
    await evaluate(
      `__ui.drop('Testfamilie.ged', ${JSON.stringify(SAMPLE_GEDCOM)})`
    );
    await waitFor(
      "import report",
      "__ui.text().includes('Import abgeschlossen')"
    );
    await evaluate("__ui.click('[data-slot=\"dialog-close\"]', 'Schließen')");
    await waitFor("imported overview", "/\\b3\\s+Personen/.test(__ui.text())");
    step("imported a GEDCOM file by drop");

    await evaluate("__ui.captureDownloads()");
    await evaluate("__ui.click('aside button', 'Suchen')");
    await waitFor(
      "palette",
      "document.querySelector('[data-slot=\"command-input\"]')"
    );
    await evaluate(
      "(__ui.type(document.querySelector('[data-slot=\"command-input\"]'), 'Exportieren'), 1)"
    );
    await waitFor(
      "export action",
      "__ui.byText('[data-slot=\"command-item\"]', 'Exportieren')"
    );
    await evaluate("__ui.click('[data-slot=\"command-item\"]', 'Exportieren')");
    await waitFor("transfer dialog", "__ui.byText('button', 'GEDCOM 7.0')");
    await evaluate("__ui.click('button', 'GEDCOM 7.0')");
    await waitFor("exported file", "__ui.blobs.length > 0");
    const exportedGedcom = await evaluate<string>("__ui.blobs.at(-1).text()");
    step("exported GEDCOM 7.0");

    const pageErrors = [
      ...(await evaluate<string[]>("__ui.errors")),
      ...consoleErrors,
    ];
    return { exportedGedcom, pageErrors, steps };
  } finally {
    view.close();
    await server.stop(true);
    await rm(directory, { force: true, recursive: true });
  }
};
