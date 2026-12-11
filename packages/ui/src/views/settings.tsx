import { Button } from "@ui-sdk/react/button";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { usePreference } from "@ui-sdk/react/preferences";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { META_KEYS } from "@urahn/core";
import type { TFunction } from "i18next";
import { KeyboardIcon } from "lucide-react";
import { useId, useState } from "react";
import type { ReactNode } from "react";

import { LanguageSelect } from "../components/language-select";
import { Page, Section } from "../components/page";
import { makeHomePerson } from "../components/person-actions";
import { PersonPicker } from "../components/person-picker/field";
import { useTranslation } from "../i18n";
import { useModifierName } from "../keys/commands";
import { Keys } from "../keys/keys";
import { run } from "../lib/run";
import { openShortcutHelp } from "../shell/shortcut-help";
import { projectName, renameProject, useApp, useSnapshot } from "../state/app";
import {
  PREVIEW_FEATURES,
  setPreviewFeature,
  usePreviewFeature,
} from "../state/preview-features";
import type { PreviewFeature } from "../state/preview-features";
import {
  characterKeysPreference,
  errorReportsPreference,
  mapsPreference,
  themePreference,
} from "../state/settings";
import type { ThemeChoice } from "../state/settings";
import { openWelcome } from "../state/ui";
import { AboutSection, BetaSection } from "./settings-about";

const THEMES: readonly ThemeChoice[] = ["system", "light", "dark"];

/**
 * The settings read like the figures page: a caption per block, one row
 * per setting, hairlines between them, no boxes around. A choice takes the
 * room it needs, not the width of the page.
 */
const SettingRows = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-col">{children}</div>
);

const SettingRow = ({ children }: { children: ReactNode }) => (
  <div className="border-border flex flex-col gap-1.5 border-t py-4 first:border-t-0 first:pt-0 last:pb-0 [&>[data-slot=segmented-control]]:self-start [&>button]:self-start">
    {children}
  </div>
);

/** The words under a setting. */
const SettingHint = ({ children }: { children: ReactNode }) => (
  <p className="text-muted-foreground m-0 text-xs text-pretty">{children}</p>
);

const isTheme = (value: unknown): value is ThemeChoice =>
  THEMES.some((theme) => theme === value);
const ProjectNameField = () => {
  const { t } = useTranslation("settings");
  const current = useApp(projectName);
  const [name, setName] = useState(current);
  const dirty = name.trim() !== "" && name.trim() !== current;
  return (
    <form
      className="flex w-full items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (dirty) {
          void run(async () => {
            await renameProject(name.trim());
          });
        }
      }}
    >
      <Field className="min-w-0 flex-1">
        <FieldLabel>{t("project.name")}</FieldLabel>
        <Input
          onValueChange={(value: string) => {
            setName(value);
          }}
          value={name}
        />
      </Field>
      <Button disabled={!dirty} type="submit">
        {t("common:actions.save")}
      </Button>
    </form>
  );
};

const WelcomeSection = () => {
  const { t } = useTranslation("settings");
  return (
    <Section title={t("welcome.section")}>
      <SettingRows>
        <SettingRow>
          <SettingHint>{t("welcome.hint")}</SettingHint>
          <Button
            onClick={() => {
              openWelcome();
            }}
          >
            {t("welcome.show")}
          </Button>
        </SettingRow>
      </SettingRows>
    </Section>
  );
};

/** Keys that act alone, such as E or N (WCAG 2.1.4), and where all keys are listed. */
const KeysSetting = () => {
  const { t } = useTranslation("settings");
  const { value } = usePreference(characterKeysPreference);
  const key = useModifierName();
  return (
    <SettingRow>
      <span data-slot="field-label" id="settings-keys">
        {t("keys.label")}
      </span>
      <SegmentedControl
        aria-labelledby="settings-keys"
        onValueChange={(next: string | null) => {
          if (next === "on" || next === "off") {
            characterKeysPreference.set(next);
          }
        }}
        value={value}
      >
        <SegmentedControlIndicator />
        <SegmentedControlItem value="on">{t("keys.on")}</SegmentedControlItem>
        <SegmentedControlItem value="off">{t("keys.off")}</SegmentedControlItem>
      </SegmentedControl>
      <SettingHint>{t("keys.hint", { key })}</SettingHint>
      <Button className="-ms-2" data-variant="ghost" onClick={openShortcutHelp}>
        <KeyboardIcon aria-hidden="true" />
        {t("keys.overview")}
        <Keys command="app.shortcuts" />
      </Button>
    </SettingRow>
  );
};

/**
 * A feature's name or sentence. The key is put together at run time, since
 * the list may be empty; `preview-features.test.ts` checks that each exists.
 */
const previewText = (
  t: TFunction<"settings">,
  feature: PreviewFeature,
  part: "hint" | "label"
): string =>
  t(["preview", "features", feature, part].join("."), { defaultValue: "" });

