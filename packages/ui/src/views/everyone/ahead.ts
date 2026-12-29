import type { Locale, TreeSnapshot } from "@urahn/core";

import { prepareCrowd } from "./use-everyone";
import { isSmall, prepareWhole } from "./use-whole";

/** Lays everybody out before anybody goes there, apart from the page. */
export const prepareEveryone = async (
  snapshot: TreeSnapshot,
  locale: Locale,
  isPhone: boolean
): Promise<void> => {
  await (isSmall(snapshot)
    ? prepareWhole(snapshot, locale, isPhone)
    : prepareCrowd(snapshot, isPhone ? "phone" : "wide"));
};
