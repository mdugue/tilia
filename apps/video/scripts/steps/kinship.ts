// "How are two people related?": from the overview to Kinship, Sabine Wolf
// stands on the left already; a second person is picked on the right, then
// a more distant one.
import type { Recording, Session } from "../recorder";

const FIRST = { name: "Klaus Brandt", typed: "Klaus" };
const SECOND = { name: "Gottfried Lindner", typed: "Gottfried" };
/** Where the pointer waits without touching anything. */
const QUIET = { x: 1240, y: 690 };
const SCROLL_PX = 360;
const SCROLL_STEPS = 24;
const SCROLL_MS = 1200;

/** Opens the person search of Person B and picks someone by part of the name. */
const pick = async (
  session: Session,
  id: string,
  person: { name: string; typed: string }
): Promise<void> => {
  const { click, mark, page, pause, t, type } = session;
  // Person B's portrait opens the person search; its name begins with "Person B".
  await click(
    id,
    page
      .getByRole("main")
      .getByRole("button", {
        name: new RegExp(`^${t("kinship:personB")}`, "u"),
      })
      .first()
  );
  const search = page.getByRole("dialog");
  await search.getByRole("combobox").waitFor();
  await pause(500);
  await mark(`${id}-search`, search);
  await type(person.typed);
  await pause(1000);
  await mark(`${id}-found`, search.getByRole("option").first());
  await page.keyboard.press("Enter");
  await search.waitFor({ state: "hidden" });
  await mark(`${id}-result`, page.getByRole("main"));
};

export const KINSHIP: Recording = {
  demo: true,
  ready: async ({ page, t }) => {
    await page
      .getByRole("heading", { level: 1, name: t("shell:nav.overview") })
      .waitFor();
  },
  route: "/overview",
  steps: async (session) => {
    const { click, mark, page, pause, stepAside, t } = session;
    await pause(2000);
    await click(
      "nav",
      page
        .getByRole("navigation")
        .getByRole("link", { exact: true, name: t("shell:nav.kinship") })
    );
    await stepAside("aside-nav", QUIET);
    await page
      .getByRole("heading", { level: 1, name: t("kinship:title") })
      .waitFor();
    await mark("kinship", page.getByRole("main"));
    await pause(2600);
    await pick(session, "first", FIRST);
    await stepAside("aside-first", QUIET);
    await pause(5200);
    await pick(session, "second", SECOND);
    await stepAside("aside-second", QUIET);
    await pause(2600);
    // Down to the path, eight generations long, gently.
    await mark("scroll");
    for (let step = 0; step < SCROLL_STEPS; step += 1) {
      await page.mouse.wheel(0, SCROLL_PX / SCROLL_STEPS);
      await pause(SCROLL_MS / SCROLL_STEPS);
    }
    await pause(3600);
  },
};
