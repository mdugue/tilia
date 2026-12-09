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
import { KeyboardIcon } from "lucide-react";
import { useState } from "react";

import { LanguageSelect } from "../components/language-select";
import { Page, Section } from "../components/page";
import { askSetHomePerson } from "../components/person-actions";
import { PersonPicker } from "../components/person-picker/field";
import { useTranslation } from "../i18n";
import { useModifierName } from "../keys/commands";
import { Keys } from "../keys/keys";
import { run } from "../lib/run";
import { openShortcutHelp } from "../shell/shortcut-help";
import { projectName, renameProject, useApp, useSnapshot } from "../state/app";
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

const isTheme = (value: unknown): value is ThemeChoice =>
  THEMES.some((theme) => theme === value);
const ProjectNameField = () => {
  const { t } = useTranslation("settings");
  const current = useApp(projectName);
  const [name, setName] = useState(current);
  const dirty = name.trim() !== "" && name.trim() !== current;
  return (
    <form
      className="flex items-end gap-2"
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
      <div className="border-border bg-elevated flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
        <p className="text-muted-foreground text-sm text-pretty">
          {t("welcome.hint")}
        </p>
        <Button
          onClick={() => {
            openWelcome();
          }}
        >
          {t("welcome.show")}
        </Button>
      </div>
    </Section>
  );
};

/** Keys that act alone, such as E or N (WCAG 2.1.4), and where all keys are listed. */
const KeysSetting = () => {
  const { t } = useTranslation("settings");
  const { value } = usePreference(characterKeysPreference);
  const key = useModifierName();
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium" id="settings-keys">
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
      <p className="text-muted-foreground text-xs text-pretty">
        {t("keys.hint", { key })}
      </p>
      <Button
        className="self-start"
        data-variant="ghost"
        onClick={openShortcutHelp}
      >
        <KeyboardIcon aria-hidden="true" />
        {t("keys.overview")}
        <Keys command="app.shortcuts" />
      </Button>
    </div>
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
      <div className="mx-auto flex max-w-xl flex-col gap-8">
        <Section title={t("section")}>
          <div className="border-border bg-elevated flex flex-col gap-4 rounded-lg border p-4">
            <LanguageSelect label={t("language.label")} />
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium" id="settings-theme">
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
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium" id="settings-maps">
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
              <p className="text-muted-foreground text-xs text-pretty">
                {t("maps.hint")}
              </p>
            </div>
            <KeysSetting />
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium" id="settings-error-reports">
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
              <p className="text-muted-foreground text-xs text-pretty">
                {t("errorReports.hint")}
              </p>
            </div>
          </div>
        </Section>

        <Section title={t("project.section")}>
          <div className="border-border bg-elevated flex flex-col gap-4 rounded-lg border p-4">
            <ProjectNameField />
            <div>
              <PersonPicker
                label={t("project.homePerson")}
                clearable={false}
                onChange={(personId) => {
                  if (personId && personId !== homeId) {
                    void askSetHomePerson(personId);
                  }
                }}
                value={homeId}
              />
              <p className="text-muted-foreground mt-1 text-xs">
                {t("project.homePersonHint")}
              </p>
            </div>
          </div>
        </Section>

        <WelcomeSection />
        <BetaSection />
        <AboutSection />
      </div>
    </Page>
  );
};
