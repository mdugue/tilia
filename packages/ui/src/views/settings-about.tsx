import { Button } from "@ui-sdk/react/button";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import {
  ArrowUpRightIcon,
  CheckIcon,
  ChevronRightIcon,
  CopyIcon,
} from "lucide-react";
import { useState } from "react";

import { Section } from "../components/page";
import { useLocale, useTranslation } from "../i18n";
import { buildInfo, buildLine } from "../lib/build-info";
import {
  CHANNELS,
  CONTACT_ADDRESS,
  SUPPORT_URL,
  websiteUrl,
} from "../lib/channels";
import { formatDay } from "../lib/format-day";
import { useApp } from "../state/app";

/** Written next to the app by the build (`packages/ui/scripts/licenses.ts`). */
const LICENSES_URL = "licenses.txt";

type Licenses =
  | { status: "idle" }
  | { status: "loading" }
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
      className="bg-control text-foreground hover:bg-control-hover flex min-h-8 items-center gap-1.5 rounded-md px-2.5 text-sm no-underline transition-colors"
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

/** How long "Kopiert" stays before the button reads "Kopieren" again. */
const COPIED_MS = 2000;

/**
 * Which build is running: the version of the last release, the commit and
 * the day of the build. One click copies it as one line for a mail about
 * a problem; that line is the same in every language.
 */
const VersionRow = () => {
  const { t } = useTranslation("settings");
  const locale = useLocale();
  const kind = useApp((state) => state.platform?.kind) ?? "web";
  const [copied, setCopied] = useState(false);

  if (!buildInfo) {
    return null;
  }
  const info = buildInfo;
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(buildLine(info, kind));
      setCopied(true);
      setTimeout(setCopied, COPIED_MS, false);
    } catch {
      // Without the clipboard the line can still be selected and copied.
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <p>
          <span className="text-foreground font-medium">
            {t("about.version")}
          </span>{" "}
          <span className="text-foreground tabular-nums select-all">
            {[info.version, info.commit].filter(Boolean).join(" · ")}
          </span>{" "}
          {t("about.builtOn", { day: formatDay(info.day, locale) })}
        </p>
        <Button
          aria-live="polite"
          data-variant="ghost"
          onClick={() => {
            void copy();
          }}
        >
          {copied ? (
            <CheckIcon aria-hidden="true" />
          ) : (
            <CopyIcon aria-hidden="true" />
          )}
          {copied ? t("about.versionCopied") : t("about.copyVersion")}
        </Button>
      </div>
      {kind === "web" ? <p>{t("about.versionWeb")}</p> : null}
    </div>
  );
};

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
      <div className="text-muted-foreground flex flex-col gap-2 text-sm text-pretty">
        <BetaText />
      </div>
    </Section>
  );
};

const FREE_PARTS = ["records", "views", "files", "posters"] as const;
const PAID_PARTS = ["large", "credit", "register"] as const;

/** What stays free, what will be Urahn Plus, and the promise between them (D-133). */
export const PlusSection = () => {
  const { t } = useTranslation("settings");
  return (
    <Section title={t("plus.section")}>
      <div className="text-muted-foreground flex flex-col gap-3 text-sm text-pretty">
        <p>{t("plus.text")}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <p className="text-foreground font-medium">
              {t("plus.free.title")}
            </p>
            <ul className="flex list-disc flex-col gap-0.5 ps-4">
              {FREE_PARTS.map((part) => (
                <li key={part}>{t(`plus.free.${part}`)}</li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-foreground font-medium">
              {t("plus.paid.title")}
            </p>
            <ul className="flex list-disc flex-col gap-0.5 ps-4">
              {PAID_PARTS.map((part) => (
                <li key={part}>{t(`plus.paid.${part}`)}</li>
              ))}
            </ul>
          </div>
        </div>
        <p className="text-foreground">{t("plus.promise")}</p>
      </div>
    </Section>
  );
};

/** Where Urahn is found outside the app, how to support it, whose pictures, map data and software it uses. */
export const AboutSection = () => {
  const { t } = useTranslation("settings");
  const locale = useLocale();
  const [licenses, setLicenses] = useState<Licenses>({ status: "idle" });

  const load = async (): Promise<void> => {
    if (licenses.status === "idle" || licenses.status === "failed") {
      setLicenses({ status: "loading" });
      setLicenses(await loadLicenses());
    }
  };

  return (
    <Section title={t("about.section")}>
      <div className="text-muted-foreground flex flex-col gap-3 text-sm text-pretty">
        <VersionRow />
        <div className="flex flex-col gap-2">
          <p className="text-foreground font-medium">{t("about.follow")}</p>
          <ul className="flex flex-wrap gap-2">
            <OutLink
              href={websiteUrl("home", locale)}
              label={t("about.website")}
            />
            <OutLink
              href={websiteUrl("news", locale)}
              label={t("about.whatsNew")}
            />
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
            if (next) {
              void load();
            }
          }}
        >
          <CollapsibleTrigger className="hover:bg-muted text-foreground -mx-1.5 flex min-h-10 items-center gap-2 rounded-md px-1.5 text-start font-medium">
            <ChevronRightIcon
              aria-hidden="true"
              className="urahn-disclosure text-muted-foreground size-4 shrink-0"
            />
            {t("about.licenses")}
          </CollapsibleTrigger>
          <CollapsiblePanel>
            {licenses.status === "failed" ? (
              <p className="pt-2">{t("about.licensesFailed")}</p>
            ) : (
              <pre
                // Its height is fixed: the panel unfolds before the text is there.
                className="bg-background mt-2 h-96 overflow-auto rounded-md p-3 font-mono text-xs whitespace-pre-wrap"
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
