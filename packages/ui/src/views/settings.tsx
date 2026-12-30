import type { createPreference } from "@ui-sdk/core";
import { Button } from "@ui-sdk/react/button";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { usePreference } from "@ui-sdk/react/preferences";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { homePersonOf } from "@urahn/core";
import type { TFunction } from "i18next";
import { KeyboardIcon } from "lucide-react";
import { Suspense, useId, useState } from "react";
import type { ReactNode } from "react";

import { LanguageSelect } from "../components/language-select";
import { Page, Section } from "../components/page";
import { makeHomePerson } from "../components/person-actions";
import { PersonPicker } from "../components/person-picker/field";
import { useTranslation } from "../i18n";
import { useModifierName } from "../keys/commands";
import { Keys } from "../keys/keys";
import { runRename } from "../lib/project-actions";
import { openShortcutHelp } from "../shell/shortcut-help";
import { openWelcome } from "../shell/welcome-dialog";
import { projectName, useApp, useSnapshot } from "../state/app";
import { addedSections } from "../state/extension";
import { PREVIEW_FEATURES, previewSwitch } from "../state/preview-features";
import type { PreviewFeature, PreviewTexts } from "../state/preview-features";
import {
  canvasScrollPreference,
  characterKeysPreference,
  errorReportsPreference,
  mapsPreference,
  nameScriptPreference,
  personTintPreference,
  themePreference,
} from "../state/settings";
import { AboutSection, BetaSection, PlusSection } from "./settings-about";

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

const ProjectNameField = () => {
  const { t } = useTranslation("settings");
  const current = useApp(projectName);
  const [name, setName] = useState(current);
  // The menu of the tree renames as well: the field follows.
  const [shown, setShown] = useState(current);
  if (shown !== current) {
    setShown(current);
    setName(current);
  }
  const dirty = name.trim() !== "" && name.trim() !== current;
  return (
    <form
      className="flex w-full items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (dirty) {
          void runRename(name.trim());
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

interface ChoiceSettingProps<Value extends string> {
  preference: ReturnType<typeof createPreference<Value>>;
  label: string;
  /** The words for one of the preference's values. */
  text: (value: Value) => string;
  hint?: string;
  /** What follows the hint in the same row. */
  children?: ReactNode;
}

/** A setting with a few choices: its name, the choices and what it does. */
const ChoiceSetting = <Value extends string>({
  preference,
  label,
  text,
  hint,
  children,
}: ChoiceSettingProps<Value>) => {
  const { value } = usePreference(preference);
  const labelId = useId();
  return (
    <SettingRow>
      <span data-slot="field-label" id={labelId}>
        {label}
      </span>
      <SegmentedControl
        aria-labelledby={labelId}
        onValueChange={(next: string | null) => {
          const chosen = preference.values.find((option) => option === next);
          if (chosen !== undefined) {
            preference.set(chosen);
          }
        }}
        value={value}
      >
        <SegmentedControlIndicator />
        {preference.values.map((option) => (
          <SegmentedControlItem key={option} value={option}>
            {text(option)}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      {hint === undefined ? null : <SettingHint>{hint}</SettingHint>}
      {children}
    </SettingRow>
  );
};

type OnOffSettingProps = Omit<ChoiceSettingProps<"on" | "off">, "text">;

/** A setting that is on or off: its name, "An / Aus" and what it does. */
const OnOffSetting = (props: OnOffSettingProps) => {
  const { t } = useTranslation("settings");
  return <ChoiceSetting {...props} text={(value) => t(`switch.${value}`)} />;
};

/** What the colour of a person says in the views of the family. */
const TintSetting = () => {
  const { t } = useTranslation("settings");
  return (
    <ChoiceSetting
      hint={t("tint.hint")}
      label={t("tint.label")}
      preference={personTintPreference}
      text={(value) => t(`tint.${value}`)}
    />
  );
};

/** What scrolling does on a tree: told by the device, or always zoom or pan. */
const ScrollSetting = () => {
  const { t } = useTranslation("settings");
  const key = useModifierName();
  return (
    <ChoiceSetting
      hint={t("scroll.hint", { key })}
      label={t("scroll.label")}
      preference={canvasScrollPreference}
      text={(value) => t(`scroll.${value}`)}
    />
  );
};

/** Keys that act alone, such as E or N (WCAG 2.1.4), and where all keys are listed. */
const KeysSetting = () => {
  const { t } = useTranslation("settings");
  const key = useModifierName();
  return (
    <OnOffSetting
      hint={t("keys.hint", { key })}
      label={t("keys.label")}
      preference={characterKeysPreference}
    >
      <Button className="-ms-2" data-variant="ghost" onClick={openShortcutHelp}>
        <KeyboardIcon aria-hidden="true" />
        {t("keys.overview")}
        <Keys command="app.shortcuts" />
      </Button>
    </OnOffSetting>
  );
};

/**
 * A feature's name or sentence. The key is put together at run time, since
 * the list may be empty; `preview-features.test.ts` checks that each exists,
 * and a missing one shows the id rather than nothing.
 */
const previewText = (
  t: TFunction<"settings">,
  feature: PreviewFeature,
  part: keyof PreviewTexts
): string =>
  t(["preview", "features", feature, part].join("."), {
    defaultValue: feature,
  });

/** One preview feature: its name, on or off, and what it is. */
const PreviewSetting = ({ feature }: { feature: PreviewFeature }) => {
  const { t } = useTranslation("settings");
  return (
    <OnOffSetting
      hint={previewText(t, feature, "hint")}
      label={previewText(t, feature, "label")}
      preference={previewSwitch(feature)}
    />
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
  const snapshot = useSnapshot();

  const homeId = homePersonOf(snapshot);
  const added = addedSections();
  return (
    <Page title={t("title")}>
      <div className="mx-auto flex max-w-xl flex-col gap-10">
        {added.SettingsSection ? (
          <Suspense fallback={null}>
            <added.SettingsSection />
          </Suspense>
        ) : null}
        <Section title={t("section")}>
          <SettingRows>
            <SettingRow>
              <LanguageSelect
                className="w-auto min-w-48 self-start"
                label={t("language.label")}
              />
            </SettingRow>
            <ChoiceSetting
              label={t("appearance.label")}
              preference={themePreference}
              text={(value) => t(`appearance.${value}`)}
            />
            <ChoiceSetting
              hint={t("nameScript.hint")}
              label={t("nameScript.label")}
              preference={nameScriptPreference}
              text={(value) => t(`nameScript.${value}`)}
            />
            <OnOffSetting
              hint={t("maps.hint")}
              label={t("maps.label")}
              preference={mapsPreference}
            />
            <TintSetting />
            <ScrollSetting />
            <KeysSetting />
            <OnOffSetting
              hint={t("errorReports.hint")}
              label={t("errorReports.label")}
              preference={errorReportsPreference}
            />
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
        <PlusSection />
        <AboutSection />
      </div>
    </Page>
  );
};
