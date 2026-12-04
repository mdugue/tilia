// "Three views of your family": the tree of Sabine Wolf as fan chart and
// pedigree, then her mother as the root person, and back to the tree.
import type { Recording, Session } from "../recorder";

const NEW_ROOT = "Renate Brandt";
const GENERATIONS = 4;
/** The views take this long to glide into place. */
const SETTLE_MS = 1400;
/** Where the pointer waits without touching anything. */
const QUIET = { x: 1240, y: 690 };

const mode = (session: Session, name: "fan" | "pedigree" | "graph") =>
  session.page.getByRole("radio", {
    exact: true,
    name: session.t(`shell:tree.modes.${name}`),
  });

export const VIEWS: Recording = {
  demo: true,
  ready: async ({ page, t }) => {
    await page
      .getByRole("group", {
        name: t("graph:canvas.label", { name: "Sabine Wolf" }),
      })
      .waitFor();
  },
  route: "/tree",
  steps: async (session) => {
    const { click, mark, page, pause, stepAside } = session;
    await pause(2600);
    await click("fan", mode(session, "fan"));
    await stepAside("aside-fan", QUIET);
    await pause(SETTLE_MS);
    await mark("fan-shown", page.getByRole("main"));
    await pause(3400);
    await click("pedigree", mode(session, "pedigree"));
    await stepAside("aside-pedigree", QUIET);
    await pause(SETTLE_MS);
    await mark("pedigree-shown", page.getByRole("main"));
    await pause(2000);
    // Fewer generations, so that each one has room.
    await click(
      "generations",
      page.getByRole("combobox", { name: session.t("fan:generations.label") })
    );
    const three = page.getByRole("option", {
      name: session.t("fan:generations.option", { count: GENERATIONS }),
    });
    await three.waitFor();
    await pause(500);
    await click("three", three);
    await stepAside("aside-three", QUIET);
    await pause(SETTLE_MS);
    await mark("three-shown", page.getByRole("main"));
    await pause(2600);
    const person = page
      .locator("[data-person-id]")
      .filter({ hasText: NEW_ROOT })
      .first();
    await click("root", person);
    await stepAside("aside-root", QUIET);
    await pause(SETTLE_MS);
    await mark("root-shown", page.getByRole("main"));
    await pause(3400);
    await click("tree", mode(session, "graph"));
    await stepAside("aside-tree", QUIET);
    await pause(SETTLE_MS);
    await mark("tree-shown", page.getByRole("main"));
    await pause(3800);
  },
};
