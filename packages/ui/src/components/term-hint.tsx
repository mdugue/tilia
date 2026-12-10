import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import { InfoIcon } from "lucide-react";

import { useLocale, useTranslation } from "../i18n";
import { glossaryUrl } from "../lib/glossary";
import type { GlossaryTerm } from "../lib/glossary";
import { ExternalLink } from "./external-link";

/** How long the pointer rests on the "i" before the hint opens. */
const OPEN_DELAY_MS = 350;
const CLOSE_DELAY_MS = 150;

/** What a title can say about itself: the word of genealogy it is. */
export interface Termed {
  /** A term of the lexicon; its "i" explains it (`TermHint`). */
  term?: GlossaryTerm;
}

/**
 * A quiet "i" after a word of genealogy. Resting on it, pressing it or
 * tapping it shows what the word means, with the way to the lexicon on
 * urahn.app. The texts are part of the app; nothing is fetched. Without a
 * term it shows nothing, so a title can always pass its own.
 */
export const TermHint = ({ term }: Termed) => {
  const { t } = useTranslation("glossary");
  const locale = useLocale();
  if (!term) {
    return null;
  }
  const title = t(`terms.${term}.title`);
  return (
    <Popover closeDelay={CLOSE_DELAY_MS} delay={OPEN_DELAY_MS} openOnHover>
      <PopoverTrigger
        aria-label={t("explain", { term: title })}
        data-size="term"
        data-variant="ghost"
      >
        <InfoIcon aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent align="start" data-size="term" side="bottom">
        <PopoverTitle>{title}</PopoverTitle>
        <PopoverDescription>{t(`terms.${term}.text`)}</PopoverDescription>
        <ExternalLink href={glossaryUrl(term, locale)} label={t("more")} />
      </PopoverContent>
    </Popover>
  );
};
