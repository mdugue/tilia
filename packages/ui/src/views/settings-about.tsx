import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import { ArrowUpRightIcon, ChevronRightIcon } from "lucide-react";
import { useState } from "react";

import { Section } from "../components/page";
import { useLocale, useTranslation } from "../i18n";
import {
  CHANNELS,
  CONTACT_ADDRESS,
  SUPPORT_URL,
  WEBSITE_URL,
  whatsNewUrl,
} from "../lib/channels";

/** Written next to the app by the build (`packages/ui/scripts/licenses.ts`). */
const LICENSES_URL = "licenses.txt";

type Licenses =
  | { status: "idle" }
  | { status: "failed" }
  | { status: "loaded"; text: string };

/**
 * The file exists only in a built app. A dev server answers every unknown
 * address with the page itself, which is not what should be shown here.
 */
const loadLicenses = async (): Promise<Licenses> => {
  try {
    const response = await fetch(LICENSES_URL);
    const type = response.headers.get("content-type") ?? "";
    if (!response.ok || !type.startsWith("text/plain")) {
      return { status: "failed" };
    }
    return { status: "loaded", text: await response.text() };
  } catch {
    return { status: "failed" };
  }
};

/** A link out of the app; the desktop app opens it in the system browser. */
const OutLink = ({ href, label }: { href: string; label: string }) => (
  <li>
    <a
      className="border-border text-foreground hover:bg-control-hover flex min-h-10 items-center gap-1.5 rounded-md border px-3 no-underline"
      href={href}
      rel="noopener noreferrer"
      target="_blank"
    >
      {label}
      <ArrowUpRightIcon
        aria-hidden="true"
        className="text-muted-foreground size-3.5 shrink-0"
      />
    </a>
  </li>
);

/** What "Beta" means: in the settings and behind the badge in the sidebar. */
export const BetaText = () => {
  const { t } = useTranslation("settings");
  return (
    <>
      <p>{t("beta.text")}</p>
      <p>
        {t("beta.feedback")}{" "}
        <a
          className="text-foreground underline underline-offset-2"
          href={`mailto:${CONTACT_ADDRESS}`}
        >
          {CONTACT_ADDRESS}
        </a>
      </p>
    </>
  );
};

export const BetaSection = () => {
  const { t } = useTranslation("settings");
  return (
    <Section title={t("beta.section")}>
      <div className="border-border bg-elevated text-muted-foreground flex flex-col gap-2 rounded-lg border p-4 text-sm text-pretty">
        <BetaText />
      </div>
    </Section>
  );
};

/** Where Urahn is found outside the app, how to support it, whose pictures, map data and software it uses. */
export const AboutSection = () => {
  const { t } = useTranslation("settings");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [licenses, setLicenses] = useState<Licenses>({ status: "idle" });

  const toggle = async (next: boolean): Promise<void> => {
    setOpen(next);
    if (next && licenses.status !== "loaded") {
      setLicenses(await loadLicenses());
    }
  };

  return (
    <Section title={t("about.section")}>
      <div className="border-border bg-elevated text-muted-foreground flex flex-col gap-3 rounded-lg border p-4 text-sm text-pretty">
        <div className="flex flex-col gap-2">
          <p className="text-foreground font-medium">{t("about.follow")}</p>
          <ul className="flex flex-wrap gap-2">
            <OutLink href={WEBSITE_URL} label={t("about.website")} />
            <OutLink href={whatsNewUrl(locale)} label={t("about.whatsNew")} />
            {CHANNELS.map((channel) => (
              <OutLink
                href={channel.url}
                key={channel.name}
                label={channel.name}
              />
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2">
          <p>{t("about.support")}</p>
          <ul className="flex flex-wrap gap-2">
            <OutLink href={SUPPORT_URL} label={t("about.supportLink")} />
          </ul>
        </div>
        <p>{t("about.credits")}</p>
        <p>{t("about.maps")}</p>
        <Collapsible
          onOpenChange={(next: boolean) => {
            void toggle(next);
          }}
          open={open}
        >
          <CollapsibleTrigger className="hover:bg-muted text-foreground -mx-1.5 flex min-h-10 items-center gap-2 rounded-md px-1.5 text-start font-medium">
            <ChevronRightIcon
              aria-hidden="true"
              className={`text-muted-foreground size-4 shrink-0 transition-transform ${open ? "rotate-90" : ""}`}
            />
            {t("about.licenses")}
          </CollapsibleTrigger>
          <CollapsiblePanel>
            {licenses.status === "failed" ? (
              <p className="pt-2">{t("about.licensesFailed")}</p>
            ) : (
              <pre
                className="bg-background mt-2 max-h-96 overflow-auto rounded-md p-3 font-mono text-xs whitespace-pre-wrap"
                data-ring="inset"
                // The frame scrolls, so the keyboard has to reach it.
                // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
                tabIndex={0}
              >
                {licenses.status === "loaded" ? licenses.text : ""}
              </pre>
            )}
          </CollapsiblePanel>
        </Collapsible>
      </div>
    </Section>
  );
};
