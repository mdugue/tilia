import { formatDateValue } from "@urahn/ui/extension";
import type { Locale } from "@urahn/ui/extension";

import type { NewspaperPassage } from "../research/types";

/** "Dresdner Anzeiger, 14.12.1857" */
export const issueText = (
  { date, paper }: NewspaperPassage,
  locale: Locale
): string =>
  [paper, formatDateValue(date, locale, "short")].filter(Boolean).join(", ");
