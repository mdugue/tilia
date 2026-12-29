// "Add relatives": in the tree of the demo family, edit mode, a partner and
// a child for Sabine Wolf, each typed as a new person, then Save.
import type { Recording, Session } from "../recorder";
import { openTreeOf } from "../tree";

const ROOT_PERSON = "Sabine Wolf";
const PARTNER = "Thomas Berger";
const CHILD = "Lena Berger";
/** Where the pointer waits without touching anything: the empty canvas. */
const QUIET_ON_TREE = { x: 880, y: 650 };

const treeOf = ({ page, t }: Session) =>
  page.getByRole("group", {
    name: t("graph:canvas.label", { name: ROOT_PERSON }),
  });

/** A place of the tree opens the person search; the name typed there creates the person. */
const addInSlot = async (
  session: Session,
  id: string,
  slot: string,
  name: string
): Promise<void> => {
  const { click, mark, page, pause, t, type } = session;
  await click(
    id,
    treeOf(session).getByRole("button", {
      exact: true,
      name: t(`graph:slot.${slot}`, { name: ROOT_PERSON }),
    })
  );
  const search = page.getByRole("dialog");
  await search.getByRole("combobox").waitFor();
  await pause(500);
  await mark(`${id}-search`, search);
  await type(name);
  const create = search.getByRole("option", {
    name: t("common:personPicker.create", { name }),
  });
  await create.waitFor();
  await pause(900);
  await mark(`${id}-create`, create);
  await page.keyboard.press("Enter");
  await search.waitFor({ state: "hidden" });
  await treeOf(session).getByRole("link", { name }).waitFor();
  await mark(`${id}-added`, treeOf(session));
};

export const ADD_RELATIVES: Recording = {
  demo: true,
  ready: async (session) => {
    await openTreeOf(session, ROOT_PERSON);
  },
  route: "/family",
  steps: async (session) => {
    const { click, mark, page, pause, stepAside, t } = session;
    await pause(2400);
    await click(
      "edit",
      page.getByRole("main").getByRole("button", {
        exact: true,
        name: t("common:actions.edit"),
      })
    );
    await stepAside("aside-edit", QUIET_ON_TREE);
    await page
      .getByRole("heading", { level: 1, name: t("shell:tree.editTitle") })
      .waitFor();
    await mark("editing", treeOf(session));
    await pause(3200);

    await addInSlot(session, "partner", "partnerOf", PARTNER);
    await stepAside("aside-partner", QUIET_ON_TREE);
    await pause(2200);
    await addInSlot(session, "child", "childOf", CHILD);
    await stepAside("aside-child", QUIET_ON_TREE);
    await pause(3000);

    await click(
      "save",
      page
        .getByRole("toolbar")
        .getByRole("button", { exact: true, name: t("registers:record.done") })
    );
    await stepAside("aside-save", QUIET_ON_TREE);
    await page
      .getByRole("heading", { level: 1, name: t("shell:nav.family") })
      .waitFor();
    await mark("saved", treeOf(session));
    await pause(4600);
  },
};
