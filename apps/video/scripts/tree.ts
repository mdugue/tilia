import type { Session } from "./recorder";

/**
 * "Familie" opens with everybody; the videos begin at one person's tree, so
 * that person is pressed before the recording starts.
 */
export const openTreeOf = async (
  { page, t }: Pick<Session, "page" | "t">,
  name: string
): Promise<void> => {
  await page.getByRole("link", { name }).first().click();
  await page
    .getByRole("group", { name: t("graph:canvas.label", { name }) })
    .waitFor();
};