/** One preview feature: its name, on or off, and what it is. */
const PreviewSetting = ({ feature }: { feature: PreviewFeature }) => {
  const { t } = useTranslation("settings");
  const on = usePreviewFeature(feature);
  const labelId = useId();
  return (
    <SettingRow>
      <span data-slot="field-label" id={labelId}>
        {previewText(t, feature, "label")}
      </span>
      <SegmentedControl
        aria-labelledby={labelId}
        onValueChange={(next: string | null) => {
          if (next === "on" || next === "off") {
            setPreviewFeature(feature, next === "on");
          }
        }}
        value={on ? "on" : "off"}
      >
        <SegmentedControlIndicator />
        <SegmentedControlItem value="on">
          {t("preview.on")}
        </SegmentedControlItem>
        <SegmentedControlItem value="off">
          {t("preview.off")}
        </SegmentedControlItem>
      </SegmentedControl>
      <SettingHint>{previewText(t, feature, "hint")}</SettingHint>
    </SettingRow>
  );
};

/**
 * What is in the app but not finished (`state/preview-features.ts`). The
 * section is there only while something is in preview.
 */
const PreviewSection = () => {
  const { t } = useTranslation("settings");
  const features: readonly PreviewFeature[] = PREVIEW_FEATURES;
  if (features.length === 0) {
    return null;
  }
  return (
    <Section title={t("preview.section")}>
      <SettingRows>
        <SettingRow>
          <SettingHint>{t("preview.hint")}</SettingHint>
        </SettingRow>
        {features.map((feature) => (
          <PreviewSetting feature={feature} key={feature} />
        ))}
      </SettingRows>
    </Section>
  );
};

export const SettingsView = () => {
  const { t } = useTranslation("settings");
  const { value: theme } = usePreference(themePreference);
  const { value: maps } = usePreference(mapsPreference);
  const { value: errorReports } = usePreference(errorReportsPreference);
  const snapshot = useSnapshot();

  const homeId = snapshot.meta.get(META_KEYS.homePersonId) ?? null;
  return (
    <Page title={t("title")}>
      <div className="mx-auto flex max-w-xl flex-col gap-10">
        <Section title={t("section")}>
          <SettingRows>
            <SettingRow>
              <LanguageSelect
                className="w-auto min-w-48 self-start"
                label={t("language.label")}
              />
            </SettingRow>
            <SettingRow>
              <span data-slot="field-label" id="settings-theme">
                {t("appearance.label")}
              </span>
              <SegmentedControl
                aria-labelledby="settings-theme"
                onValueChange={(next: string | null) => {
                  if (isTheme(next)) {
                    themePreference.set(next);
                  }
                }}
                value={theme}
              >
                <SegmentedControlIndicator />
                {THEMES.map((option) => (
                  <SegmentedControlItem key={option} value={option}>
                    {t(`appearance.${option}`)}
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
            </SettingRow>
            <SettingRow>
              <span data-slot="field-label" id="settings-maps">
                {t("maps.label")}
              </span>
              <SegmentedControl
                aria-labelledby="settings-maps"
                onValueChange={(next: string | null) => {
                  if (next === "on" || next === "off") {
                    mapsPreference.set(next);
                  }
                }}
                value={maps}
              >
                <SegmentedControlIndicator />
                <SegmentedControlItem value="on">
                  {t("maps.on")}
                </SegmentedControlItem>
                <SegmentedControlItem value="off">
                  {t("maps.off")}
                </SegmentedControlItem>
              </SegmentedControl>
              <SettingHint>{t("maps.hint")}</SettingHint>
            </SettingRow>
            <KeysSetting />
            <SettingRow>
              <span data-slot="field-label" id="settings-error-reports">
                {t("errorReports.label")}
              </span>
              <SegmentedControl
                aria-labelledby="settings-error-reports"
                onValueChange={(next: string | null) => {
                  if (next === "on" || next === "off") {
                    errorReportsPreference.set(next);
                  }
                }}
                value={errorReports}
              >
                <SegmentedControlIndicator />
                <SegmentedControlItem value="on">
                  {t("errorReports.on")}
                </SegmentedControlItem>
                <SegmentedControlItem value="off">
                  {t("errorReports.off")}
                </SegmentedControlItem>
              </SegmentedControl>
              <SettingHint>{t("errorReports.hint")}</SettingHint>
            </SettingRow>
          </SettingRows>
        </Section>

        <Section title={t("project.section")}>
          <SettingRows>
            <SettingRow>
              <ProjectNameField />
            </SettingRow>
            <SettingRow>
              <PersonPicker
                label={t("project.homePerson")}
                clearable={false}
                onChange={(personId) => {
                  if (personId && personId !== homeId) {
                    void makeHomePerson(personId);
                  }
                }}
                value={homeId}
              />
              <SettingHint>{t("project.homePersonHint")}</SettingHint>
            </SettingRow>
          </SettingRows>
        </Section>

        <PreviewSection />
        <WelcomeSection />
        <BetaSection />
        <AboutSection />
      </div>
    </Page>
  );
};
