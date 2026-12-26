// "Three views of your family": the tree of Sabine Wolf as fan chart and
// pedigree, then her mother as the root person, and back to the tree.
import type { Recording, Session } from "../recorder";
import { openTreeOf } from "../tree";

const NEW_ROOT = "Renate Brandt";
/** The views take this long to glide into place. */
const SETTLE_MS = 1400;
/** Where the pointer waits without touching anything. */
const QUIET = { x: 1240, y: 690 };

/** Whom the tree shows; the ancestors as a fan by the button beside it. */
const choose = async (
  session: Session,
  id: string,
  reach: "ancestors" | "relatives"
): Promise<void> => {
  const { click, page, t } = session;
  await click(
    id,
    page.getByRole("radio", {
      exact: true,
      name: t(`shell:tree.reaches.${reach}`),
    })
  );
};

/** Turns the ancestors into a fan and back. */
const turnFan = async (session: Session, id: string): Promise<void> => {
  const { click, page, t } = session;
  await click(
    id,
    page.getByRole("button", { exact: true, name: t("shell:tree.asFan") })
  );
};

export const VIEWS: Recording = {
  demo: true,
  ready: async (session) => {
    await openTreeOf(session, "Sabine Wolf");
  },
  route: "/family",
  steps: async (session) => {
    const { click, mark, page, pause, stepAside } = session;
    await pause(2600);
    await choose(session, "ancestors", "ancestors");
    await pause(500);
    await turnFan(session, "fan");
    await stepAside("aside-fan", QUIET);
    await pause(SETTLE_MS);
    await mark("fan-shown", page.getByRole("main"));
    await pause(3400);
    await turnFan(session, "pedigree");
    await stepAside("aside-pedigree", QUIET);
    await pause(SETTLE_MS);
    await mark("pedigree-shown", page.getByRole("main"));
    await pause(3400);
    const person = page
      .locator("[data-person-id]")
      .filter({ hasText: NEW_ROOT })
      .first();
    await click("root", person);
    await stepAside("aside-root", QUIET);
    await pause(SETTLE_MS);
    await mark("root-shown", page.getByRole("main"));
    await pause(3400);
    await choose(session, "tree", "relatives");
    await stepAside("aside-tree", QUIET);
    await pause(SETTLE_MS);
    await mark("tree-shown", page.getByRole("main"));
    await pause(3800);
  },
};
