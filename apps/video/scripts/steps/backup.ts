// "Back up and take it along": the status at the foot of the sidebar, a
// backup in one click, then an export as GEDCOM with the media files and,
// optionally, without living people.
import type { Recording } from "../recorder";

const PROJECT = "Familie Lindner (Demo)";
/** Where the pointer waits without touching anything: the empty right of the overview. */
const QUIET = { x: 1240, y: 300 };

export const BACKUP: Recording = {
  demo: true,
  downloads: true,
  ready: async ({ page, t }) => {
    await page
      .getByRole("heading", { level: 1, name: t("shell:nav.overview") })
      .waitFor();
  },
  route: "/overview",
  steps: async ({ click, mark, page, pause, stepAside, t }) => {
    await pause(2000);
    await click(
      "status",
      page.getByRole("button", {
        exact: true,
        name: t("transfer:status.local"),
      })
    );
    const status = page.getByRole("dialog", { name: PROJECT });
    await status.waitFor();
    await pause(400);
    await mark("where", status);
    await pause(3600);

    const saved = page.waitForEvent("download");
    await click(
      "backup",
      status.getByRole("button", {
        exact: true,
        name: t("transfer:backup.action"),
      })
    );
    await saved;
    await page.getByText(t("transfer:backup.done")).waitFor();
    await mark("backed-up", status);
    await pause(4200);

    await click(
      "export",
      status.getByRole("button", {
        exact: true,
        name: t("shell:project.export"),
      })
    );
    const exporting = page.getByRole("dialog", {
      name: t("transfer:export.title"),
    });
    await exporting.waitFor();
    await pause(400);
    await mark("export-dialog", exporting);
    await pause(3200);
    // Photos and documents go along; left out only to save space.
    await click(
      "media",
      exporting.getByRole("checkbox", { name: t("transfer:export.withMedia") })
    );
    await pause(6600);
    await click(
      "private",
      exporting.getByRole("checkbox", {
        name: t("transfer:export.excludeLiving"),
      })
    );
    // Time to say why someone would leave them out.
    await pause(4200);
    const exported = page.waitForEvent("download");
    await click(
      "save",
      exporting.getByRole("button", {
        exact: true,
        name: t("transfer:export.action"),
      })
    );
    await exported;
    await stepAside("aside-save", QUIET);
    await exporting.waitFor({ state: "hidden" });
    await mark("exported", page.getByRole("main"));
    await pause(3600);
  },
};
