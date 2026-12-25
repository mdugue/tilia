import { formatDateValue } from "@urahn/ui/extension";
import type { Locale } from "@urahn/ui/extension";

import type { Passage } from "../research/types";

/** "Dresdner Anzeiger, 14.12.1857", "Stadtarchiv Kiel, Polizei, 1888" */
export const issueText = (
  { archive, date, title }: Passage,
  locale: Locale
): string =>
  [archive, title, formatDateValue(date, locale, "short")]
    .filter(Boolean)
    .join(", ");
