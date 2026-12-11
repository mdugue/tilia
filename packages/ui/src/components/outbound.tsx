import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip";
import { GlobeIcon } from "lucide-react";
import type { ReactElement, ReactNode } from "react";

import { useLocale, useTranslation } from "../i18n";
import type { SentField, ResearchLink } from "../lib/research-links";

/*
 * Wherever something of the tree leaves the device on a click (a search
 * opened at another website, a lookup), the control carries the same small
 * globe after its words, and its tooltip names the website and what goes
 * there (D-100). Nothing goes out without such a click.
 */

/** The mark itself, always last in the control. */
export const OutboundMark = () => (
  <GlobeIcon aria-hidden="true" className="text-muted-foreground size-3.5" />
);

const listFormats = new Map<string, Intl.ListFormat>();

/** "Nachname, Vorname und Geburtsort", one formatter per language. */
const listOf = (locale: string, words: readonly string[]): string => {
  let format = listFormats.get(locale);
  if (!format) {
    format = new Intl.ListFormat(locale, {
      style: "long",
      type: "conjunction",
    });
    listFormats.set(locale, format);
  }
  return format.format(words);
};

/** "Öffnet gedbas.genealogy.net mit: Nachname, Vorname und Geburtsort". */
const useOutboundText = (
  how: "opens" | "sends",
  host: string,
  sends: readonly SentField[]
): string => {
  const { t } = useTranslation("common");
  const locale = useLocale();
  const fields = listOf(
    locale,
    sends.map((field) => t(`outbound.fields.${field}`))
  );
  return t(`outbound.${how}`, { fields, host });
};

interface OutboundProps {
  /** `opens`: a page at the website; `sends`: Urahn asks the website. */
  how: "opens" | "sends";
  host: string;
  sends: readonly SentField[];
  /** The control, with `OutboundMark` at its end. */
  children: ReactElement;
}

/** Puts the tooltip that says what goes out on a control. */
export const Outbound = ({ how, host, sends, children }: OutboundProps) => {
  const text = useOutboundText(how, host, sends);
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent>{text}</TooltipContent>
    </Tooltip>
  );
};

interface OutboundLinkProps {
  href: string;
  host: string;
  sends: readonly SentField[];
  children: ReactNode;
}

/** A link to another website that carries something of the tree. */
const OutboundLink = ({ href, host, sends, children }: OutboundLinkProps) => (
  <Outbound host={host} how="opens" sends={sends}>
    <a
      className="text-primary inline-flex items-center gap-1 text-sm leading-7 no-underline hover:underline"
      data-slot="outbound-link"
      href={href}
      rel="noopener noreferrer"
      target="_blank"
    >
      {children}
      <OutboundMark />
    </a>
  </Outbound>
);

/** The links of a "Weitersuchen" section, on a person's or a place's page. */
export const ResearchLinks = ({
  links,
  label,
}: {
  links: readonly ResearchLink[];
  label: (link: ResearchLink) => string;
}) => (
  <div className="flex flex-wrap items-center gap-x-4">
    {links.map((link) => (
      <OutboundLink
        host={link.host}
        href={link.href}
        key={link.id}
        sends={link.sends}
      >
        {label(link)}
      </OutboundLink>
    ))}
  </div>
);
