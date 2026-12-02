import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import { ChevronRightIcon } from "lucide-react";
import { useState } from "react";

import { Section } from "../components/page";
import { useTranslation } from "../i18n";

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

/** Whose pictures, map data and software Urahn uses. */
export const AboutSection = () => {
  const { t } = useTranslation("settings");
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
