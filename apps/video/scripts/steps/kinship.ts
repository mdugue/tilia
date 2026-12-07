// "How are two people related?": from the overview to Kinship, Sabine Wolf
// stands on the left as an example. First her uncle, and down to the path
// through her grandparents; then a half great-uncle nine generations back,
// related to her in two ways, and down to his long, folded path.
import type { Recording, Session } from "../recorder";

const FIRST = { name: "Klaus Brandt", typed: "Klaus" };
const SECOND = { name: "Carl Friedrich Lindner", typed: "Carl Friedrich" };
/** Where the pointer waits without touching anything. */
const QUIET = { x: 1240, y: 690 };
/** How far down the path of each answer lies, in CSS pixels. */
const FIRST_PATH_PX = 300;
const SECOND_PATH_PX = 430;
/** Then on along the path, slowly, down to Sabine Wolf. */
const ALONG_PX = 160;
const ALONG_MS = 2600;
const SCROLL_STEPS = 24;
const SCROLL_MS = 1200;

/** Scrolls by `px` (up when negative), gently. */
const scroll = async (
  session: Session,
  id: string,
  px: number,
  ms = SCROLL_MS
): Promise<void> => {
  const { mark, page, pause } = session;
  await mark(id);
  for (let step = 0; step < SCROLL_STEPS; step += 1) {
    await page.mouse.wheel(0, px / SCROLL_STEPS);
    await pause(ms / SCROLL_STEPS);
  }
};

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
    await pause(4400);
    // Down to the path between them, through her grandparents.
    await scroll(session, "path", FIRST_PATH_PX);
    await pause(4200);
    await scroll(session, "up", -FIRST_PATH_PX);
    await pause(400);
    await pick(session, "second", SECOND);
    await stepAside("aside-second", QUIET);
    await pause(5200);
    // Down to the long path, nine generations folded to a few rows: from
    // the ancestor they share along it to her.
    await scroll(session, "far", SECOND_PATH_PX);
    await pause(1800);
    await scroll(session, "along", ALONG_PX, ALONG_MS);
    await pause(3600);
  },
};
