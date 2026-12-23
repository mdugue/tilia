import type { NewspaperPassage } from "@urahn/core";

import type { Locale } from "../../../i18n";
import { formatDateValue } from "../../../lib/labels";

/** "Dresdner Anzeiger, 14.12.1857" */
export const issueText = (
  { date, paper }: NewspaperPassage,
  locale: Locale
): string =>
  [paper, formatDateValue(date, locale, "short")].filter(Boolean).join(", ");
