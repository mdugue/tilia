// "Open a GEDCOM file": the demo family as a GEDCOM file, dragged onto the
// offer "Already have a tree in another program?" on the overview of the
// empty first project; then the overview and the tree.
import { COPY } from "../../src/open-gedcom/copy";
import { demoGedcom } from "../demo";
import type { Recording } from "../recorder";
import { openTreeOf } from "../tree";

/** Where the pointer waits without touching anything: beside the project title, on the empty canvas. */
const QUIET_ON_OVERVIEW = { x: 1000, y: 110 };
const QUIET_ON_TREE = { x: 760, y: 640 };

export const OPEN_GEDCOM: Recording = {
  demo: false,
  ready: async ({ page, t }) => {
    await page
      .getByRole("region", {
        exact: true,
        name: t("shell:overview.firstSteps.import.title"),
      })
      .waitFor();
  },
  steps: async ({ click, lang, mark, page, pause, stepAside, t }) => {
    const gedcom = Buffer.from(await demoGedcom()).toString("base64");
    await pause(2200);

    // The file is dragged onto the offer; the video draws the file card.
    const offer = page.getByRole("region", {
      exact: true,
      name: t("shell:overview.firstSteps.import.title"),
    });
    await mark("drag", offer);
    await pause(1100);
    const drag = async (
      type: "dragenter" | "dragover" | "drop"
    ): Promise<void> => {
      await offer.evaluate(
        (target, { base64, name, kind }) => {
          const bytes = Uint8Array.from(
            atob(base64),
            (char) => char.codePointAt(0) ?? 0
          );
          const transfer = new DataTransfer();
          transfer.items.add(new File([bytes], name, { type: "text/plain" }));
          target.dispatchEvent(
            new DragEvent(kind, {
              bubbles: true,
              cancelable: true,
              dataTransfer: transfer,
            })
          );
        },
        { base64: gedcom, kind: type, name: COPY[lang].file?.name ?? "" }
      );
    };
    await drag("dragenter");
    await drag("dragover");
    await mark("over", offer);
    await pause(900);
    // The offer goes away with the drop, so its place is marked first.
    await mark("drop", offer);
    await drag("drop");

    const summary = page.getByRole("dialog");
    await summary
      .getByRole("button", { name: t("common:actions.close") })
      .waitFor();
    await pause(400);
    await mark("summary", summary);
    await pause(4200);
    await click(
      "close",
      summary.getByRole("button", { name: t("common:actions.close") })
    );
    await stepAside("aside", QUIET_ON_OVERVIEW);

    const toTree = page.getByRole("button", {
      name: t("shell:overview.openTree"),
    });
    await toTree.waitFor();
    await pause(300);
    await mark("overview", page.getByRole("main"));
    await pause(2600);
    await click("to-tree", toTree);
    await stepAside("aside-tree", QUIET_ON_TREE);

    // The whole family first; a press on somebody opens their tree.
    await openTreeOf({ page, t }, "Sabine Wolf");
    const tree = page.getByRole("group", {
      name: t("graph:canvas.label", { name: "Sabine Wolf" }),
    });
    await mark("tree", tree);
    await pause(2600);

    // One branch opens further: the parents of a grandmother.
    await click(
      "branch",
      tree.getByRole("button", {
        name: t("graph:node.expandParents", { name: "Elsa Marie Lindner" }),
      })
    );
    await pause(300);
    await mark("opened", tree);
    await pause(3600);
  },
};
